import { writeFileSync } from 'node:fs';
import { hunt, scriptOf, type Question } from './runtime-hunt.ts';

const [folder, ...flags] = process.argv.slice(2);
if (!folder) throw new Error('usage: hunt-values.ts <folder> [--set first|second] [--stored] [--keep <file>]');
const after = (flag: string): string | undefined => (flags.includes(flag) ? flags[flags.indexOf(flag) + 1] : undefined);

const TEXTS = {
  first: ['0', '-1', '2.50', '1e3', ' 7', '٣', '', 'x'],
  second: ['+4', '-0', '.5', '9999999999', '7 ', '५', '0x1F', '1,000'],
}[after('--set') ?? 'first'];
if (!TEXTS) throw new Error('--set is first or second');

const parsing: Question[] = ['Integer', 'Long', 'Decimal', 'Double'].flatMap((type) =>
  TEXTS.map((text) => ({ key: `${type}.valueOf(${text})`, code: `System.debug(${type}.valueOf('${text}'));` })),
);

const questions = [...parsing];
await hunt(folder, questions, { stored: flags.includes('--stored') });
const keep = after('--keep');
if (keep) writeFileSync(keep, scriptOf(questions, '// values: what each method gives for each input\n'));
