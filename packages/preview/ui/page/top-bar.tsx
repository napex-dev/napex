// The top bar of a component's page: its name, the preview state, what is mocked, the user, the width buttons and the connection.
import { cn } from 'cn';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Scenario } from '@/lib/types';
import { WIDTHS } from '@/page/widths';

export function Bar({ href, title, name, children }: { href: string; title: string; name: string; children: ReactNode }) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-background px-3">
      <a href={href} title={title} className="flex min-w-0 items-center gap-2.5 rounded-md font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <img src="/icon.svg" alt="Napex" className="size-6" />
        <span className="truncate">{name}</span>
      </a>
      <Separator orientation="vertical" className="mx-1 my-auto h-4!" />
      {children}
    </header>
  );
}

/** What is mocked, in counts and words. */
function sayMocked({ mocks, calloutMock }: Scenario): string[] {
  const all = Object.values(mocks);
  const faked = all.filter((m) => m.never || m.result !== undefined || m.error !== undefined).length;
  return [faked && `${faked} mocked`, all.length - faked && `${all.length - faked} delayed`, calloutMock && 'callouts mocked'].filter((p): p is string => !!p);
}

interface Props {
  name: string;
  shown: Scenario;
  width: string;
  setWidth(width: string): void;
  live?: boolean;
  showMocks(): void;
  showUser(): void;
  states: ReactNode;
  more: ReactNode;
}

export function TopBar({ name, shown, width, setWidth, live, showMocks, showUser, states, more }: Props) {
  const mocked = sayMocked(shown);
  return (
    <Bar href="/" title="All components" name={name}>
      {states}
      <span className="flex-1" />
      {mocked.length > 0 && (
        <Button variant="outline" size="xs" aria-label={`${mocked.join(', ')}: show mocks`} className="rounded-full border-mark/40 text-mark hover:text-mark" onClick={showMocks}>
          {mocked.join(' · ')}
        </Button>
      )}
      {shown.user && shown.previewUser && (
        <Button variant="outline" size="xs" title="Calls run as this user" className="rounded-full" onClick={showUser}>
          As {shown.previewUser.name}
        </Button>
      )}
      <ToggleGroup aria-label="Component width" size="sm" spacing={1} value={[width || 'full']} onValueChange={([next]) => next && setWidth(next === 'full' ? '' : next)} className="max-sm:hidden">
        {WIDTHS.map(({ label, width: value, Icon }) => {
          const said = value ? `${label} ${value} px` : `${label} width`;
          return (
            <ToggleGroupItem key={label} value={value || 'full'} aria-label={said} title={said} className="px-0 text-muted-foreground aria-pressed:text-foreground">
              <Icon />
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      <Separator orientation="vertical" className="mx-1 my-auto h-4! max-sm:hidden" />
      <span role="status" className={cn('flex items-center gap-1.5 text-xs', live === false ? 'text-destructive' : 'text-muted-foreground')}>
        <span className={cn('size-1.5 rounded-full', live === undefined ? 'bg-ring' : live ? 'bg-success' : 'bg-destructive')} />
        {live === undefined ? 'Connecting' : live ? 'Live' : 'Disconnected'}
      </span>
      {more}
    </Bar>
  );
}
