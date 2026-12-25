// The list of the Calls tab: a row for each entry, walked with the arrow keys, that stays at its end while entries arrive.
import { cn } from 'cn';
import { CircleAlertIcon, ClockIcon, TriangleAlertIcon } from 'lucide-react';
import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { failed, isCall, lineOf, named } from '@/calls/entries';
import { Badge } from '@/components/ui/badge';
import type { Entry } from '@/lib/types';

interface Props {
  entries: Entry[];
  current?: number;
  pick(id: number): void;
  goesOn(entry: Entry): boolean;
  empty: string;
}

function Mark({ entry, waiting }: { entry: Entry; waiting: boolean }) {
  const [Icon, said, colour] = failed(entry) ? [CircleAlertIcon, 'error', 'text-destructive'] : waiting ? [ClockIcon, 'waiting', 'text-muted-foreground'] : [];
  if (Icon)
    return (
      <>
        <Icon aria-hidden className={cn('size-4', colour)} />
        <span className="sr-only">{said}</span>
      </>
    );
  return <span aria-hidden className={cn('size-1.5 rounded-full', isCall(entry) && entry.mocked ? 'bg-mark' : isCall(entry) ? 'bg-success' : 'bg-border')} />;
}

export function CallList({ entries, current, pick, goesOn, empty }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  useLayoutEffect(() => {
    if (atEnd.current && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [entries.length]);

  function walk(e: KeyboardEvent) {
    const rows = [...list.current!.querySelectorAll<HTMLElement>('[role="option"]')];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const to = ({ ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 } as Record<string, number>)[e.key];
    if (at < 0 || to === undefined) return;
    e.preventDefault();
    const next = rows[(to + rows.length) % rows.length]!;
    next.focus();
    pick(Number(next.dataset.id));
  }

  if (!entries.length) return <p className="flex-1 p-4 text-muted-foreground">{empty}</p>;
  const reachable = entries.some((e) => e.id === current) ? current : entries[0]!.id;
  return (
    <div
      ref={list}
      role="listbox"
      aria-label="Calls"
      className="flex min-h-0 flex-1 flex-col gap-px overflow-auto p-2"
      onKeyDown={walk}
      onScroll={(e) => (atEnd.current = e.currentTarget.scrollHeight - e.currentTarget.scrollTop - e.currentTarget.clientHeight < 40)}
    >
      {entries.map((entry) => {
        const [name, owner] = isCall(entry) ? named(entry) : ['', lineOf(entry)];
        return (
          <button
            key={entry.id}
            type="button"
            role="option"
            data-id={entry.id}
            aria-selected={entry.id === current}
            tabIndex={entry.id === reachable ? 0 : -1}
            onClick={() => pick(entry.id)}
            className="flex h-8 shrink-0 items-center gap-2 rounded-md px-2 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring aria-selected:bg-muted"
          >
            <span className="flex w-4 shrink-0 justify-center">
              <Mark entry={entry} waiting={goesOn(entry) || (isCall(entry) && entry.outcome.kind === 'never')} />
            </span>
            {name && (
              <span className="max-w-3/5 truncate font-mono text-[0.8125rem] font-medium" title={name}>
                {name}
              </span>
            )}
            <span className={cn('min-w-0 flex-1 truncate text-xs text-muted-foreground', !name && failed(entry) && 'text-destructive')}>{owner}</span>
            {isCall(entry) && entry.warnings.length > 0 && <TriangleAlertIcon role="img" aria-label="warnings" className="size-3.5 text-mark" />}
            {isCall(entry) &&
              (entry.mocked ? (
                <Badge variant="outline" className="border-mark/40 text-mark">
                  mock
                </Badge>
              ) : (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {Math.round(entry.ms)} ms{entry.delay ? ` +${entry.delay}` : ''}
                </span>
              ))}
          </button>
        );
      })}
    </div>
  );
}
