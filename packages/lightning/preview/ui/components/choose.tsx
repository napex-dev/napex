// A list to choose one of, from shadcn's Select; an empty value is a choice like any other.
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const NONE = '\u0000';

interface Props {
  id?: string;
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange(value: string): void;
}

export function Choose({ id, label, value, options, onChange }: Props) {
  const items = options.map((o) => ({ label: o.label, value: o.value || NONE }));
  return (
    <Select items={items} value={value || NONE} onValueChange={(next) => onChange(next === NONE ? '' : String(next))}>
      <SelectTrigger id={id} aria-label={label} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start">
        <SelectGroup>
          {items.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
