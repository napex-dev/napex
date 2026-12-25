// What a live call of a class is told: whether the running user reaches it, and what is not checked (docs/explanation/design/preview.md).

import type { AccessView } from '../access-view.ts';

export function classEntry(view: AccessView, className: string): { refused?: string; warnings: string[] } {
  const profile = view.profile();
  const warnings = profile?.unknown ? [`the source does not hold the ${profile.name} profile, so its object and field permissions are not checked`] : [];
  const reaches = view.reachesClass(className);
  if (reaches === false) {
    return { refused: `You do not have access to the Apex class named '${className}'.`, warnings: [...warnings, `neither the profile in source nor a held permission set gives class access to ${className}; the org's exact answer is not recorded`] };
  }
  if (reaches === undefined) warnings.push(`class access to ${className} is not known, as the source does not hold the ${profile?.name ?? "user's"} profile: the org may refuse this call`);
  return { warnings };
}
