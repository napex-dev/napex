// Records a real `napex test --all --verbose` and draws it as the animated terminal of the README: `npm run demo -- <project>`. With `--website` it records when each class was done, for the website.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { terminal } from "./terminal-frames.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const website = process.argv[2] === "--website";
const folder = process.argv[website ? 3 : 2];
const project = folder && resolve(folder);
if (!project) {
  console.error("usage: npm run demo -- [--website] <folder of a Salesforce project>");
  process.exit(2);
}
if (!website && process.platform !== "darwin") {
  console.error("build-demo: records with the script command of macOS, so it runs only there");
  process.exit(2);
}
const napex = join(root, "bin/napex");

const CLASS = /^ [✓✗◆○] (\w[\w.]*)  (.+)  (\S+ m?s)$/;
const VERDICT = /^ [✓✗◆] (?:All )?[\d,]+ .*$/;
const countIn = (text, what) => Number(text.match(new RegExp(`([\\d,]+) ${what}`))?.[1].replaceAll(",", "") ?? 0);

function recordClasses() {
  return new Promise((done, failed) => {
    const lines = [];
    const start = performance.now();
    let rest = "";
    const run = spawn(napex, ["test", "--all", "--verbose"], { cwd: project });
    run.stdout.setEncoding("utf8").on("data", (chunk) => {
      const parts = (rest + chunk).split("\n");
      rest = parts.pop();
      for (const text of parts.filter((part) => CLASS.test(part) || VERDICT.test(part))) lines.push({ at: performance.now() - start, text });
    });
    run.on("error", failed).on("close", () => (lines.some((line) => VERDICT.test(line.text)) ? done(lines) : failed(new Error("napex test printed no summary"))));
  });
}

const COMMAND = "napex test --all --verbose";
const ROWS = 18, COLUMNS = 95;

const STARTED = "<napex starts>";

function recordTerminal() {
  return new Promise((done, failed) => {
    const chunks = [];
    let before = "", start;
    const { CI: _, NO_COLOR: __, ...env } = process.env;
    const session = `stty cols ${COLUMNS} rows ${ROWS} -echo; printf '${STARTED}'; exec "$0" test --all --verbose`;
    const run = spawn("/usr/bin/script", ["-q", "/dev/null", "sh", "-c", session, napex], { cwd: project, env: { ...env, TERM: "xterm-256color" }, stdio: ["ignore", "pipe", "inherit"] });
    run.stdout.setEncoding("utf8").on("data", (text) => {
      if (start !== undefined) return chunks.push({ at: performance.now() - start, text });
      before += text;
      const from = before.indexOf(STARTED);
      if (from < 0) return;
      start = performance.now();
      chunks.push({ at: 0, text: before.slice(from + STARTED.length) });
    });
    run.on("error", failed).on("close", () => (chunks.length ? done(chunks) : failed(new Error("the terminal session did not start"))));
  });
}

await recordClasses();
if (website) {
  const lines = await recordClasses();
  const classes = lines.flatMap(({ at, text }) => {
    const [, name, counts, took] = text.match(CLASS) ?? [];
    const row = name && [countIn(counts, "passed"), countIn(counts, "failed"), countIn(counts, "gap") + countIn(counts, "setup")];
    return row?.some(Boolean) ? [[Math.round(at), name, ...row, took]] : [];
  });
  const data = join(root, "website/src/data/run.json");
  writeFileSync(data, `${JSON.stringify({ project: basename(project), ms: Math.round(lines.at(-1).at), classes })}\n`);
  console.log(`${data}  ${classes.length} classes`);
  process.exit(0);
}

const chunks = await recordTerminal();

const LINE = 23, SIZE = 14, WIDTH = 860, BAR = 44, PAD = 24;
const HEIGHT = BAR + PAD * 2 + ROWS * LINE;
const TYPE_AT = 700, TYPED = TYPE_AT + 1100, RUN = TYPED + 350, HOLD = 6500, FRAME = 100;
const total = RUN + chunks.at(-1).at + HOLD;
const pct = (ms) => `${((100 * ms) / total).toFixed(2)}%`;
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

function paint(line) {
  const runs = [];
  for (const { character, colour, strong, mute } of line) {
    const look = [colour, strong && "strong", mute && "mute"].filter(Boolean).join(" ");
    if (runs.at(-1)?.look === look) runs.at(-1).text += character;
    else runs.push({ look, text: character });
  }
  return runs.map(({ look, text }) => (look ? `<tspan class="${look}">${escape(text)}</tspan>` : escape(text))).join("").trimEnd();
}

const shell = terminal(ROWS, COLUMNS);
const shown = Array.from({ length: ROWS }, () => []);
const keep = (at) => shell.screen().forEach((line, row) => {
  const text = paint(line);
  if (shown[row].at(-1)?.text !== text) shown[row].push({ at, text });
});
shell.write("\x1b[2m$ \x1b[22m");
keep(0);
[...COMMAND].forEach((character, i) => {
  shell.write(character);
  keep(TYPE_AT + (i * (TYPED - TYPE_AT)) / COMMAND.length);
});
shell.write("\r\n");
chunks.forEach(({ at, text }, i) => {
  shell.write(text);
  const next = chunks[i + 1];
  if (!next || Math.floor(next.at / FRAME) > Math.floor(at / FRAME)) keep(RUN + at);
});

const css = [];
const body = shown.map((states, row) => {
  const texts = [...new Set(states.map((state) => state.text))];
  const shift = (text) => `translateY(${-texts.indexOf(text) * LINE}px)`;
  const strip = texts.map((text, i) => text && `<text y="${i * LINE + SIZE + 2}">${text}</text>`).join("");
  if (!strip) return "";
  if (texts.length > 1) css.push(`.r${row}{transform:${shift(states.at(-1).text)};animation-name:r${row}}@keyframes r${row}{${states.map(({ at, text }) => `${pct(at)}{transform:${shift(text)}}`).join("")}to{transform:${shift(states.at(-1).text)}}}`);
  return `<svg x="${PAD}" y="${BAR + PAD + row * LINE - 2}" width="${WIDTH - PAD}" height="${LINE}"><g class="r r${row}">${strip}</g></svg>`;
});
const verdict = shell.screen().map((line) => line.map((cell) => cell.character).join("")).findLast((text) => VERDICT.test(text));
if (!verdict) throw new Error("napex test showed no result");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="A terminal runs ${COMMAND} on ${basename(project)}: ${escape(verdict.replace(/^ \S/, "").trim().replace(/ {2,}/, ", "))}">
<style>
text{font:${SIZE}px ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;fill:#F6F6F2;white-space:pre}
.title{font:500 13px -apple-system,BlinkMacSystemFont,"Inter","Segoe UI",sans-serif;fill:#A3A499}
.ok{fill:#6FC598}.bad{fill:#FF8573}.gap{fill:#E0B566}.now{fill:#7CC4D8}.mute{fill:#A3A499}.strong{font-weight:700}
.r{animation:${Math.round(total)}ms step-end infinite}
${css.join("\n")}
@media (prefers-reduced-motion:reduce){.r{animation:none}}
</style>
<rect x=".5" y=".5" width="${WIDTH - 1}" height="${HEIGHT - 1}" rx="12" fill="#1B1C16" stroke="#3A3B32"/>
<path d="M1 ${BAR}H${WIDTH - 1}" stroke="#2B2C24"/>
<circle cx="22" cy="22" r="6" fill="#FF5F57"/><circle cx="42" cy="22" r="6" fill="#FEBC2E"/><circle cx="62" cy="22" r="6" fill="#28C840"/>
<text class="title" x="${WIDTH / 2}" y="27" text-anchor="middle">${escape(basename(project))}</text>
${body.filter(Boolean).join("\n").replaceAll("<text ", '<text xml:space="preserve" ')}
</svg>
`;
const out = join(root, ".github/assets/demo.svg");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, svg);
console.log(`${out}  ${(svg.length / 1024).toFixed(1)} KB, ${(total / 1000).toFixed(1)} s a loop`);
