// What a live org's transaction leaves undone or cannot know, and what the host is told: unrun events, class access and unchecked permissions (docs/explanation/design/preview.md).

import { sobjectOf, type NativeContext } from '@napex/plugin-api';
import { accessView } from './access-view.ts';
import { queuedEvents } from './event-bus.ts';

export function unrunEvents(ctx: NativeContext): string[] {
  const names = new Set(queuedEvents(ctx).map((e) => sobjectOf(e)!.describe.name));
  return [...names].map((name) => `${name} was published; its triggers and flows do not run in a component preview`);
}

/** Whether the user may call the class: what the org says when not, and what the run cannot check. */
export function classEntry(ctx: NativeContext, className: string): { refused?: string; warnings: string[] } {
  const view = accessView(ctx);
  const profile = view.profile();
  const warnings = profile?.unknown ? [`the source does not hold the ${profile.name} profile, so its object and field permissions are not checked`] : [];
  const reaches = view.reachesClass(className);
  if (reaches === false) {
    return { refused: `You do not have access to the Apex class named '${className}'.`, warnings: [...warnings, `neither the profile in source nor a held permission set gives class access to ${className}; the org's exact answer is not recorded`] };
  }
  if (reaches === undefined) warnings.push(`class access to ${className} is not known, as the source does not hold the ${profile?.name ?? "user's"} profile: the org may refuse this call`);
  return { warnings };
}
