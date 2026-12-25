// The log of a component's page: what the server's events add to it, and what they mean for the frame and the panel.
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { connect, get, hookOf, post } from '@/lib/api';
import type { Entry, Outcome } from '@/lib/types';
import type { usePreviewState } from '@/page/preview-state';

const SHOWN = 300;
const RECONNECTED = 'napex-reconnected';

export const stopRun = (run: number) => post('/api/stop', { run });

export function useLog(name: string, preview: ReturnType<typeof usePreviewState>) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [running, setRunning] = useState<number>();
  const [live, setLive] = useState<boolean>();
  const [records, setRecords] = useState(0);
  const seen = useRef(new Set<number>());
  const answered = useRef(new Map<string, Outcome>());
  const page = useRef(preview);
  page.current = preview;

  useEffect(() => {
    const add = (more: Entry[]) => {
      const fresh = more.filter((e) => !seen.current.has(e.id));
      for (const e of fresh) {
        seen.current.add(e.id);
        if (e.type === 'call' && !e.mocked) answered.current.set(e.method!.toLowerCase(), e.outcome);
      }
      if (fresh.length) setEntries((all) => [...all, ...fresh].slice(-SHOWN));
    };

    function logged(entry: Entry & { file?: string }) {
      add([entry]);
      if (entry.type === 'compile' && !entry.file!.includes('napex-preview')) toast.error(`Reload failed: ${entry.file!.split(/[\\/]/).pop()}${entry.line ? ` line ${entry.line}` : ''}, ${entry.message}`, { id: 'compile' });
      if (entry.type === 'reload' || entry.type === 'job' || (entry.type === 'call' && !entry.wire)) setRecords((n) => n + 1);
    }

    return connect({
      async opened(again) {
        setLive(true);
        if (again) {
          sessionStorage.setItem(RECONNECTED, '1');
          return location.reload();
        }
        if (sessionStorage.getItem(RECONNECTED)) {
          sessionStorage.removeItem(RECONNECTED);
          toast.success('Reconnected');
        }
        const state = await get<{ log: Entry[]; running: { run: number } | null }>('/api/state');
        add(state.log);
        setRunning(state.running?.run);
      },
      message(message) {
        const { frame, load, read, readInfo } = page.current;
        const hook = hookOf(frame.current);
        if (message.type === 'states') {
          if (!message.components.includes(name)) return;
          void read();
          hook?.receive(message);
        } else if (message.type === 'log') logged(message.entry);
        else if (message.type === 'running') {
          const run: number | undefined = message.running?.run;
          setRunning(run);
          if (run !== undefined) toast.warning('Apex is taking long', { id: 'running', duration: Infinity, action: { label: 'Stop', onClick: () => stopRun(run) } });
          else toast.dismiss('running');
        } else if (message.type === 'restart') {
          void readInfo().then(read);
          load();
        } else if (hook) hook.receive(message);
        else if (message.type !== 'problems') load();
      },
      closed() {
        setLive(false);
        toast.error('Connection to the preview lost. Reconnecting…', { id: 'lost', duration: Infinity });
      },
    });
  }, [name]);

  return { entries, running, live, records, clear: () => setEntries([]), answered: (method: string) => answered.current.get(method.toLowerCase()) };
}
