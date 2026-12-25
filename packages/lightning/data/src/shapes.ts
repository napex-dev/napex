// What a component sends the UI API and gets back.

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export interface CallError {
  status: number;
  statusText: string;
  ok: false;
  headers: { [name: string]: string };
  body: Json;
}

export interface UiCall {
  adapter: string;
  args: { [name: string]: Json };
}

export type UiOutcome = { kind: 'result'; value: Json } | { kind: 'error'; error: CallError };
