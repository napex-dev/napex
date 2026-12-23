// Every preview state of a component side by side, each in a frame of its own, for one look or one screenshot.
import { useEffect, useRef } from 'react';
import { connect, framePath, hookOf, pagePath } from '@/lib/server';
import { Bar } from '@/page/top-bar';

export function StatesPage({ name, states }: { name: string; states: string[] }) {
  const grid = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      connect({
        opened: (again) => again && location.reload(),
        message(message) {
          // Another set of states is another page.
          if (message.type === 'states' && message.components.includes(name)) return location.reload();
          for (const frame of grid.current!.querySelectorAll('iframe')) {
            const hook = hookOf(frame);
            if (message.type === 'restart') frame.contentWindow!.location.reload();
            else if (hook) hook.receive(message);
            else if (!['problems', 'log', 'running'].includes(message.type)) frame.contentWindow!.location.reload();
          }
        },
      }),
    [name],
  );
  return (
    <div className="flex min-h-screen flex-col bg-stage">
      <Bar href={pagePath(name)} title={`Back to ${name}`} name={name}>
        <h1 className="px-1 text-muted-foreground">{states.length === 1 ? '1 state' : `${states.length} states`}</h1>
      </Bar>
      <main ref={grid} className="grid grid-cols-[repeat(auto-fill,minmax(min(26rem,100%),1fr))] gap-4 p-4">
        {[undefined, ...states].map((state) => {
          const search = state ? `?state=${encodeURIComponent(state)}` : '';
          return (
            <section key={state ?? ''} className="overflow-hidden rounded-lg border bg-card">
              <h2 className="border-b px-3 py-2 font-medium">
                <a href={pagePath(name, search)} className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                  {state ?? 'No state'}
                </a>
              </h2>
              <iframe title={state ?? 'no state'} src={framePath(name, search)} className="block h-105 w-full bg-white" />
            </section>
          );
        })}
      </main>
    </div>
  );
}
