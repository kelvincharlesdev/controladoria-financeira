export interface AppNavItem {
  key: string;
  label: string;
}

export interface AppNavProps {
  items: readonly AppNavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
}

export function AppNav({ items, activeKey, onSelect }: AppNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="flex flex-wrap gap-2 md:w-56 md:flex-col md:flex-nowrap"
    >
      {items.map((item) => {
        const active = item.key === activeKey;

        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors ${
              active
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-200 hover:text-slate-900"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
