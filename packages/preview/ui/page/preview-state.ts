// The state of a component's page, which is its URL: changes it, tells the frame, and reads what the server makes of it.
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { framePath, get, hookOf, post, readScenario } from '@/lib/server';
import type { Changes, Info, Mock, Scenario } from '@/lib/types';
import { stateProblems } from '@/page/state-menu';
import { deviceOf } from '@/page/widths';
import { valueOf } from '../../src/client/values.js';

/** The parameters of the URL that are changes on top of a state. */
const OVERRIDE = /^(p\.|recordId$|objectApiName$|user$|profile$|permsets$|psgs$|role$|callout$|draft$)/;
/** A property emptied is one to take its own default again, which only a fresh component has. */
const FRESH = /^(p\.|recordId$|objectApiName$)/;
const deviceSeen = (device: string) => (device === 'phone' || device === 'tablet' ? device : 'desktop');

export function usePreviewState(name: string, firstInfo: Info, firstShown: Scenario) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [info, setInfo] = useState(firstInfo);
  const [shown, setShown] = useState(firstShown);
  const [search, setSearch] = useState(location.search);
  const mocking = useRef<Promise<unknown>>(Promise.resolve());
  const latest = useRef({ info, shown });
  latest.current = { info, shown };

  const load = useCallback(() => {
    frame.current!.src = framePath(name, location.search);
  }, [name]);

  /** Reads the URL's state anew; an answer that a later one has overtaken is dropped. */
  const asked = useRef(0);
  const read = useCallback(async () => {
    const turn = ++asked.current;
    const next = await readScenario(name, location.search);
    if (turn === asked.current) setShown(next);
  }, [name]);

  /** The frame takes a property without restarting; anything else starts it again. */
  const set = useCallback(
    (changes: Changes, restart = false) => {
      const next = new URLSearchParams(location.search);
      for (const [key, value] of Object.entries(changes)) {
        if (value === '' || value === undefined) {
          if (next.has(key) && FRESH.test(key)) restart = true;
          next.delete(key);
        } else next.set(key, value ?? '');
      }
      const made = next.size ? `?${next}` : '';
      history.replaceState(null, '', `${location.pathname}${made}`);
      setSearch(made);
      const live = hookOf(frame.current);
      if (restart || !live) load();
      else live.setState(made);
      return read();
    },
    [load, read],
  );

  /** Another state: the URL's changes over the old one go. */
  const another = useCallback((changes: Changes) => set({ ...Object.fromEntries([...new URLSearchParams(location.search).keys()].filter((k) => OVERRIDE.test(k)).map((k) => [k, ''])), ...changes }, true), [set]);

  /** The server would not: said, unless the toast that stays says it already. */
  const refuse = useCallback((error: string) => {
    if (!stateProblems(latest.current.shown).includes(error)) toast.error(error, { id: 'refused' });
  }, []);

  const problems = stateProblems(shown).join(' · ');
  useEffect(() => {
    if (problems) toast.error(problems, { id: 'state', duration: Infinity, action: shown.draftGone ? { label: 'Revert', onClick: () => another({}) } : undefined });
    else {
      toast.dismiss('state');
      toast.dismiss('refused');
    }
  }, [problems, shown.draftGone, another]);

  useEffect(() => {
    const moved = () => {
      setSearch(location.search);
      load();
      void read();
    };
    addEventListener('popstate', moved);
    return () => removeEventListener('popstate', moved);
  }, [load, read]);

  return {
    frame,
    info,
    shown,
    search,
    load,
    read,
    set,
    another,
    refuse,
    /** The component's declaration may have changed with a save. */
    async readInfo() {
      const answer = await fetch(`/api/component?name=${encodeURIComponent(name)}`);
      if (answer.ok) setInfo(await answer.json());
    },
    /** Sets a method's unsaved mock; false when the server would not. */
    mock(method: string, mock: Mock | null): Promise<boolean> {
      const change = async () => {
        const answer = await (await post('/api/draft', { component: name, search: location.search, changes: { [method]: mock } })).json();
        if (answer.error) {
          refuse(answer.error);
          return false;
        }
        await set({ draft: answer.draft ?? '' });
        return true;
      };
      // One after the other: each adds to the draft the one before it left in the URL.
      const done = mocking.current.then(change);
      mocking.current = done.catch(() => false);
      return done;
    },
    async save(state: string) {
      const query = new URLSearchParams(location.search);
      const props = Object.fromEntries(latest.current.info.props.filter((p) => query.has(`p.${p.name}`)).map((p) => [p.name, valueOf(query.get(`p.${p.name}`), p.type)]));
      const answer = await (await post('/api/save', { component: name, search: location.search, name: state, props })).json();
      if (answer.error) return refuse(answer.error);
      await another({ state: answer.state });
      toast.success(`Saved state ${answer.state}`);
    },
    setWidth(width: string) {
      const device = deviceOf(width);
      // The form factor is read when a module loads, so another one starts the component again.
      const told = (frame.current?.contentWindow as { __preview?: { formFactor?: string } } | null | undefined)?.__preview?.formFactor;
      const now = told === 'Small' ? 'phone' : told === 'Medium' ? 'tablet' : 'desktop';
      void set({ width, device }, deviceSeen(device) !== now);
    },
    async reset() {
      const answer = await post('/api/reset', {});
      if (answer.ok) toast.success('Data reset to the seed data');
      else refuse((await answer.json()).error);
    },
  };
}

/** What a component's page needs before it can be drawn. */
export async function firstOf(name: string) {
  const found = await fetch(`/api/component?name=${encodeURIComponent(name)}`);
  const info: Info = found.ok ? await found.json() : { name, props: [], objects: [], targets: [], suggestions: [] };
  const [shown, choices] = await Promise.all([readScenario(name, location.search), get<import('@/lib/types').Choices>('/api/users')]);
  return { name, info, shown, choices };
}
