// The documentation: every Markdown file in ../docs, except what is written for the agents that work on Napex. And the notes of each release. The files hold no frontmatter, so they read the same on GitHub.
import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';

export const collections = {
  docs: defineCollection({
    loader: glob({ base: '../docs', pattern: ['**/*.md', '!agents/**', '!README.md', '!explanation/design/**'], generateId: ({ entry }) => entry.replace(/\.md$/, '') }),
  }),
  releases: defineCollection({
    loader: glob({ base: '../.github/release-notes', pattern: 'v*.md', generateId: ({ entry }) => entry.replace(/\.md$/, '') }),
  }),
};
