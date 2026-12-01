-- =====================================================================
-- 0011_hsk3_v3.sql
-- Đề thi HSK 3.0 (áp dụng từ 13/12/2026). Từ vựng giữ nguyên.
--
--   1. Dạng câu mới writing_sentence "Viết – đặt câu với từ cho sẵn" (skill = writing):
--        content { word, pinyin? }, answer { samples: [1–3 câu mẫu] }.
--      grade_answer chấm theo BR19: câu có từ cho sẵn, chỉ gồm chữ Hán và dấu câu,
--      ít nhất 5 chữ Hán. Song sinh với src/lib/questions/grade.ts + sentence-rule.ts.
--   2. answers.self_assessment: sau khi nộp câu đặt câu, học viên xem câu mẫu rồi tự đánh giá
--      (true = "Câu của tôi đúng", false = "Chưa đúng", null = chưa đánh giá).
--      KHÔNG đổi is_correct / điểm đã chấm. "Chưa đúng" được tính là sai khi tìm điểm yếu
--      (src/lib/weakness.ts) và khi chọn câu "từng làm sai" (start_attempt).
--      Học viên không ghi thẳng vào bảng answers (0009 đã thu hồi quyền), chỉ qua hàm
--      self_assess_answer().
--   3. start_attempt: nhận dạng câu mới; get_attempt: trả thêm self_assessment.
--   4. hsk_levels: HSK 2 tối đa 300 điểm, đạt từ 180 (bản 3.0).
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Cho phép dạng câu mới trong bảng questions
-- ---------------------------------------------------------------------

alter table public.questions drop constraint questions_question_type_check;
alter table public.questions add constraint questions_question_type_check check (question_type in (
  'vocab_meaning',
  'grammar_fill',
  'listening_picture',
  'listening_true_false',
  'listening_short_dialogue',
  'listening_long_dialogue',
  'reading_match',
  'reading_fill_blank',
  'reading_comprehension',
  'writing_order',
  'writing_hanzi',
  'writing_sentence'
));

-- ---------------------------------------------------------------------
-- 2. Kết quả tự đánh giá (đọc được nhờ quyền select cả bảng ở 0007; không cấp quyền ghi)
-- ---------------------------------------------------------------------

alter table public.answers add column self_assessment boolean;
comment on column public.answers.self_assessment is
  'Đặt câu: học viên tự đánh giá sau khi xem câu mẫu (true = đúng, false = chưa đúng, null = chưa đánh giá). Không đổi is_correct.';

-- ---------------------------------------------------------------------
-- 3. Chấm một câu: thêm nhánh writing_sentence (các nhánh khác giữ nguyên như 0009)
-- ---------------------------------------------------------------------

create or replace function public.grade_answer(
  p_type     text,
  p_content  jsonb,
  p_answer   jsonb,
  p_response jsonb
)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_tokens   jsonb;
  v_order    jsonb;
  v_count    int;
  v_elem     jsonb;
  v_pos      numeric;
  v_seen     int[] := '{}';
  v_sentence text := '';
  v_text     text;
  v_word     text;
begin
  -- Câu trả lời sai dạng / thiếu thì tính là sai
  if p_response is null or jsonb_typeof(p_response) <> 'object' then
    return false;
  end if;

  case p_type
    when 'listening_true_false' then
      -- coalesce: thiếu trường thì so sánh ra null, phải đổi thành false
      return coalesce(
        jsonb_typeof(p_response -> 'value') = 'boolean' and (p_response -> 'value') = (p_answer -> 'value'),
        false
      );

    when 'writing_order' then
      -- Ghép các cụm theo thứ tự học viên đã bấm; mỗi cụm dùng đúng một lần
      v_tokens := p_content -> 'tokens';
      v_order  := p_response -> 'order';
      if jsonb_typeof(v_tokens) is distinct from 'array' or jsonb_typeof(v_order) is distinct from 'array' then
        return false;
      end if;
      v_count := jsonb_array_length(v_tokens);
      if jsonb_array_length(v_order) <> v_count then
        return false;
      end if;
      for v_elem in select e.value from jsonb_array_elements(v_order) as e loop
        if jsonb_typeof(v_elem) <> 'number' then
          return false;
        end if;
        v_pos := v_elem::numeric;
        if v_pos <> trunc(v_pos) or v_pos < 0 or v_pos >= v_count then
          return false;
        end if;
        if v_pos::int = any (v_seen) then
          return false;
        end if;
        v_seen := v_seen || v_pos::int;
        v_sentence := v_sentence || coalesce(v_tokens ->> v_pos::int, '');
      end loop;
      return public.normalize_answer_text(v_sentence) = public.normalize_answer_text(p_answer ->> 'sentence');

    when 'writing_hanzi' then
      if jsonb_typeof(p_response -> 'text') is distinct from 'string' then
        return false;
      end if;
      v_text := public.normalize_answer_text(p_response ->> 'text');
      return coalesce(v_text <> '' and v_text = public.normalize_answer_text(p_answer ->> 'text'), false);

    when 'writing_sentence' then
      -- BR19: có từ cho sẵn, chỉ gồm chữ Hán (khoảng mã giống HAN_RANGES trong types.ts)
      -- và dấu câu, ít nhất 5 chữ Hán. Câu mẫu trong p_answer không dùng để chấm.
      if jsonb_typeof(p_response -> 'text') is distinct from 'string' then
        return false;
      end if;
      v_text := public.normalize_answer_text(p_response ->> 'text');
      v_word := public.normalize_answer_text(p_content ->> 'word');
      if v_text = '' or v_word = '' then
        return false;
      end if;
      return v_text ~ ('^[' || chr(13312) || '-' || chr(19903)      -- U+3400–U+4DBF
                            || chr(19968) || '-' || chr(40959)      -- U+4E00–U+9FFF
                            || chr(63744) || '-' || chr(64255)      -- U+F900–U+FAFF
                            || chr(131072) || '-' || chr(201551)    -- U+20000–U+3134F
                            || ']+$')
             and char_length(v_text) >= 5
             and strpos(v_text, v_word) > 0;

    else
      -- Các dạng chọn một lựa chọn (A, B, C… hoặc tranh)
      if jsonb_typeof(p_response -> 'index') is distinct from 'number' then
        return false;
      end if;
      v_pos := (p_response -> 'index')::numeric;
      return coalesce(v_pos = trunc(v_pos) and (p_response -> 'index') = (p_answer -> 'index'), false);
  end case;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Tạo phiên: giống 0010, thêm dạng writing_sentence vào danh sách hợp lệ;
--    câu tự đánh giá "Chưa đúng" xếp vào nhóm từng làm sai
-- ---------------------------------------------------------------------

create or replace function public.start_attempt(p_mode text, p_config jsonb default '{}'::jsonb)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user     uuid := auth.uid();
  v_config   jsonb := coalesce(p_config, '{}'::jsonb);
  v_level    smallint;
  v_types    text[];
  v_grammar  int;
  v_count    int;
  v_tag      text;
  v_targets  text[];
  v_baseline numeric;
  v_target   text;
  v_q_new     int := 0;
  v_q_wrong   int := 0;
  v_q_correct int := 0;
  v_ids      uuid[];
  v_groups   jsonb;
  v_id       uuid;
  v_all_types constant text[] := array[
    'vocab_meaning', 'grammar_fill', 'listening_picture', 'listening_true_false',
    'listening_short_dialogue', 'listening_long_dialogue', 'reading_match',
    'reading_fill_blank', 'reading_comprehension', 'writing_order', 'writing_hanzi',
    'writing_sentence'
  ];
begin
  if v_user is null or not exists (
    select 1 from public.profiles p where p.id = v_user and p.status = 'active'
  ) then
    raise exception 'Bạn cần đăng nhập để làm bài.' using errcode = '42501';
  end if;

  if p_mode is null or p_mode not in ('practice', 'mixed', 'weakness') then
    raise exception 'Chế độ làm bài này chưa được hỗ trợ.' using errcode = '22023';
  end if;
  if jsonb_typeof(v_config) <> 'object' then
    raise exception 'Tham số của phiên không hợp lệ.' using errcode = '22023';
  end if;

  -- Cấp HSK
  if jsonb_typeof(v_config -> 'level_id') = 'number' then
    select l.id into v_level
    from public.hsk_levels l
    where l.id::numeric = (v_config -> 'level_id')::numeric;
    if v_level is null then
      raise exception 'Cấp HSK không hợp lệ.' using errcode = '22023';
    end if;
  elsif coalesce(jsonb_typeof(v_config -> 'level_id'), 'null') <> 'null' then
    raise exception 'Cấp HSK không hợp lệ.' using errcode = '22023';
  end if;

  -- Dạng câu
  if jsonb_typeof(v_config -> 'question_types') = 'array' then
    select array_agg(distinct t.raw #>> '{}') into v_types
    from jsonb_array_elements(v_config -> 'question_types') as t(raw)
    where jsonb_typeof(t.raw) = 'string' and (t.raw #>> '{}') = any (v_all_types);
    if v_types is null then
      raise exception 'Dạng câu không hợp lệ.' using errcode = '22023';
    end if;
  elsif coalesce(jsonb_typeof(v_config -> 'question_types'), 'null') <> 'null' then
    raise exception 'Dạng câu không hợp lệ.' using errcode = '22023';
  end if;

  -- Ngữ pháp
  if jsonb_typeof(v_config -> 'grammar_point_id') = 'number' then
    select g.id into v_grammar
    from public.grammar_points g
    where g.id::numeric = (v_config -> 'grammar_point_id')::numeric;
    if v_grammar is null then
      raise exception 'Ngữ pháp không hợp lệ.' using errcode = '22023';
    end if;
  elsif coalesce(jsonb_typeof(v_config -> 'grammar_point_id'), 'null') <> 'null' then
    raise exception 'Ngữ pháp không hợp lệ.' using errcode = '22023';
  end if;

  -- Số câu
  v_count := case p_mode when 'mixed' then 30 else 10 end;
  if jsonb_typeof(v_config -> 'count') = 'number' then
    if (v_config ->> 'count')::numeric not between 1 and 50
       or (v_config ->> 'count')::numeric <> trunc((v_config ->> 'count')::numeric) then
      raise exception 'Số câu phải từ 1 đến 50.' using errcode = '22023';
    end if;
    v_count := (v_config ->> 'count')::int;
  elsif coalesce(jsonb_typeof(v_config -> 'count'), 'null') <> 'null' then
    raise exception 'Số câu phải từ 1 đến 50.' using errcode = '22023';
  end if;

  -- Nhãn
  if jsonb_typeof(v_config -> 'tag') = 'string' then
    v_tag := v_config ->> 'tag';
    if v_tag !~ '^[a-z0-9-]{1,20}$' then
      raise exception 'Nhãn của phiên không hợp lệ.' using errcode = '22023';
    end if;
  end if;

  -- Nhóm điểm yếu (chỉ chế độ weakness, bắt buộc)
  if p_mode = 'weakness' then
    if jsonb_typeof(v_config -> 'targets') is distinct from 'array'
       or jsonb_array_length(v_config -> 'targets') not between 1 and 10 then
      raise exception 'Bạn cần chọn điểm yếu để ôn.' using errcode = '22023';
    end if;
    v_targets := '{}';
    for v_target in
      select case when jsonb_typeof(t.raw) = 'string' then t.raw #>> '{}' end
      from jsonb_array_elements(v_config -> 'targets') as t(raw)
    loop
      if v_target is null
         or not (
           (v_target ~ '^type:[a-z_]+$' and split_part(v_target, ':', 2) = any (v_all_types))
           or (v_target ~ '^topic:[1-9][0-9]{0,8}$'
               and exists (select 1 from public.topics tp where tp.id = split_part(v_target, ':', 2)::int))
           or (v_target ~ '^grammar:[1-9][0-9]{0,8}$'
               and exists (select 1 from public.grammar_points g where g.id = split_part(v_target, ':', 2)::int))
         ) then
        raise exception 'Điểm yếu không hợp lệ.' using errcode = '22023';
      end if;
      if not (v_target = any (v_targets)) then
        v_targets := v_targets || v_target;
      end if;
    end loop;

    if jsonb_typeof(v_config -> 'baseline') = 'number' then
      v_baseline := (v_config ->> 'baseline')::numeric;
      if v_baseline not between 0 and 100 then
        raise exception 'Tham số của phiên không hợp lệ.' using errcode = '22023';
      end if;
      v_baseline := round(v_baseline);
    end if;
  end if;

  -- Số câu cần lấy của từng nhóm; phần còn thiếu bù theo thứ tự ưu tiên ở dưới
  if p_mode = 'mixed' then
    v_q_correct := round(v_count * 0.60);
    v_q_wrong   := floor(v_count * 0.25);
    v_q_new     := v_count - v_q_correct - v_q_wrong;
  elsif p_mode = 'weakness' then
    v_q_new   := round(v_count * 0.70);
    v_q_wrong := v_count - v_q_new;
  end if;
  -- 'practice': không chia nhóm, lấy theo thứ tự ưu tiên câu mới → câu sai → câu đúng

  with
  -- Câu trả lời gần nhất của học viên với từng câu hỏi (bỏ bài thi chưa nộp: còn sửa được)
  hist as (
    select distinct on (an.question_id)
           an.question_id, an.is_correct, an.is_flagged, an.self_assessment, an.answered_at
    from public.answers an
    join public.attempts a on a.id = an.attempt_id
    where a.user_id = v_user
      and an.is_correct is not null
      and (coalesce(a.config ->> 'feedback', 'immediate') = 'immediate' or a.status = 'submitted')
    order by an.question_id, an.answered_at desc
  ),
  pool as (
    select q.id, q.skill, q.question_type,
           case
             when h.question_id is null then 'new'
             -- Đặt câu: học viên tự đánh giá "Chưa đúng" thì cũng xếp vào nhóm từng làm sai
             when h.is_correct and not h.is_flagged and h.self_assessment is distinct from false then 'correct'
             else 'wrong'
           end as grp,
           h.answered_at,
           random() as r
    from public.questions q
    left join hist h on h.question_id = q.id
    where q.status = 'active'
      and (v_level is null or q.level_id = v_level)
      and (v_types is null or q.question_type = any (v_types))
      and (v_grammar is null or q.grammar_point_id = v_grammar)
      and (
        v_targets is null
        or exists (
          select 1 from unnest(v_targets) as t(key)
          where case split_part(t.key, ':', 1)
                  when 'type'    then q.question_type = split_part(t.key, ':', 2)
                  when 'topic'   then q.topic_id::text = split_part(t.key, ':', 2)
                  when 'grammar' then q.grammar_point_id::text = split_part(t.key, ':', 2)
                  else false
                end
        )
      )
      and (
        q.question_type <> 'listening_picture'
        or (
          jsonb_typeof(q.content -> 'images') = 'array'
          and jsonb_array_length(q.content -> 'images') = 3
          and not exists (
            select 1 from jsonb_array_elements(q.content -> 'images') as img
            where jsonb_typeof(img.value) <> 'string' or img.value #>> '{}' = ''
          )
        )
      )
  ),
  ranked as (
    select p.*,
           -- Trong mỗi nhóm: ngẫu nhiên; riêng ôn điểm yếu lấy câu sai GẦN NHẤT trước
           row_number() over (
             partition by p.grp
             order by case when p_mode = 'weakness' and p.grp = 'wrong' then p.answered_at end desc nulls last, p.r
           ) as rn,
           case p.grp when 'new' then v_q_new when 'wrong' then v_q_wrong else v_q_correct end as quota,
           -- Thứ tự bù chỗ thiếu
           case
             when p_mode = 'weakness' then case p.grp when 'wrong' then 0 when 'new' then 1 else 2 end
             else case p.grp when 'new' then 0 when 'wrong' then 1 else 2 end
           end as fill_rank
    from pool p
  ),
  first_pick as (
    select * from ranked where rn <= quota
  ),
  extra as (
    select * from ranked
    where rn > quota
    order by fill_rank, rn
    limit greatest(v_count - (select count(*) from first_pick), 0)
  ),
  picked as (
    select * from first_pick
    union all
    select * from extra
  ),
  ordered as (
    select pk.*,
           -- Thứ tự xen kẽ: câu thứ nhất của mỗi dạng, rồi câu thứ hai của mỗi dạng…
           row_number() over (partition by pk.question_type order by random()) as turn,
           random() as r2
    from picked pk
  )
  select
    coalesce(array_agg(o.id order by
      case when p_mode = 'practice'
           then array_position(array['vocabulary', 'grammar', 'listening', 'reading', 'writing'], o.skill)
           else o.turn end,
      o.r2), '{}'),
    coalesce(jsonb_object_agg(o.id::text, o.grp), '{}'::jsonb)
  into v_ids, v_groups
  from ordered o;

  if cardinality(v_ids) = 0 then
    raise exception 'Chưa có câu hỏi phù hợp để tạo phiên.' using errcode = 'P0002';
  end if;

  insert into public.attempts (user_id, attempt_type, question_ids, config)
  values (
    v_user,
    p_mode,
    v_ids,
    jsonb_strip_nulls(jsonb_build_object(
      'mode', p_mode,
      'feedback', 'immediate',
      'level_id', v_level,
      'question_types', to_jsonb(v_types),
      'grammar_point_id', v_grammar,
      'count', v_count,
      'tag', v_tag,
      'targets', to_jsonb(v_targets),
      'baseline', v_baseline,
      'groups', case when p_mode in ('mixed', 'weakness') then v_groups end
    ))
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Tự đánh giá câu đặt câu đã nộp (gọi lại để đổi ý được)
-- ---------------------------------------------------------------------

create or replace function public.self_assess_answer(
  p_attempt_id  uuid,
  p_question_id uuid,
  p_correct     boolean
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user    uuid := auth.uid();
  v_attempt public.attempts;
  v_type    text;
begin
  if v_user is null or not exists (
    select 1 from public.profiles p where p.id = v_user and p.status = 'active'
  ) then
    raise exception 'Bạn cần đăng nhập để làm bài.' using errcode = '42501';
  end if;
  if p_correct is null then
    raise exception 'Bạn hãy chọn Câu của tôi đúng hoặc Chưa đúng.' using errcode = '22023';
  end if;

  select * into v_attempt
  from public.attempts a
  where a.id = p_attempt_id and a.user_id = v_user;
  if not found then
    raise exception 'Không tìm thấy phiên làm bài.' using errcode = 'P0002';
  end if;

  -- Chỉ tự đánh giá khi đã được xem câu mẫu: phiên hiện đáp án ngay, hoặc bài đã nộp
  if coalesce(v_attempt.config ->> 'feedback', 'immediate') <> 'immediate' and v_attempt.status <> 'submitted' then
    raise exception 'Bạn tự đánh giá được sau khi nộp bài.' using errcode = '55000';
  end if;

  select q.question_type into v_type
  from public.answers an
  join public.questions q on q.id = an.question_id
  where an.attempt_id = p_attempt_id and an.question_id = p_question_id;
  if not found then
    raise exception 'Bạn cần nộp câu này trước khi tự đánh giá.' using errcode = 'P0002';
  end if;
  if v_type <> 'writing_sentence' then
    raise exception 'Chỉ câu đặt câu mới tự đánh giá được.' using errcode = '22023';
  end if;

  update public.answers an
  set self_assessment = p_correct
  where an.attempt_id = p_attempt_id and an.question_id = p_question_id;

  return jsonb_build_object('self_assessment', p_correct);
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Mở lại phiên: giống 0009, kèm self_assessment của câu đã nộp
-- ---------------------------------------------------------------------

create or replace function public.get_attempt(p_attempt_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user    uuid := auth.uid();
  v_attempt public.attempts;
  v_reveal  boolean;
  v_questions jsonb;
begin
  if v_user is null then
    raise exception 'Bạn cần đăng nhập để làm bài.' using errcode = '42501';
  end if;

  select * into v_attempt
  from public.attempts a
  where a.id = p_attempt_id and a.user_id = v_user;
  if not found then
    raise exception 'Không tìm thấy phiên làm bài.' using errcode = 'P0002';
  end if;

  v_reveal := coalesce(v_attempt.config ->> 'feedback', 'immediate') = 'immediate'
              or v_attempt.status = 'submitted';

  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id',          q.id,
             'type',        q.question_type,
             'skill',       q.skill,
             'level_id',    q.level_id,
             'content',     q.content,
             'audio_text',  q.audio_text,
             'result',      case when an.id is null then null else jsonb_build_object(
                              'user_answer', an.user_answer,
                              'is_flagged',  an.is_flagged,
                              'self_assessment', an.self_assessment,
                              'is_correct',  case when v_reveal then an.is_correct end,
                              'answer',      case when v_reveal then q.answer end,
                              'explanation', case when v_reveal then q.explanation end
                            ) end
           ) order by ids.ord), '[]'::jsonb)
  into v_questions
  from unnest(v_attempt.question_ids) with ordinality as ids(id, ord)
  join public.questions q on q.id = ids.id
  left join public.answers an on an.attempt_id = v_attempt.id and an.question_id = q.id;

  return jsonb_build_object(
    'id',            v_attempt.id,
    'attempt_type',  v_attempt.attempt_type,
    'status',        v_attempt.status,
    'config',        v_attempt.config,
    'started_at',    v_attempt.started_at,
    'submitted_at',  v_attempt.submitted_at,
    'correct_count', v_attempt.correct_count,
    'questions',     v_questions
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 7. HSK 2 theo bản 3.0: tối đa 300 điểm, đạt từ 180
-- ---------------------------------------------------------------------

update public.hsk_levels set max_score = 300, pass_score = 180 where id = 2;

-- ---------------------------------------------------------------------
-- 8. Quyền gọi hàm (create or replace giữ quyền cũ; ghi lại cho rõ)
-- ---------------------------------------------------------------------

revoke execute on function public.grade_answer(text, jsonb, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.start_attempt(text, jsonb) from public, anon;
revoke execute on function public.get_attempt(uuid) from public, anon;
revoke execute on function public.self_assess_answer(uuid, uuid, boolean) from public, anon;
grant execute on function public.start_attempt(text, jsonb) to authenticated;
grant execute on function public.get_attempt(uuid) to authenticated;
grant execute on function public.self_assess_answer(uuid, uuid, boolean) to authenticated;

commit;
