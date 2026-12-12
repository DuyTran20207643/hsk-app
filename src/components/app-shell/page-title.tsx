// Tiêu đề trang kiểu iOS: dòng phụ viết hoa nhỏ + tiêu đề lớn (large title).
// Có thể thêm dòng mô tả dưới tiêu đề (subtitle) và nút ở bên phải (actions).
export function PageTitle({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="text-footnote font-semibold tracking-wide text-muted-foreground uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="text-large-title">{title}</h1>
        {subtitle && <p className="mt-1 text-subheadline text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
