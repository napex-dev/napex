// The start page: every component of the project, listed and searched.
import { ArrowRightIcon, SearchIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Kbd } from '@/components/ui/kbd';
import { walkLinks } from '@/lib/arrows';
import { pagePath } from '@/lib/server';

export interface Listed {
  name: string;
  label: string;
  description: string;
  visual: boolean;
  targets: string[];
  states: string[];
}

const placeOf = (target: string) => target.replace(/^lightning(Community)?__/, '');

function Row({ component: c }: { component: Listed }) {
  const about = [c.label !== c.name && c.label, c.description].filter(Boolean).join(' — ');
  return (
    <li className="relative flex flex-col gap-1.5 px-4 py-3 hover:bg-muted/50 has-[>a:focus-visible]:bg-muted/50">
      <a href={pagePath(c.name)} className="group/row flex items-center gap-3 outline-none after:absolute after:inset-0">
        <span className="font-mono text-[0.8125rem] font-medium">{c.name}</span>
        <span className="min-w-0 flex-1 truncate text-muted-foreground">{about}</span>
        <span className="flex gap-1 max-sm:hidden">
          {c.targets.map((t) => (
            <Badge key={t} variant="secondary">
              {placeOf(t)}
            </Badge>
          ))}
        </span>
        <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground opacity-0 group-focus-visible/row:opacity-100" />
      </a>
      {c.states.length > 0 && (
        <p className="relative z-10 flex flex-wrap gap-1 self-start">
          {c.states.map((state) => (
            <Badge key={state} variant="outline" render={<a href={pagePath(c.name, `?state=${encodeURIComponent(state)}`)} />}>
              {state}
            </Badge>
          ))}
          <Badge variant="ghost" className="text-muted-foreground" render={<a href={pagePath(c.name, '?view=all')} />}>
            all side by side
          </Badge>
        </p>
      )}
    </li>
  );
}

export function StartPage({ project, components }: { project: string; components: Listed[] }) {
  const [words, setWords] = useState(() => new URLSearchParams(location.search).get('q') ?? '');
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const visual = components.filter((c) => c.visual);
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  const found = visual.filter((c) => wanted.every((w) => `${c.name} ${c.label} ${c.description} ${c.targets.join(' ')}`.toLowerCase().includes(w)));

  useEffect(() => history.replaceState(null, '', words ? `/?q=${encodeURIComponent(words)}` : '/'), [words]);
  useEffect(() => {
    search.current?.focus();
    const typed = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== search.current) {
        e.preventDefault();
        search.current?.focus();
      } else walkLinks(e, list, search.current);
    };
    addEventListener('keydown', typed);
    return () => removeEventListener('keydown', typed);
  }, []);

  return (
    <div className="min-h-screen bg-stage">
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-16">
        <div className="flex items-center gap-3">
          <img src="/icon.svg" alt="Napex" className="size-10" />
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight">Component preview</h1>
            <p className="truncate font-mono text-xs text-muted-foreground">{project}</p>
          </div>
        </div>
        <InputGroup className="h-10 bg-background">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            ref={search}
            type="search"
            aria-label="Search components"
            placeholder={`Search ${visual.length} components`}
            value={words}
            onChange={(e) => setWords(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') list.current?.querySelector('a')?.click();
            }}
          />
          <InputGroupAddon align="inline-end">
            <Kbd>/</Kbd>
          </InputGroupAddon>
        </InputGroup>
        {found.length ? (
          <ul ref={list} className="divide-y overflow-hidden rounded-lg border bg-card">
            {found.map((c) => (
              <Row key={c.name} component={c} />
            ))}
          </ul>
        ) : (
          <p className="text-center text-muted-foreground">{visual.length ? 'Nothing matches.' : 'No lwc/ folders in the source folders.'}</p>
        )}
      </main>
    </div>
  );
}
