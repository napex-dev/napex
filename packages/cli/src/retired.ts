// What a run refuses before it starts: the commands and flags the setup of docs/explanation/design/project.md retired.

/** The line that says what replaced a retired command or flag in `argv`, or undefined when none is used. */
export function retired(argv: string[], words: string[]): string | undefined {
  const name = words[0] === 'org' ? `org ${words[1]}` : words[0];
  if (name === 'org mock') return 'napex org mock is gone: there is no org mirror. The standard schema ships with napex and your source goes on top of it; run napex from your sfdx project, and set the org with flags in .napexrc.';
  if (name === 'validate') return 'napex validate is gone: napex check type checks the project and lists the missing metadata.';
  const old = ['--project', '--classes', '--run-as', '--from-org', '--from-source', '--variant'].find((f) => argv.includes(f));
  if (old === '--variant') return '--variant is gone: the org variant follows the setting flags (--person-accounts, --contacts-to-multiple-accounts).';
  if (old) return `${old} is gone: napex opens the sfdx project around the working folder, and flags go on the command line or in .napexrc.`;
  return undefined;
}
