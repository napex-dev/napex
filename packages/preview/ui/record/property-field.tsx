// The editor of one @api property, by its type: a list, a text, a number, a date, a colour or JSON.
import { useState, type ReactNode } from 'react';
import { Choose } from '@/components/choose';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCommitted } from '@/lib/committed';
import type { Prop } from '@/lib/types';

/** A field's label, with what it is in the code at the other end. */
export function NamedLabel({ htmlFor, name, children }: { htmlFor: string; name: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <FieldLabel htmlFor={htmlFor}>{children}</FieldLabel>
      <span className="truncate font-mono text-xs text-muted-foreground">{name}</span>
    </div>
  );
}

const INPUTS: Partial<Record<Prop['type'], string>> = { number: 'number', date: 'date', datetime: 'datetime-local' };

interface Props {
  prop: Prop;
  /** What the URL says, and what the preview state does. */
  current: string | null;
  held: unknown;
  set(text: string): void;
}

export function PropertyField({ prop, current, held, set }: Props) {
  const [problem, setProblem] = useState('');
  const id = `property-${prop.name}`;
  const label = prop.label ?? prop.name;
  // What the state sets is what the field holds when the URL says nothing else.
  const fallback = held === undefined ? (prop.default ?? '') : typeof held === 'object' ? JSON.stringify(held) : String(held);
  const from = held === undefined ? 'default' : 'state';
  const text = useCommitted(current ?? '', (said) => {
    const trimmed = said.trim();
    if (prop.type === 'json' && trimmed) {
      try {
        JSON.parse(trimmed);
      } catch (err) {
        setProblem((err as Error).message);
        return false;
      }
    }
    setProblem('');
    set(trimmed);
  });

  let control: ReactNode;
  if (prop.options || prop.type === 'boolean') {
    const values = prop.options ?? ['true', 'false'];
    const inherited = fallback || (prop.options ? '' : 'false');
    control = <Choose id={id} label={label} value={current ?? ''} options={[{ label: `${from}${inherited && ` (${inherited})`}`, value: '' }, ...values.map((v) => ({ label: v, value: v }))]} onChange={set} />;
  } else if (prop.type === 'json') {
    control = <Textarea id={id} rows={3} spellCheck={false} aria-invalid={!!problem} placeholder={fallback || 'JSON'} className="font-mono text-xs md:text-xs" {...text} />;
  } else {
    control = <Input id={id} type={INPUTS[prop.type] ?? 'text'} placeholder={fallback} {...text} />;
    if (prop.type === 'color') {
      control = (
        <div className="flex gap-2">
          {control}
          {/* The browser's own colour dialog tells of every colour passed over; the one it closes on is applied. */}
          <Input key={current} type="color" aria-label={`Pick ${prop.name}`} defaultValue={current || fallback || '#000000'} className="w-10 shrink-0 p-1" onBlur={(e) => e.target.value !== (current || fallback || '#000000') && set(e.target.value)} />
        </div>
      );
    }
  }
  return (
    <Field data-invalid={!!problem || undefined}>
      <NamedLabel htmlFor={id} name={`${prop.name}: ${prop.type}`}>
        {label}
      </NamedLabel>
      {control}
      {problem && <FieldError>{problem}</FieldError>}
    </Field>
  );
}
