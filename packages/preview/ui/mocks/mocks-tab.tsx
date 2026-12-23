// The Mocks tab: how each imported method and adapter answers.
import { cn } from 'cn';
import { ChevronRightIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import type { Mock, Outcome, Scenario } from '@/lib/types';
import { MockEditor, modeOf, sayMock } from '@/mocks/mock-editor';

interface Props {
  shown: Scenario;
  open: Set<string>;
  setOpen(name: string, open: boolean): void;
  /** The method whose answer takes the keyboard, once for each new object. */
  focus?: { name: string };
  /** The last answer a method really gave. */
  answered(name: string): Outcome | undefined;
  /** Sets a method's unsaved mock; false when the server would not. */
  change(name: string, mock: Mock | null): Promise<boolean>;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Every method the component imports, and those only a mock names. */
export function methodsOf({ imported, mocks }: Scenario): string[] {
  return [...imported, ...Object.keys(mocks).filter((name) => !imported.some((n) => same(n, name)))];
}

export function MocksTab({ shown, open, setOpen, focus, answered, change }: Props) {
  const names = methodsOf(shown);
  return (
    <div className="flex flex-col gap-3 p-3 pt-0">
      <p className="px-1 text-muted-foreground">How each method answers.{shown.calloutMock && ` Callouts are answered by ${shown.calloutMock}.`}</p>
      {!names.length && <p className="px-1 text-muted-foreground">No Apex method or adapter is imported.</p>}
      <div className="flex flex-col divide-y rounded-lg border empty:hidden">
        {names.map((name) => {
          // A mock is found by its name in any case, as the server matches it.
          const mock = Object.entries(shown.mocks).find(([held]) => same(held, name))?.[1];
          const written = name.replace(/^lightning\//, '');
          const at = written.lastIndexOf('.');
          const faked = modeOf(mock) !== 'real' || !!mock?.delay;
          return (
            <Collapsible key={name} open={open.has(name)} onOpenChange={(next) => setOpen(name, next)}>
              <CollapsibleTrigger title={name} className="group/method flex h-10 w-full items-center gap-2 rounded-lg px-3 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring">
                <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-data-panel-open/method:rotate-90" />
                <span className="max-w-3/5 truncate font-mono text-[0.8125rem] font-medium">{written.slice(at + 1)}</span>
                <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{written.slice(0, Math.max(at, 0))}</span>
                <Badge variant={faked ? 'outline' : 'ghost'} className={cn(faked ? 'border-mark/40 text-mark' : 'text-muted-foreground')}>
                  {sayMock(mock)}
                </Badge>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <MockEditor name={name} mock={mock} answered={() => answered(name)} change={(next) => change(name, next)} focus={focus?.name === name ? focus : undefined} />
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </div>
      {shown.warnings.map((warning) => (
        <p key={warning} className="px-1 text-xs text-mark">
          {warning.replace(/^.*?napex-preview\//, '')}
        </p>
      ))}
    </div>
  );
}
