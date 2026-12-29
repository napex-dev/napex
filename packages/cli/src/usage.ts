// The usage text: the usage lines of the command registry and the project flags every project-opening command takes.

import pc from 'picocolors';
import { COMMANDS, type Command } from './commands.ts';

const PROJECT_FLAG_HELP = `${pc.bold('project flags')} (run, test, preview, gaps, check, fake; also one per line in .napexrc: user config folder, home, project; NAPEX_NO_RC=1 skips the files)
  --source <namespace>=<folder>    a source folder loaded under a namespace, repeatable (every .napexrc adds; the command line replaces them)
  --package <file>                 a package's signatures (napex package add --output): its methods return null, repeatable (as --source)
  --fakes <dir>                    Apex fakes, <dir>/<Namespace>/<Class>.cls, overriding the stubs
  --key-prefix <Object__c>=<abc>   the key prefix the org gave a custom object (source holds record Ids of it), repeatable
  --enhanced-email[=off]          org settings (default: a fresh scratch org's), each on, or =off: also --product-schedules,
  --person-accounts                  --multi-currency, --contacts-to-multiple-accounts. --person-accounts and
                                     --contacts-to-multiple-accounts load their variant's standard schema
  --locale <da_DK>  --timezone <Europe/Copenhagen>  --currency <DKK>   the org's and the running user's defaults
  --user-name <name>  --role <name>  --assign-perms <a,b>  --assign-psg <a,b>   the running user
  --default-duplicate-rules        the standard duplicate rules of a new org (off by default)
  --middle-names                   the org has middle names on: Contact, Lead and User have MiddleName
  --name-suffixes                  the org has name suffixes on: Contact, Lead and User have Suffix

${pc.bold('command flags in .napexrc')}: --seed <dir>, --jobs <n>, --heap <mode>, --target-org <org> and --allow-gaps may stand in a .napexrc too, for the commands that take them
${pc.bold('switches')} take =on (or =true) and =off (or =false), in a file and on the command line, which wins`;

export function usageText(command?: Command): string {
  return `${pc.bold('usage')}\n${(command ? [command] : COMMANDS).flatMap((c) => c.usage.map((u) => `  ${u}`)).join('\n')}\n\n${PROJECT_FLAG_HELP}`;
}
