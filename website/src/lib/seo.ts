// What a search result shows for each page of the documentation: a title in the words people search for, and a description. The page's own heading stays short.
const pages: Record<string, [title: string, description: string]> = {
  'tutorials/getting-started': ['Get started: run your first Apex test locally', 'Install Napex with npm and run your first Apex test on macOS, Linux or Windows. You need Node.js 24 and a Salesforce project, but no org.'],
  'how-to/tdd-with-an-agent': ['Test-driven Apex with AI coding agents', 'Let Claude Code, Cursor or Codex write Apex test first: instructions to paste, a failing test in 0.3 seconds and results as JSON, with no deploy.'],
  'how-to/run-in-ci': ['Run Apex tests in CI without a Salesforce org', 'Run Apex tests on every pull request with GitHub Actions or any other CI system. JUnit and LCOV reports, minimum coverage, no org, no login, no secrets.'],
  'how-to/preview-a-component': ['Preview Lightning web components locally with Apex', 'See a Lightning web component in your browser, calling your real Apex on seed data from CSV files, before you deploy either.'],
  'how-to/test-permissions': ['Test Apex permissions and sharing locally', 'Test who may do what in Apex with System.runAs, permission sets and sharing rules, on your own machine and without a deploy.'],
  'how-to/fake-a-managed-package': ['Fake a managed package in Apex tests', 'Run Apex tests that call a managed package: read its signatures from an org, then write a fake for the methods your tests need.'],
  'how-to/contribute': ['Contribute to Napex', 'Report or build a missing Apex feature in Napex. The repository is set up for coding agents, with a prompt to start from.'],
  'reference/cli/index': ['CLI reference: every napex command', 'Every command of the Napex CLI for running Apex locally, with shared flags and exit codes.'],
  'reference/cli/test': ['napex test: run Apex tests from the command line', 'Run one Apex test method, one class or all of them locally, with code coverage, JSON, JUnit and LCOV output. Every flag of napex test.'],
  'reference/cli/run': ['napex run: run anonymous Apex locally', 'Run an Apex script on your own machine, like anonymous Apex, on seed data from CSV files and without an org.'],
  'reference/cli/preview': ['napex preview: Lightning web components in the browser', 'Open the Lightning web components of your project in a browser, calling your real Apex. Every flag of napex preview.'],
  'reference/cli/check': ['napex check: find Apex compile errors before a deploy', 'Find Apex compile errors, and metadata your source uses but does not contain, before a deploy does. Every flag of napex check.'],
  'reference/cli/gaps': ['napex gaps: what your Apex needs that is missing', 'List the Apex and platform features your project uses that Napex cannot run yet, without running a test.'],
  'reference/cli/package-add': ['napex package add: signatures of a managed package', "Read a managed package's Apex signatures from an org, so code that calls it compiles and runs locally."],
  'reference/cli/fake': ['napex fake: write a fake of a managed package class', 'Write a fake of a managed package class for you to fill in, so Apex tests that call the package can run locally.'],
  'reference/cli/docs': ["napex docs: search Salesforce's Apex guides offline", "Look up an Apex class, method or topic in Salesforce's guides from the command line."],
  'reference/cli/cache-clear': ['napex cache clear', "Empty the project's cache of parsed Apex files with napex cache clear."],
  'reference/configuration': ['Configuration: .napexrc and project flags', 'Describe your Salesforce org to Napex in a .napexrc file: person accounts, locale, time zone and every other project flag.'],
  'reference/permissions': ['Apex permissions and sharing rules, checked locally', 'How Napex checks sharing, object and field permissions in Apex, from the profiles, permission sets and sharing rules in your source.'],
  'reference/preview': ['Lightning web component preview reference', 'What the local preview of Lightning web components can do: seed data, mocked Apex calls, users and preview states.'],
  'reference/compatibility': ['Compatibility: which Apex features run locally', 'How closely Napex matches a real Salesforce org, which Apex and platform features it cannot run yet, and every known difference.'],
  'reference/flow-limits': ['Flow limits: what stops a Salesforce flow in a local test', 'The rare cases where a Salesforce flow stops a local Apex test, one to a line: by flow element, variable, formula and text.'],
  'reference/glossary': ['Glossary', "The words in Napex's output and documentation, such as Gap and Census, and what they mean."],
  'explanation/local-or-org': ['How to run Apex tests without a Salesforce org', 'Can you run Apex tests locally? Yes. How Napex compares with sf apex run test, when to run locally and when you still need an org.'],
  'explanation/how-napex-works': ['How Napex runs Apex locally', 'Napex is an Apex interpreter with an in-memory org behind it. What happens in a test run, how it is checked against real orgs and what a pass means.'],
  'explanation/how-features-are-found': ['How Napex finds missing Apex features', 'Where the list of supported Salesforce features comes from: Apex we run, open source projects and the Apex Reference Guide. And how to report a missing one.'],
};

export function seoOf(id: string): { title: string; description: string } {
  const page = pages[id];
  if (!page) throw new Error(`src/lib/seo.ts has no title and description for docs/${id}.md`);
  return { title: `${page[0]} | Napex`, description: page[1] };
}
