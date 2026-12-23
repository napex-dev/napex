// The picked entry of the Calls tab: a call's result or error, arguments, debug lines and warnings, or an event's line.
import { ChevronRightIcon, CircleAlertIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Code } from '@/calls/code';
import { isCall, lineOf, named } from '@/calls/entries';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Call, Entry, Outcome } from '@/lib/types';

const time = (entry: Entry) => new Date(entry.at).toLocaleTimeString();
const debugLines = (debug: Call['debug']) => debug.map((d) => (typeof d === 'string' ? d : `${d.line ?? ''}  ${d.message ?? JSON.stringify(d)}`)).join('\n');

function Problem({ message, type }: { message: string; type?: string }) {
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle className="line-clamp-none wrap-anywhere whitespace-pre-wrap">{message}</AlertTitle>
      {type && <AlertDescription className="font-mono text-xs wrap-anywhere">{type}</AlertDescription>}
    </Alert>
  );
}

/** The message, type and stack trace of what a component gets as `error`, with the whole of it folded away. */
function ErrorOutcome({ outcome }: { outcome: Outcome }) {
  const body = outcome.error?.body ?? outcome.error;
  const first = (Array.isArray(body) ? body[0] : body) as { message?: string; exceptionType?: string; errorCode?: string; stackTrace?: string } | undefined;
  const message = typeof body === 'string' ? body : first?.message;
  return (
    <>
      {message !== undefined && <Problem message={message} type={first?.exceptionType ?? first?.errorCode} />}
      {first?.stackTrace && <Code value={first.stackTrace} />}
      <Collapsible defaultOpen={!message} className="flex flex-col gap-2">
        <CollapsibleTrigger render={<Button variant="ghost" size="sm" className="group/raw self-start text-muted-foreground" />}>
          <ChevronRightIcon data-icon="inline-start" className="transition-transform group-data-panel-open/raw:rotate-90" />
          Raw JSON
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Code value={body} />
        </CollapsibleContent>
      </Collapsible>
    </>
  );
}

const MAIN: Record<Outcome['kind'], [label: string, view: (o: Outcome) => ReactNode]> = {
  result: ['Result', (o) => <Code value={o.value} />],
  error: ['Error', (o) => <ErrorOutcome outcome={o} />],
  gap: ['Gap', (o) => <p>{o.message}</p>],
  stopped: ['Stopped', (o) => <p>{o.message}</p>],
  problem: ['Problem', (o) => <Problem message={o.message ?? ''} type={o.file && `${o.file}:${o.line ?? 1}`} />],
  never: ['Result', () => <p className="text-muted-foreground">Never answers: the component goes on waiting.</p>],
};

/** The tab last looked at, which the next call opens on when it has it. */
let lastTab: string | undefined;

function CallView({ call, mockThis }: { call: Call; mockThis(call: Call): void }) {
  const [mainLabel, main] = MAIN[call.outcome.kind];
  const [name, owner] = named(call);
  const tabs: [string, ReactNode][] = [[mainLabel, main(call.outcome)]];
  if (call.type === 'call') tabs.push(['Arguments', <Code value={call.args} />]);
  tabs.push(['Debug', call.debug.length ? <Code value={debugLines(call.debug)} /> : <p className="text-muted-foreground">No debug lines.</p>]);
  if (call.warnings.length) tabs.push(['Warnings', <Code value={call.warnings.join('\n')} />]);
  const took = call.mocked ? 'answered by a mock' : `${Math.round(call.ms)} ms`;
  const about = [owner, call.type === 'job' ? '' : call.wire ? 'wire' : 'call', took, call.delay && `+${call.delay} ms`, time(call)].filter(Boolean);
  const canMock = call.type === 'call' && ['result', 'error', 'gap', 'problem'].includes(call.outcome.kind);
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-40 flex-1">
          <h2 className="font-mono font-semibold wrap-anywhere">{name}</h2>
          <p className="text-xs text-muted-foreground">{about.join(' · ')}</p>
        </div>
        {canMock && (
          <Button variant="outline" size="sm" onClick={() => mockThis(call)}>
            Mock this
          </Button>
        )}
      </div>
      <Tabs defaultValue={tabs.some(([label]) => label === lastTab) ? lastTab : mainLabel} onValueChange={(label) => (lastTab = String(label))} className="gap-3">
        <TabsList aria-label="Call">
          {tabs.map(([label]) => (
            <TabsTrigger key={label} value={label} className="px-3">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map(([label, view]) => (
          <TabsContent key={label} value={label} className="flex flex-col gap-3">
            {view}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

interface Props {
  entry?: Entry;
  running: boolean;
  stop(run: number): void;
  mockThis(call: Call): void;
}

export function CallDetail({ entry, running, stop, mockThis }: Props) {
  if (!entry) return <p className="p-4 text-muted-foreground">Select a call to see its result.</p>;
  if (isCall(entry)) return <CallView call={entry} mockThis={mockThis} />;
  return (
    <div className="flex flex-col items-start gap-2 p-4">
      <p className="wrap-anywhere whitespace-pre-wrap">{lineOf(entry)}</p>
      <p className="text-xs text-muted-foreground">
        {entry.type} · {time(entry)}
      </p>
      {running && (
        <Button variant="outline" size="sm" onClick={() => stop(entry.run!)}>
          Stop
        </Button>
      )}
    </div>
  );
}
