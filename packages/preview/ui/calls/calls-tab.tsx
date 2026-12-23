// The Calls tab: the log with its search and filters, and the entry that is picked beside or below it.
import { ListFilterIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CallDetail } from '@/calls/call-detail';
import { CallList } from '@/calls/call-list';
import { FILTERS, failed, isCall, lineOf } from '@/calls/entries';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { keep, kept } from '@/lib/kept';
import type { Call, Entry } from '@/lib/types';

interface Props {
  entries: Entry[];
  /** The run that goes on now. */
  running?: number;
  clear(): void;
  stop(run: number): void;
  mockThis(call: Call): void;
}

export function CallsTab({ entries, running, clear, stop, mockThis }: Props) {
  const [words, setWords] = useState('');
  const [filter, setFilter] = useState<string>(() => FILTERS.find((f) => f.key === kept('filter'))?.key ?? 'all');
  const [events, setEvents] = useState(false);
  const [picked, setPicked] = useState<number>();

  const goesOn = (e: Entry) => e.type === 'running' && e.run === running;
  /** What is no call and nothing wrong: shown only when asked for. */
  const quiet = (e: Entry) => !isCall(e) && !failed(e) && !goesOn(e);
  const test = FILTERS.find((f) => f.key === filter)!.test;
  const found = entries.filter((e) => (events || !quiet(e)) && test(e) && (isCall(e) ? (e.method ?? e.name ?? '') : lineOf(e)).toLowerCase().includes(words.toLowerCase()));
  const hidden = entries.filter(quiet).length;
  // Until a row is picked, the detail follows the newest error, or else the newest call.
  const current = useMemo(() => entries.find((e) => e.id === picked) ?? entries.findLast((e) => isCall(e) && failed(e)) ?? entries.findLast(isCall), [entries, picked]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 px-3 pb-3">
        <InputGroup className="min-w-32 flex-1">
          <InputGroupAddon>
            <ListFilterIcon />
          </InputGroupAddon>
          <InputGroupInput type="search" placeholder="Filter" aria-label="Filter calls" value={words} onChange={(e) => setWords(e.target.value)} />
        </InputGroup>
        <ToggleGroup
          aria-label="Show"
          variant="outline"
          spacing={0}
          value={[filter]}
          onValueChange={([next]) => {
            if (!next) return;
            setFilter(next);
            keep('filter', next);
          }}
        >
          {FILTERS.map(({ key, label, test: counted }) => {
            const count = key === 'all' ? 0 : entries.filter(counted).length;
            return (
              <ToggleGroupItem key={key} value={key}>
                {label}
                {count > 0 && <span className="text-xs text-muted-foreground tabular-nums">{count}</span>}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </div>
      <div className="flex min-h-0 flex-1 flex-col border-t @3xl/dock:flex-row">
        <div className="flex min-h-18 min-w-0 flex-1 flex-col">
          <CallList entries={found} current={current?.id} pick={setPicked} goesOn={goesOn} empty={entries.length ? 'No calls match.' : 'No calls yet.'} />
          <div className="flex justify-between px-2 pb-2">
            <Button variant="ghost" size="sm" className={hidden ? 'text-muted-foreground' : 'invisible'} onClick={() => setEvents(!events)}>
              {events ? 'Hide events' : `Show ${hidden} ${hidden === 1 ? 'event' : 'events'}`}
            </Button>
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={clear}>
              Clear
            </Button>
          </div>
        </div>
        <div className="min-h-0 min-w-0 flex-1 overflow-auto border-t @3xl/dock:border-t-0 @3xl/dock:border-l">
          <CallDetail key={current && `${current.id} ${goesOn(current)}`} entry={current} running={!!current && goesOn(current)} stop={stop} mockThis={mockThis} />
        </div>
      </div>
    </div>
  );
}
