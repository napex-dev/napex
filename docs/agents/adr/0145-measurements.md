# The published demo and numbers come from recorded real runs

## Context

The README and the website show a terminal demo, benchmark times and pass counts.

## Decision

Scripts run napex on public projects and record what it prints and how long it takes, with a cold first run and the median of three warm ones. The website reads those files from the repository.

## Consequences

Changing the format of the test output can break the parsing in the demo script. Shares are shown as 100% only when they are all.

## In the code

- `scripts/benchmark.mjs`: Times `napex test --all` on real projects, for the Benchmarks page of the website: `npm run benchmark -- <folder>`. Every subfolder is a git clone of a project, with a .napexrc when it needs one. NPSP and EDA do: `--source` lines for the packages they build on and for the record types under their unpackaged/pre. A first run has an empty cache; the others are the median of three.
- `scripts/build-demo.mjs`: Records a real `napex test --all --verbose` in a terminal and draws it as the animation of the README: `npm run demo -- <project>`. It replays the session, each class as it finishes and the progress bar, at the speed it had. The published one is of https://github.com/SalesforceFoundation/NPSP, whose tests all pass: a demo with failures in it reads as if Napex does not work. Its .napexrc names the five packages it depends on and three folders under unpackaged/ (pre/account_record_types, pre/opportunity_record_types and config/core_instrumentation_mock_classes) as --source.
- `scripts/build-demo.mjs`: Fills the parse cache, as a second run on anyone's machine has it.
- `scripts/build-demo.mjs`, `--website`: The website draws a run of the same project itself, from when each class was done and what it counted.
- `scripts/terminal-frames.ts`: Knows only the terminal sequences `napex test` prints, and stops at any other, so a new one cannot draw a wrong demo.
- `website/astro.config.mjs`, `build`: One .html file per page: GitHub Pages answers /cli with cli.html, without a redirect.
- `website/astro.config.mjs`, `markdown`: The colours are the CSS variables in src/styles/site.css, so code follows the theme.
- `website/astro.config.mjs`, `vite`: The logo, the terminal demo and the measured numbers are read from the repository.
- `website/src/lib/data.ts`, `percent`: A share in percent, which is 100% only when it is all of them.
- `website/src/lib/docs.ts`, `htmlOf`: Shiki gives a flag the colour of any other argument.
