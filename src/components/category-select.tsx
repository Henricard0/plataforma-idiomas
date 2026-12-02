import { CATEGORY_GROUPS, DEFAULT_CATEGORY } from "@/lib/config";

/** Seletor de área: idiomas agrupados junto das outras áreas. */
export function CategorySelect({
  id,
  name = "category",
  defaultValue = DEFAULT_CATEGORY,
  required,
}: {
  id: string;
  name?: string;
  defaultValue?: string | null;
  required?: boolean;
}) {
  return (
    <select id={id} name={name} className="input" defaultValue={defaultValue ?? DEFAULT_CATEGORY} required={required}>
      {CATEGORY_GROUPS.map((group) => (
        <optgroup key={group.label} label={group.label}>
          {group.items.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
