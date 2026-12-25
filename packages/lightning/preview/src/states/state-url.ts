// The URL of a component in a stated state: the side panel reads and writes the same parameters.

import type { UserChoice } from '@napex/project/live';

export interface ComponentState {
  recordId?: string;
  objectApiName?: string;
  props?: Record<string, string>;
  width?: number;
  host?: 'page' | 'modal';
  slds?: 1 | 2;
  state?: string;
  user?: UserChoice;
  calloutMock?: string;
}

function userParams(user: UserChoice): [string, string][] {
  if ('username' in user) return [['user', user.username]];
  const lists: [string, string[] | undefined][] = [
    ['permsets', user.permissionSets],
    ['psgs', user.permissionSetGroups],
  ];
  return [['profile', user.profile], ...lists.filter(([, names]) => names?.length).map(([key, names]): [string, string] => [key, names!.join(',')]), ...(user.role ? ([['role', user.role]] as [string, string][]) : [])];
}

export function componentUrl(base: string, component: string, state: ComponentState = {}): string {
  const query = new URLSearchParams();
  if (state.state) query.set('state', state.state);
  if (state.recordId) query.set('recordId', state.recordId);
  if (state.objectApiName) query.set('objectApiName', state.objectApiName);
  for (const [name, value] of Object.entries(state.props ?? {})) query.set(`p.${name}`, value);
  for (const [key, value] of state.user ? userParams(state.user) : []) query.set(key, value);
  if (state.calloutMock) query.set('callout', state.calloutMock);
  if (state.width) query.set('width', String(state.width));
  if (state.host) query.set('host', state.host);
  if (state.slds) query.set('slds', String(state.slds));
  const text = query.toString();
  return `${base}/c/${encodeURIComponent(component)}${text ? `?${text}` : ''}`;
}
