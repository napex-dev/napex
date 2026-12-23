// The order of the documentation. A page in ../docs that is missing here fails the build, and so does a line here without a page.
export interface Section {
  title: string;
  /** What a reader of the section came for. */
  about: string;
  pages: Page[];
}
/** A page with pages of its own opens them in place of the menu. */
export type Page = [id: string, title: string, under?: [id: string, title: string][]];

export const sections: Section[] = [
  {
    title: 'Tutorials',
    about: 'Start here. One path from install to a passing test.',
    pages: [['tutorials/getting-started', 'Getting started']],
  },
  {
    title: 'How-to guides',
    about: 'Steps for a job you already have.',
    pages: [
      ['how-to/tdd-with-an-agent', 'TDD with an agent'],
      ['how-to/run-in-ci', 'Run tests in CI'],
      ['how-to/preview-a-component', 'Preview a component'],
      ['how-to/test-permissions', 'Test permissions'],
      ['how-to/fake-a-managed-package', 'Fake a managed package'],
      ['how-to/contribute', 'Contribute'],
    ],
  },
  {
    title: 'Reference',
    about: 'Every command, flag and rule, to look up.',
    pages: [
      [
        'reference/cli/index',
        'CLI',
        [
          ['reference/cli/test', 'napex test'],
          ['reference/cli/run', 'napex run'],
          ['reference/cli/preview', 'napex preview'],
          ['reference/cli/check', 'napex check'],
          ['reference/cli/gaps', 'napex gaps'],
          ['reference/cli/package-add', 'napex package add'],
          ['reference/cli/fake', 'napex fake'],
          ['reference/cli/docs', 'napex docs'],
          ['reference/cli/cache-clear', 'napex cache clear'],
        ],
      ],
      ['reference/configuration', 'Configuration'],
      ['reference/permissions', 'Permissions and sharing'],
      ['reference/preview', 'Component preview'],
      ['reference/compatibility', 'Compatibility'],
      ['reference/glossary', 'Glossary'],
    ],
  },
  {
    title: 'Explanation',
    about: 'What happens behind a test run.',
    pages: [
      ['explanation/local-or-org', 'Local or in an org'],
      ['explanation/how-napex-works', 'How Napex works'],
    ],
  },
];

export const pagesOf = (section: Section) => section.pages.flatMap(([id, title, under = []]) => [[id, title] as const, ...under]);
export const urlOf = (id: string) => `/${id.replace(/\/index$/, '')}`;
