export function NavigationTabs({
  items,
  value,
  onChange
}: {
  items: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <nav aria-label="Modul admin" className="admin-nav">
      {items.map(item => (
        <button
          type="button"
          key={item}
          className="admin-nav-item"
          onClick={() => onChange(item)}
          aria-current={value === item ? 'page' : undefined}
          aria-pressed={value === item}
        >
          {item}
        </button>
      ))}
    </nav>
  );
}
