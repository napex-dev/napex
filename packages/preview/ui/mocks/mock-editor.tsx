// The editor of one method's answer: real, a result, an error or none, and how long it takes.
import { useEffect, useRef, useState } from 'react';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Mock, Outcome } from '@/lib/types';

const MODES = [
  { mode: 'real', label: 'Real' },
  { mode: 'result', label: 'Result' },
  { mode: 'error', label: 'Error' },
  { mode: 'never', label: 'Never answers' },
] as const;
type Mode = (typeof MODES)[number]['mode'];

export const modeOf = (mock?: Mock): Mode => (!mock ? 'real' : mock.never ? 'never' : mock.error !== undefined ? 'error' : mock.result !== undefined ? 'result' : 'real');
export const sayMock = (mock?: Mock) => [MODES.find((m) => m.mode === modeOf(mock))!.label, mock?.delay && `+${mock.delay} ms`].filter(Boolean).join(' ');

const pretty = (value: unknown) => JSON.stringify(value, null, 2);
const textOf = (mock?: Mock) => (mock?.error !== undefined ? (typeof mock.error === 'string' ? mock.error : pretty(mock.error)) : mock?.result !== undefined ? pretty(mock.result) : '');

/** The mock the fields say; throws when the text is no JSON where it has to be. */
function mockOf(mode: Mode, text: string, delay: string): Mock | null {
  const made: Mock = {};
  if (mode === 'result') made.result = JSON.parse(text);
  if (mode === 'error') made.error = text.trim().startsWith('{') ? JSON.parse(text) : text.trim() || 'Mocked error';
  if (mode === 'never') made.never = true;
  if (Number(delay) > 0) made.delay = Number(delay);
  return Object.keys(made).length ? made : null;
}

interface Props {
  name: string;
  mock?: Mock;
  answered(): Outcome | undefined;
  change(mock: Mock | null): Promise<boolean>;
  focus?: object;
}

export function MockEditor({ name, mock, answered, change, focus }: Props) {
  const [mode, setMode] = useState<Mode>(modeOf(mock));
  const [text, setText] = useState(textOf(mock));
  const [delay, setDelay] = useState(String(mock?.delay ?? ''));
  const [problem, setProblem] = useState('');
  const answer = useRef<HTMLTextAreaElement>(null);
  const held = JSON.stringify(mock ?? null);
  const applied = useRef(held);
  const latest = useRef(mock);
  latest.current = mock;
  /** Changes the server has not answered yet. */
  const pending = useRef(0);

  function follow() {
    const now = latest.current;
    setMode(modeOf(now));
    setText(textOf(now));
    setDelay(String(now?.delay ?? ''));
    setProblem('');
    applied.current = JSON.stringify(now ?? null);
  }
  // Only a change from elsewhere: this editor's own comes back later, and may find more typed since.
  useEffect(() => {
    if (!pending.current && held !== applied.current) follow();
  }, [held]);
  useEffect(() => {
    if (!focus) return;
    answer.current?.scrollIntoView({ block: 'nearest' });
    answer.current?.focus();
  }, [focus]);

  async function apply(next: Mode, said: string, wait: string) {
    let made: Mock | null;
    try {
      made = mockOf(next, said, wait);
    } catch (err) {
      return setProblem((err as Error).message);
    }
    setProblem('');
    if (JSON.stringify(made) === applied.current) return;
    applied.current = JSON.stringify(made);
    pending.current++;
    const taken = await change(made).finally(() => pending.current--);
    // What was picked did not happen.
    if (!taken) follow();
  }

  function choose(next: Mode) {
    // Starts from what the method last answered, which is nearer than an empty box.
    const last = answered();
    let said = text;
    if (next === 'result' && mock?.result === undefined) said = pretty(last?.kind === 'result' ? (last.value ?? null) : []);
    if (next === 'error' && mock?.error === undefined) said = last?.kind === 'error' ? pretty(last.error?.body) : 'Something went wrong';
    setMode(next);
    setText(said);
    void apply(next, said, delay);
  }

  return (
    <FieldGroup className="gap-3 p-3 pt-1">
      <ToggleGroup aria-label={`How ${name} answers`} variant="outline" size="sm" spacing={0} value={[mode]} onValueChange={([next]) => next && choose(next as Mode)}>
        {MODES.map((m) => (
          <ToggleGroupItem key={m.mode} value={m.mode}>
            {m.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {(mode === 'result' || mode === 'error') && (
        <Field data-invalid={!!problem || undefined}>
          <Textarea
            ref={answer}
            rows={6}
            spellCheck={false}
            aria-label={`Answer of ${name}`}
            aria-invalid={!!problem}
            className="max-h-96 font-mono text-xs md:text-xs"
            placeholder={mode === 'error' ? 'The error message, or the whole body as JSON' : 'The result as JSON'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => apply(mode, text, delay)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void apply(mode, text, delay);
            }}
          />
          {problem && <FieldError>{problem}</FieldError>}
        </Field>
      )}
      <Field orientation="horizontal">
        <FieldLabel htmlFor={`delay-${name}`} className="text-muted-foreground">
          Delay (ms)
        </FieldLabel>
        <Input
          id={`delay-${name}`}
          type="number"
          min={0}
          step={100}
          placeholder="0"
          aria-label={`Delay of ${name} in milliseconds`}
          className="w-28"
          value={delay}
          onChange={(e) => setDelay(e.target.value)}
          onBlur={() => apply(mode, text, delay)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void apply(mode, text, delay);
          }}
        />
      </Field>
    </FieldGroup>
  );
}
