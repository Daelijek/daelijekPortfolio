/** Short points with an accent hairline instead of a bullet: the only list style of the template. */
export default function CaseList({ items, className = '' }: { items: string[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <ul className={`space-y-3 ${className}`}>
      {items.map((item) => (
        <li key={item} className="flex gap-4 text-case-body text-fg-muted">
          <span aria-hidden="true" className="mt-[0.85em] h-px w-3 shrink-0 bg-accent" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
