// How the pages ask the preview's server, and stay connected to it.
import type { Scenario } from '@/lib/types';
import type { Push } from '../../src/session/index.ts';

const encoded = encodeURIComponent;

export const get = async <T>(path: string): Promise<T> => (await fetch(path)).json();
export const post = (path: string, body: unknown) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
export const readScenario = (name: string, search: string) => get<Scenario>(`/api/scenario?component=${encoded(name)}&search=${encoded(search)}`);
export const framePath = (name: string, search: string) => `/frame/${encoded(name)}${search}`;
export const pagePath = (name: string, search = '') => `/c/${encoded(name)}${search}`;

export interface FrameHook {
  receive(message: unknown): void;
  setState(search: string): void;
}
export const hookOf = (frame: HTMLIFrameElement | null): FrameHook | undefined => (frame?.contentWindow as { __napex?: FrameHook } | null | undefined)?.__napex;

interface Listener {
  opened(again: boolean): void;
  message(message: Push): void;
  closed?(): void;
}

export function connect({ opened, message, closed }: Listener): () => void {
  let over = false;
  let socket: WebSocket;
  let wait: ReturnType<typeof setTimeout>;
  const start = (again: boolean) => {
    socket = new WebSocket(`ws://${location.host}/api/events`);
    socket.onopen = () => opened(again);
    socket.onmessage = (e) => message(JSON.parse(e.data));
    socket.onclose = () => {
      if (over) return;
      closed?.();
      wait = setTimeout(() => start(true), 1000);
    };
  };
  start(false);
  return () => {
    over = true;
    clearTimeout(wait);
    socket.close();
  };
}
