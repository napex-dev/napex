import { answerFolders, answersTo, cacheAnswers, keptTickets, readKept } from '../packages/conformance/src/flow-hunt/answers.ts';
import { askNapex } from '../packages/conformance/src/flow-hunt/ask-napex.ts';
import { askPool, cleanOrg } from '../packages/conformance/src/flow-hunt/ask-org.ts';
import { differenceLines, KINDS, refusalLines, type Compared } from '../packages/conformance/src/flow-hunt/compare.ts';
import { keep, keptProblems, settle } from '../packages/conformance/src/flow-hunt/keep.ts';
import { nameOf, readQuestions, type Question } from '../packages/conformance/src/flow-hunt/questions.ts';
import { groupedBy } from '../packages/conformance/src/hunt/by.ts';
import { inPoolTurn, openPool } from '../packages/conformance/src/scratch-orgs/pool.ts';

const USAGE = `npm run -s flow-hunt -- <command>
  ask <ticket>... [--again]     asks the pool's orgs every question they have not answered yet, then compares; --again asks all of them
  compare [<ticket>...]         where Napex differs from the org: a table, and the differences of the named tickets in groups
  show <ticket> <question>...   one question whole: the Apex, the flow, the org's answer and Napex's. A question is Flow/run, or a part of it
  keep <ticket>...              writes the answers to packages/conformance/flow-answers/, with the questions still open
  check                         the kept answers against Napex, as the tests do
  settle                        after a fix: takes what got better off the open questions of every kept ticket, and names what got worse
  clean                         removes the flows and classes a stopped run left in the pool
Questions are in packages/conformance/src/flow-hunt/questions/, one file for each subject: docs/agents/recipes/flow.md, "Ask in bulk"`;

const SHOWN = 5;

const [command, ...rest] = process.argv.slice(2);
const flags = rest.filter((one) => one.startsWith('--'));
const named = rest.filter((one) => !one.startsWith('--'));
const folders = answerFolders();
const { questions, problems } = await readQuestions();

function refuse(message: string): never {
  console.error(`flow-hunt: ${message}`);
  process.exit(2);
}

function ofTickets(tickets: readonly string[]): Question[] {
  const known = new Set(questions.map((q) => String(q.ticket)));
  const unknown = tickets.filter((ticket) => !known.has(ticket));
  if (unknown.length) refuse(`no questions for ${unknown.join(', ')}. Write them in packages/conformance/src/flow-hunt/questions/. Tickets with questions: ${[...known].sort().join(', ')}`);
  return questions.filter((q) => !tickets.length || tickets.includes(String(q.ticket)));
}

const row = (cells: readonly (string | number)[]) => cells.map((cell, i) => (i ? String(cell).padStart(9) : String(cell).padEnd(8))).join('');

function compare(asked: readonly Question[], detailed: boolean): void {
  const answers = answersTo(asked, folders);
  const byTicket = groupedBy(askNapex(answers), (one) => one.question.ticket);
  const refused = new Map([...answers].flatMap(([q, answer]) => ('refused' in answer ? [[q, answer.refused] as const] : [])));
  const cellsOf = (own: readonly Question[], all: readonly Compared[]) => [
    own.length,
    ...KINDS.map((kind) => all.filter((one) => one.kind === kind).length),
    own.filter((q) => refused.has(q)).length,
    own.filter((q) => !answers.has(q)).length,
  ];
  console.log(row(['ticket', 'asked', ...KINDS, 'refused', 'unasked']));
  const tickets = [...groupedBy(asked, (q) => q.ticket)].sort(([a], [b]) => a - b);
  for (const [ticket, own] of tickets) console.log(row([`#${ticket}`, ...cellsOf(own, byTicket.get(ticket) ?? [])]));
  if (tickets.length > 1) console.log(row(['all', ...cellsOf(asked, [...byTicket.values()].flat())]));
  if (!detailed) return;
  for (const [ticket] of tickets) {
    const lines = [...differenceLines(byTicket.get(ticket) ?? []), ...refusalLines(new Map([...refused].filter(([q]) => q.ticket === ticket)))];
    if (lines.length) console.log([`\n#${ticket}`, ...lines].join('\n'));
  }
  console.log('\nOne question whole: npm run -s flow-hunt -- show <ticket> <question>');
}

async function ask(): Promise<void> {
  if (!named.length) refuse(`name the tickets to ask about\n${USAGE}`);
  const wanted = ofTickets(named);
  const flows = new Set(wanted.map((q) => q.flow));
  const wrong = problems.filter((problem) => flows.has(problem.split(':')[0]!));
  if (wrong.length) refuse(`the format refuses:\n${wrong.join('\n')}`);
  const answered = answersTo(wanted, folders);
  const unasked = flags.includes('--again') ? wanted : wanted.filter((q) => !answered.has(q));
  if (unasked.length) {
    const began = Date.now();
    const log = (line: string) => console.log(`${((Date.now() - began) / 1000).toFixed(0).padStart(4)}s  ${line}`);
    const pool = await openPool(undefined, undefined, log);
    log(`${unasked.length} questions in ${new Set(unasked.map((q) => q.flow)).size} flows, ${pool.length} orgs`);
    const failures = await askPool(pool, unasked, { log, answered: (given) => cacheAnswers(given, folders) });
    for (const failure of failures) console.log(`FAILED ${failure}`);
    if (failures.length) process.exitCode = 1;
  }
  console.log('');
  compare(wanted, named.length <= SHOWN);
}

function show(): void {
  const [ticket, ...parts] = named;
  if (!ticket || !parts.length) refuse(`name a ticket and a question\n${USAGE}`);
  const wanted = ofTickets([ticket]).filter((q) => parts.some((part) => nameOf(q).toLowerCase().includes(part.toLowerCase())));
  if (!wanted.length) refuse(`#${ticket} has no question like ${parts.join(', ')}`);
  const answers = answersTo(wanted, folders);
  const results = new Map(askNapex(answers).map((one) => [one.question, one]));
  let flow = '';
  for (const q of wanted.slice(0, SHOWN)) {
    const [answer, result] = [answers.get(q), results.get(q)];
    if (q.flow !== flow) console.log(`\n${q.xml.trim()}`);
    flow = q.flow;
    const org = !answer ? 'not asked yet' : 'said' in answer ? answer.said : `refused: ${answer.refused}`;
    console.log(`\n## ${nameOf(q)}\n${q.code.trim()}\n\norg:\n${org}\n\nnapex${result ? ` (${result.kind})` : ''}:\n${result?.napex ?? 'not run'}`);
  }
  if (wanted.length > SHOWN) console.log(`\n${wanted.length - SHOWN} more: ${wanted.slice(SHOWN).map(nameOf).join(', ')}`);
}

function keepAll(tickets: readonly string[]): void {
  for (const { ticket, answers, open } of keep(ofTickets(tickets), folders)) console.log(`#${ticket}: ${answers} answers kept, ${open} open`);
}

function check(): void {
  const found = keptProblems(questions, folders);
  for (const problem of found) console.log(problem);
  const open = keptTickets(folders).reduce((n, ticket) => n + Object.keys(readKept(ticket, folders)!.open).length, 0);
  console.log(found.length ? `${found.length} questions differ from what is kept: npm run -s flow-hunt -- settle takes off what got better` : `every kept answer is as listed, ${open} open`);
  if (found.length) process.exitCode = 1;
}

function settleKept(): void {
  const { better, worse } = settle(questions, folders);
  for (const line of worse) console.log(`WORSE ${line}`);
  console.log(`${better} questions got better${worse.length ? `, ${worse.length} are worse or changed: fix them, or keep their ticket again` : ''}`);
  if (worse.length) process.exitCode = 1;
}

async function clean(): Promise<void> {
  const pool = await openPool();
  for (const line of await Promise.all(pool.map((org) => inPoolTurn([org], async () => ({ org: org.targetOrg, ...(await cleanOrg(org)) }))))) console.log(`${line.org}: removed ${line.removed}, ${line.left.length} left ${line.left.slice(0, SHOWN).join(', ')}`);
}

const commands: Record<string, () => void | Promise<void>> = {
  ask,
  show,
  check,
  clean,
  compare: () => compare(ofTickets(named), named.length > 0),
  keep: () => (named.length ? keepAll(named) : refuse(`name the tickets to keep\n${USAGE}`)),
  settle: settleKept,
};

await (commands[command ?? ''] ?? (() => refuse(command ? `unknown command ${command}\n${USAGE}` : USAGE)))();
