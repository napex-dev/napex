// Records a real `napex test --all` and draws it as the animated terminal of the README and the website: `npm run demo -- <project>`.
// The lines appear at the moments they were printed, so the animation is as fast as the run. The published one is of
// https://github.com/SalesforceFoundation/NPSP, whose .napexrc names the five packages it depends on and three folders under unpackaged/
// (pre/account_record_types, pre/opportunity_record_types and config/core_instrumentation_mock_classes) as --source.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const project = process.argv[2] && resolve(process.argv[2]);
if (!project) {
  console.error("usage: npm run demo -- <folder of a Salesforce project>");
  process.exit(2);
}

/** Each printed line, with the milliseconds since the start. */
function record() {
  return new Promise((done, failed) => {
    const lines = [];
    const start = performance.now();
    let rest = "";
    const run = spawn(join(root, "bin/napex"), ["test", "--all"], { cwd: project });
    run.stdout.setEncoding("utf8").on("data", (chunk) => {
      const parts = (rest + chunk).split("\n");
      rest = parts.pop();
      for (const text of parts) lines.push({ at: performance.now() - start, text });
    });
    run.on("error", failed).on("close", () => (lines.some((line) => line.text.startsWith(" methods:")) ? done(lines) : failed(new Error("napex test printed no summary"))));
  });
}

await record(); // Fills the parse cache, as a second run on anyone's machine has it.
const lines = await record();
const found = lines.findIndex((line) => line.text.startsWith(" top gaps"));
if (found > 0) lines.splice(found); // The summary is the last thing on the screen.

const COMMAND = "napex test --all";
const ROWS = 17, LINE = 23, SIZE = 14, WIDTH = 860, BAR = 44, PAD = 24;
const HEIGHT = BAR + PAD * 2 + ROWS * LINE;
const TYPE_AT = 700, TYPED = TYPE_AT + 1100, RUN = TYPED + 350, HOLD = 6500;
const total = RUN + lines.at(-1).at + HOLD;
const pct = (ms) => `${((100 * ms) / total).toFixed(3)}%`;
/** A longer line wraps, as in a terminal of this width. */
const COLUMNS = /.{1,94}/g;
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** A line's text with the colours the terminal gives it. */
function paint(text) {
  const mark = text.match(/^( )([✓✗◆○])( \S+)(.*)$/);
  if (mark) {
    const kind = { "✓": "ok", "✗": "bad", "◆": "gap", "○": "mute" }[mark[2]];
    return ` <tspan class="${kind}">${mark[2]}</tspan>${mark[2] === "○" ? `<tspan class="mute">${escape(mark[3])}</tspan>` : escape(mark[3])}<tspan class="mute">${escape(mark[4])}</tspan>`;
  }
  const summary = text.match(/^( methods: )(\d+ pass)(.*?)(  [\d.]+ m?s)$/);
  if (summary) return `${summary[1]}<tspan class="ok">${summary[2]}</tspan><tspan class="mute">${summary[3]}</tspan><tspan class="strong">${summary[4]}</tspan>`;
  return `<tspan class="mute">${escape(text)}</tspan>`;
}

const rows = [{ at: 0, text: "" }, ...lines.flatMap(({ at, text }) => (text.match(COLUMNS) ?? [""]).map((part) => ({ at: RUN + at, text: part })))];
const y = (row) => BAR + PAD + row * LINE + SIZE;
const css = [];
const body = rows.map((row, i) => {
  if (!i || !row.text) return "";
  if (i >= ROWS) return `<text x="${PAD}" y="${y(i)}">${paint(row.text)}</text>`; // The scroll reveals it.
  css.push(`@keyframes l${i}{0%{opacity:0}${pct(row.at)}{opacity:1}}.l${i}{animation-name:l${i}}`);
  return `<text class="l l${i}" x="${PAD}" y="${y(i)}">${paint(row.text)}</text>`;
});
// The view follows the last line, as a terminal does.
const steps = new Map();
rows.forEach((row, i) => i >= ROWS && steps.set(pct(Math.round(row.at / 30) * 30), -(i - ROWS + 1) * LINE));
const scroll = [...steps].map(([at, by]) => `${at}{transform:translateY(${by}px)}`);
const end = -Math.max(0, rows.length - ROWS) * LINE;
const typed = [...COMMAND].map((c, i) => {
  css.push(`@keyframes c${i}{0%{opacity:0}${pct(TYPE_AT + (i * (TYPED - TYPE_AT)) / COMMAND.length)}{opacity:1}}.c${i}{animation-name:c${i}}`);
  return `<tspan class="l c${i}">${c}</tspan>`;
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="A terminal runs napex test --all on ${basename(project)}:${escape(lines.findLast((l) => l.text.startsWith(" methods:")).text.replace(" methods:", ""))}">
<style>
text{font:${SIZE}px ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;fill:#F6F6F2;white-space:pre}
.title{font:500 13px -apple-system,BlinkMacSystemFont,"Inter","Segoe UI",sans-serif;fill:#A3A499}
.ok{fill:#6FC598}.bad{fill:#FF8573}.gap{fill:#E0B566}.mute{fill:#A3A499}.strong{fill:#F6F6F2;font-weight:700}
.l,.view{animation-duration:${Math.round(total)}ms;animation-timing-function:step-end;animation-iteration-count:infinite}
.view{transform:translateY(${end}px);animation-name:view}
@keyframes view{0%{transform:none}${scroll.join("")}}
${css.join("\n")}
@media (prefers-reduced-motion:reduce){.l,.view{animation:none}}
</style>
<clipPath id="screen"><rect y="${BAR}" width="${WIDTH}" height="${HEIGHT - BAR - PAD}"/></clipPath>
<rect x=".5" y=".5" width="${WIDTH - 1}" height="${HEIGHT - 1}" rx="12" fill="#1B1C16" stroke="#3A3B32"/>
<path d="M1 ${BAR}H${WIDTH - 1}" stroke="#2B2C24"/>
<circle cx="22" cy="22" r="6" fill="#FF5F57"/><circle cx="42" cy="22" r="6" fill="#FEBC2E"/><circle cx="62" cy="22" r="6" fill="#28C840"/>
<text class="title" x="${WIDTH / 2}" y="27" text-anchor="middle">${escape(basename(project))}</text>
<g clip-path="url(#screen)"><g class="view">
<text x="${PAD}" y="${y(0)}" xml:space="preserve"><tspan class="mute">$ </tspan>${typed.join("")}</text>
${body.filter(Boolean).join("\n").replaceAll("<text ", '<text xml:space="preserve" ')}
</g></g>
</svg>
`;
const out = join(root, ".github/assets/demo.svg");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, svg);
console.log(`${out}  ${(svg.length / 1024).toFixed(1)} KB, ${(total / 1000).toFixed(1)} s a loop`);

// The website draws the same run itself: when each class was done, and what it counted.
const classes = lines.flatMap(({ at, text }) => {
  const line = text.match(/^ [✓✗◆] (\S+)  (\d+) pass · (\d+) fail · (\d+) not implemented  (.+)$/);
  return line ? [[Math.round(at), line[1], +line[2], +line[3], +line[4], line[5]]] : [];
});
const data = join(root, "website/src/data/run.json");
mkdirSync(dirname(data), { recursive: true });
writeFileSync(data, `${JSON.stringify({ project: basename(project), ms: Math.round(lines.at(-1).at), classes })}\n`);
console.log(`${data}  ${classes.length} classes`);
