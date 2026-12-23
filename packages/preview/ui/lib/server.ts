// How the pages ask the preview's server, and stay connected to it.
import type { Scenario } from '@/lib/types';

const encoded = encodeURIComponent;

export const get = async <T>(path: string): Promise<T> => (await fetch(path)).json();
export const post = (path: string, body: unknown) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
export const readScenario = (name: string, search: string) => get<Scenario>(`/api/scenario?component=${encoded(name)}&search=${encoded(search)}`);
export const framePath = (name: string, search: string) => `/frame/${encoded(name)}${search}`;
export const pagePath = (name: string, search = '') => `/c/${encoded(name)}${search}`;

/** What the frame of a component takes from the page around it. */
export interface FrameHook {
  receive(message: unknown): void;
  setState(search: string): void;
}
export const hookOf = (frame: HTMLIFrameElement | null): FrameHook | undefined => (frame?.contentWindow as { __napex?: FrameHook } | null | undefined)?.__napex;

interface Listener {
  opened(again: boolean): void;
  // The messages are as many as the server's; each reader knows the ones it takes.
  message(message: any): void;
  closed?(): void;
}

/** Listens to the server's events and connects again when the connection is lost. Returns what ends it. */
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
