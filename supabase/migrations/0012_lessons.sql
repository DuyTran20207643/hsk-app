-- =====================================================================
-- 0012_lessons.sql
-- Bài học theo lộ trình, tạo TỰ ĐỘNG theo chủ đề (BR20) và hoàn thành bài (BR21).
--
-- Bảng lessons, lesson_items, lesson_progress đã có từ 0001. Migration này thêm:
--   1. lessons.part: số thứ tự phần khi một chủ đề chia thành nhiều bài ("Gia đình 1", "Gia đình 2").
--      Mỗi bài khớp duy nhất theo (cấp, chủ đề, phần); chạy lại việc tạo bài thì giữ nguyên bài cũ
--      (và tiến độ của học viên) nhờ khóa này. Bài "Tổng hợp" có topic_id = null.
--   2. lesson_progress.cards_seen: số thẻ từ học viên đã xem, để thoát giữa chừng vẫn học tiếp được.
--   3. Học viên KHÔNG tự ghi lesson_progress nữa (trước đây ghi được cả best_score):
--      mọi thao tác ghi đi qua các hàm security definer ở dưới.
--   4. Các hàm:
--      admin_apply_lesson_plan  quản trị viên lưu kết quả chia bài (tính ở máy chủ: src/lib/lessons.ts)
--      save_lesson_cards        học viên lưu số thẻ từ đã xem
--      start_lesson_attempt     tạo (hoặc mở lại) phiên luyện tập của bài, attempt_type 'lesson'
--      complete_lesson          kiểm tra điều kiện hoàn thành, tính điểm, lưu best_score,
--                               thêm các từ của bài vào bộ ôn tập (ôn ngày mai)
-- Phiên luyện tập của bài dùng chung submit_answer / get_attempt / finish_attempt (0009–0011).
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Cột mới
-- ---------------------------------------------------------------------

alter table public.lessons
  add column part smallint not null default 1 check (part between 1 and 99);

-- Bài cũ (nếu có) trùng cấp + chủ đề: đánh số phần 1, 2, 3… để không vướng khóa duy nhất
update public.lessons l
set part = numbered.rn
from (
  select id, row_number() over (partition by level_id, topic_id order by sort_order nulls last, id) as rn
  from public.lessons
) as numbered
where numbered.id = l.id and numbered.rn > 1;

create unique index lessons_level_topic_part_key
  on public.lessons (level_id, topic_id, part) nulls not distinct;

create index lesson_items_lesson_id_idx on public.lesson_items (lesson_id, sort_order);

alter table public.lesson_progress
  add column cards_seen int not null default 0 check (cards_seen >= 0);

-- ---------------------------------------------------------------------
-- 2. Học viên chỉ đọc tiến độ của mình; ghi qua hàm ở dưới (không tự sửa được điểm)
-- ---------------------------------------------------------------------

revoke insert, update, delete on public.lesson_progress from anon, authenticated;
grant select on public.lesson_progress to authenticated;

-- ---------------------------------------------------------------------
-- 3. Quản trị viên lưu kết quả chia bài của một cấp
--    p_lessons: mảng [{ "lesson_id": uuid|null, "topic_id": int|null, "part": int,
--                       "title": text, "word_ids": [uuid], "question_ids": [uuid] }]
--    - lesson_id có giá trị: bài cũ, cập nhật tên và danh sách từ / câu (giữ thứ tự, công khai / ẩn, tiến độ)
--    - lesson_id null: bài mới, xếp cuối danh sách, công khai
--    - bài cũ của cấp không có trong p_lessons: xóa danh sách từ / câu và ẩn (không xóa bài)
-- ---------------------------------------------------------------------

create or replace function public.admin_apply_lesson_plan(p_level_id smallint, p_lessons jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_item      jsonb;
  v_lesson_id uuid;
  v_topic     int;
  v_part      int;
  v_title     text;
  v_words     uuid[];
  v_questions uuid[];
  v_kept      uuid[] := '{}';
  v_next_sort int;
  v_created   int := 0;
  v_updated   int := 0;
  v_hidden    int := 0;
begin
  if not public.is_admin() then
    raise exception 'Bạn không có quyền quản trị.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.hsk_levels l where l.id = p_level_id) then
    raise exception 'Cấp HSK không hợp lệ.' using errcode = '22023';
  end if;
  if p_lessons is null or jsonb_typeof(p_lessons) <> 'array' then
    raise exception 'Danh sách bài không hợp lệ.' using errcode = '22023';
  end if;

  -- Các lần chạy cùng lúc cho cùng một cấp chạy lần lượt
  perform pg_advisory_xact_lock(hashtext('admin_apply_lesson_plan'), p_level_id);

  select coalesce(max(l.sort_order), 0) into v_next_sort
  from public.lessons l
  where l.level_id = p_level_id;

  for v_item in select value from jsonb_array_elements(p_lessons)
  loop
    if jsonb_typeof(v_item) <> 'object'
       or jsonb_typeof(v_item -> 'word_ids') <> 'array'
       or jsonb_typeof(v_item -> 'question_ids') <> 'array'
       or jsonb_typeof(v_item -> 'part') <> 'number' then
      raise exception 'Danh sách bài không hợp lệ.' using errcode = '22023';
    end if;

    v_topic := (v_item ->> 'topic_id')::int;
    v_part  := (v_item ->> 'part')::int;
    v_title := btrim(coalesce(v_item ->> 'title', ''));
    if v_title = '' or length(v_title) > 120 or v_part not between 1 and 99 then
      raise exception 'Tên hoặc số phần của bài không hợp lệ.' using errcode = '22023';
    end if;
    if v_topic is not null and not exists (select 1 from public.topics t where t.id = v_topic) then
      raise exception 'Chủ đề không hợp lệ.' using errcode = '22023';
    end if;

    select coalesce(array_agg(x.value::uuid order by x.ord), '{}') into v_words
    from jsonb_array_elements_text(v_item -> 'word_ids') with ordinality as x(value, ord);
    select coalesce(array_agg(x.value::uuid order by x.ord), '{}') into v_questions
    from jsonb_array_elements_text(v_item -> 'question_ids') with ordinality as x(value, ord);

    -- Chỉ nhận từ / câu đang hoạt động, đúng cấp
    if exists (
      select 1 from unnest(v_words) as w(id)
      where not exists (
        select 1 from public.words wd
        where wd.id = w.id and wd.level_id = p_level_id and wd.status = 'active'
      )
    ) or exists (
      select 1 from unnest(v_questions) as q(id)
      where not exists (
        select 1 from public.questions qs
        where qs.id = q.id and qs.level_id = p_level_id and qs.status = 'active'
      )
    ) then
      raise exception 'Danh sách từ hoặc câu hỏi đã thay đổi. Bạn tạo lại bản xem trước nhé.' using errcode = '22023';
    end if;

    if v_item ->> 'lesson_id' is not null then
      update public.lessons l
      set title = v_title
      where l.id = (v_item ->> 'lesson_id')::uuid
        and l.level_id = p_level_id
        and l.topic_id is not distinct from v_topic
        and l.part = v_part
      returning l.id into v_lesson_id;
      if v_lesson_id is null then
        raise exception 'Danh sách bài đã thay đổi. Bạn tạo lại bản xem trước nhé.' using errcode = '22023';
      end if;
      delete from public.lesson_items li where li.lesson_id = v_lesson_id;
      v_updated := v_updated + 1;
    else
      v_next_sort := v_next_sort + 1;
      insert into public.lessons (level_id, topic_id, part, title, sort_order, is_published)
      values (p_level_id, v_topic, v_part, v_title, v_next_sort, true)
      returning id into v_lesson_id;
      v_created := v_created + 1;
    end if;

    insert into public.lesson_items (lesson_id, item_type, word_id, sort_order)
    select v_lesson_id, 'word', w.id, w.ord
    from unnest(v_words) with ordinality as w(id, ord);
    insert into public.lesson_items (lesson_id, item_type, question_id, sort_order)
    select v_lesson_id, 'question', q.id, q.ord
    from unnest(v_questions) with ordinality as q(id, ord);

    v_kept := v_kept || v_lesson_id;
    v_lesson_id := null;
  end loop;

  -- Bài cũ không còn từ nào: ẩn (giữ bài và tiến độ của học viên)
  with gone as (
    select l.id from public.lessons l
    where l.level_id = p_level_id and not (l.id = any (v_kept))
  ),
  cleared as (
    delete from public.lesson_items li using gone where li.lesson_id = gone.id
  )
  update public.lessons l
  set is_published = false
  from gone
  where l.id = gone.id;
  get diagnostics v_hidden = row_count;

  return jsonb_build_object('created', v_created, 'updated', v_updated, 'hidden', v_hidden);
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Kiểm tra chung cho học viên: đã đăng nhập, tài khoản hoạt động, bài đang công khai
-- ---------------------------------------------------------------------

create or replace function public.lesson_for_learner(p_lesson_id uuid)
returns public.lessons
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lesson public.lessons;
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active'
  ) then
    raise exception 'Bạn cần đăng nhập để học bài.' using errcode = '42501';
  end if;
  select * into v_lesson from public.lessons l where l.id = p_lesson_id and l.is_published;
  if not found then
    raise exception 'Không tìm thấy bài học.' using errcode = 'P0002';
  end if;
  return v_lesson;
end;
$$;

revoke execute on function public.lesson_for_learner(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Lưu số thẻ từ đã xem (chỉ tăng, không giảm). Bắt đầu bài thì tạo tiến độ "đang học".
-- ---------------------------------------------------------------------

create or replace function public.save_lesson_cards(p_lesson_id uuid, p_cards_seen int)
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_lesson public.lessons := public.lesson_for_learner(p_lesson_id);
  v_total  int;
  v_seen   int;
begin
  select count(*) into v_total
  from public.lesson_items li
  join public.words w on w.id = li.word_id and w.status = 'active'
  where li.lesson_id = v_lesson.id and li.item_type = 'word';

  v_seen := least(greatest(coalesce(p_cards_seen, 0), 0), v_total);

  insert into public.lesson_progress (user_id, lesson_id, status, cards_seen)
  values (auth.uid(), v_lesson.id, 'in_progress', v_seen)
  on conflict (user_id, lesson_id) do update
    set cards_seen = greatest(public.lesson_progress.cards_seen, excluded.cards_seen)
  returning cards_seen into v_seen;

  return v_seen;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Phiên luyện tập của bài: mở lại phiên đang làm dở, nếu không có thì tạo phiên mới
--    gồm các câu đang hoạt động của bài, theo thứ tự trong bài. Bài chưa có câu hỏi thì trả null.
-- ---------------------------------------------------------------------

create or replace function public.start_lesson_attempt(p_lesson_id uuid)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_lesson public.lessons := public.lesson_for_learner(p_lesson_id);
  v_ids    uuid[];
  v_id     uuid;
begin
  -- Hai lần bấm cùng lúc không tạo hai phiên
  perform pg_advisory_xact_lock(hashtext('start_lesson_attempt:' || auth.uid()::text), hashtext(v_lesson.id::text));

  select a.id into v_id
  from public.attempts a
  where a.user_id = auth.uid()
    and a.attempt_type = 'lesson'
    and a.lesson_id = v_lesson.id
    and a.status = 'in_progress'
  order by a.started_at desc
  limit 1;
  if v_id is not null then
    return v_id;
  end if;

  select coalesce(array_agg(q.id order by li.sort_order nulls last, li.id), '{}') into v_ids
  from public.lesson_items li
  join public.questions q on q.id = li.question_id and q.status = 'active'
  where li.lesson_id = v_lesson.id and li.item_type = 'question';

  if cardinality(v_ids) = 0 then
    return null;
  end if;

  insert into public.lesson_progress (user_id, lesson_id, status)
  values (auth.uid(), v_lesson.id, 'in_progress')
  on conflict (user_id, lesson_id) do nothing;

  insert into public.attempts (user_id, attempt_type, lesson_id, question_ids, config)
  values (
    auth.uid(),
    'lesson',
    v_lesson.id,
    v_ids,
    jsonb_build_object('mode', 'lesson', 'feedback', 'immediate', 'level_id', v_lesson.level_id, 'count', cardinality(v_ids))
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 7. Hoàn thành bài (BR21): đã xem hết thẻ từ và (nếu bài có câu hỏi) đã làm hết câu của phiên.
--    Điểm = tỷ lệ câu đúng (0–100), lưu điểm cao nhất. Từ của bài chưa có trong bộ ôn tập
--    được thêm vào srs_cards với ngày ôn là ngày mai (giờ Việt Nam). Gọi lại không thêm trùng.
-- ---------------------------------------------------------------------

create or replace function public.complete_lesson(p_lesson_id uuid, p_attempt_id uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user     uuid := auth.uid();
  v_lesson   public.lessons := public.lesson_for_learner(p_lesson_id);
  v_words    int;
  v_seen     int;
  v_has_questions boolean;
  v_attempt  public.attempts;
  v_answered int;
  v_correct  int;
  v_total    int;
  v_score    numeric;
  v_added    int;
begin
  select count(*) into v_words
  from public.lesson_items li
  join public.words w on w.id = li.word_id and w.status = 'active'
  where li.lesson_id = v_lesson.id and li.item_type = 'word';

  select lp.cards_seen into v_seen
  from public.lesson_progress lp
  where lp.user_id = v_user and lp.lesson_id = v_lesson.id;
  if coalesce(v_seen, 0) < v_words then
    raise exception 'Bạn cần xem hết thẻ từ của bài trước.' using errcode = '55000';
  end if;

  select exists (
    select 1 from public.lesson_items li
    join public.questions q on q.id = li.question_id and q.status = 'active'
    where li.lesson_id = v_lesson.id and li.item_type = 'question'
  ) into v_has_questions;

  if v_has_questions then
    select * into v_attempt
    from public.attempts a
    where a.id = p_attempt_id
      and a.user_id = v_user
      and a.attempt_type = 'lesson'
      and a.lesson_id = v_lesson.id
    for update;
    if not found then
      raise exception 'Bạn cần làm phần luyện tập của bài trước.' using errcode = '55000';
    end if;

    select count(*), count(*) filter (where an.is_correct)
    into v_answered, v_correct
    from public.answers an
    where an.attempt_id = v_attempt.id;
    v_total := cardinality(v_attempt.question_ids);

    if v_answered < v_total then
      raise exception 'Bạn cần làm hết câu hỏi của bài trước.' using errcode = '55000';
    end if;

    if v_attempt.status = 'in_progress' then
      update public.attempts a
      set status = 'submitted', submitted_at = now(), correct_count = v_correct
      where a.id = v_attempt.id;
    end if;

    v_score := round(v_correct * 100.0 / v_total);
  end if;

  insert into public.lesson_progress (user_id, lesson_id, status, best_score, completed_at, cards_seen)
  values (v_user, v_lesson.id, 'completed', v_score, now(), v_words)
  on conflict (user_id, lesson_id) do update
    set status       = 'completed',
        best_score   = case
                         when excluded.best_score is null then public.lesson_progress.best_score
                         when public.lesson_progress.best_score is null then excluded.best_score
                         else greatest(public.lesson_progress.best_score, excluded.best_score)
                       end,
        completed_at = coalesce(public.lesson_progress.completed_at, excluded.completed_at),
        cards_seen   = greatest(public.lesson_progress.cards_seen, excluded.cards_seen);

  with added as (
    insert into public.srs_cards (user_id, word_id, due_date)
    select v_user, li.word_id, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 1
    from public.lesson_items li
    join public.words w on w.id = li.word_id and w.status = 'active'
    where li.lesson_id = v_lesson.id and li.item_type = 'word'
    on conflict (user_id, word_id) do nothing
    returning 1
  )
  select count(*) into v_added from added;

  return jsonb_build_object(
    'score',       v_score,
    'correct',     v_correct,
    'total',       v_total,
    'added_cards', v_added,
    'best_score',  (select lp.best_score from public.lesson_progress lp
                    where lp.user_id = v_user and lp.lesson_id = v_lesson.id)
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 8. Quyền gọi hàm: chỉ người đã đăng nhập (mỗi hàm tự kiểm tra quyền bên trong)
-- ---------------------------------------------------------------------

revoke execute on function public.admin_apply_lesson_plan(smallint, jsonb) from public, anon;
revoke execute on function public.save_lesson_cards(uuid, int) from public, anon;
revoke execute on function public.start_lesson_attempt(uuid) from public, anon;
revoke execute on function public.complete_lesson(uuid, uuid) from public, anon;
grant execute on function public.admin_apply_lesson_plan(smallint, jsonb) to authenticated;
grant execute on function public.save_lesson_cards(uuid, int) to authenticated;
grant execute on function public.start_lesson_attempt(uuid) to authenticated;
grant execute on function public.complete_lesson(uuid, uuid) to authenticated;

commit;
