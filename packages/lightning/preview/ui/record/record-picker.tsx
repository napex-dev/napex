// The record picker: a search over the names of an object's records, and the matches.
import { cn } from 'cn';
import { CheckIcon, SearchIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { get } from '@/lib/api';

interface Found {
  records: { id: string; name?: string }[];
  problem?: string;
}

interface Props {
  sobject: string;
  recordId: string;
  records: number;
  pick(id: string): void;
}

export function RecordPicker({ sobject, recordId, records, pick }: Props) {
  const [words, setWords] = useState('');
  const [found, setFound] = useState<Found>();
  useEffect(() => {
    if (!sobject) return setFound({ records: [], problem: 'Name an object to list its records.' });
    let late = false;
    const wait = setTimeout(async () => {
      const answer = await get<Found>(`/api/records?sobject=${encodeURIComponent(sobject)}&search=${encodeURIComponent(words)}`);
      if (!late) setFound(answer);
    }, words ? 120 : 0);
    return () => {
      late = true;
      clearTimeout(wait);
    };
  }, [sobject, words, records]);
  return (
    <div className="overflow-hidden rounded-lg border">
      <InputGroup className="rounded-none border-0 border-b">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput type="search" placeholder="Search records by name" aria-label="Search records by name" value={words} onChange={(e) => setWords(e.target.value)} />
      </InputGroup>
      <ul className="flex max-h-56 flex-col gap-px overflow-auto p-1">
        {found?.records.map((r) => (
          <li key={r.id}>
            <button type="button" aria-pressed={r.id === recordId} onClick={() => pick(r.id)} className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-muted">
              <CheckIcon className={cn('size-4 shrink-0', r.id !== recordId && 'invisible')} />
              <span className="min-w-0 flex-1 truncate">{r.name || r.id}</span>
              <span className="font-mono text-xs text-muted-foreground">{r.id}</span>
            </button>
          </li>
        ))}
        {found && !found.records.length && <li className="px-2 py-1.5 text-muted-foreground">{found.problem ?? `No ${sobject} records in the seed data.`}</li>}
      </ul>
    </div>
  );
}
