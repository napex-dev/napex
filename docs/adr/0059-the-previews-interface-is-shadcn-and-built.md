# The preview's interface is React with shadcn components, and it is built

The pages around a previewed component were plain JavaScript and CSS that the server sent as they were. The preview is the part of Napex people look at, and it is to look like the product: calm, precise and in the Napex colours, in light and dark. Its own menus, dialogs and lists would have to be drawn and made accessible by hand for that. shadcn's components are both already.

So `packages/preview/ui` is a React app with shadcn's components (the Base UI ones), Tailwind and the Inter font. It covers everything around the component: the start page, a component's page and all states side by side.

- **The frame stays plain.** The component runs in a frame of its own with Salesforce's design system, always light as in the org. The preview's notices inside it (a Gap, an error, what is mocked) are a few elements and one stylesheet, in the same colours. No React and no Tailwind get near the component.
- **It is the one part of Napex that is built.** docs/adr/0057 rejects a bundler for the CLI because its code finds files next to itself. A page in a browser does no such lookup, and JSX and Tailwind have to be compiled anyway. Vite makes one script and one stylesheet with fixed names.
- **Who installs Napex gets it built.** `npm run build:package` puts the build in the package. React, Tailwind and Vite are `devDependencies`, so an install brings none of them. The licences of what the build holds are next to it (`licenses.md`, `licenses-styles.md`).
- **A clone builds it when needed.** `napex preview` builds the interface when it is missing or older than its source, so a clone needs no extra step. The build is not committed: it would conflict in every branch that touches the interface.
- **Colours say one thing each.** Ink is selection and focus, red is an error, green is well, amber is what is not real or not saved. They are tokens in `packages/preview/ui/ui.css`.
- **The page's state is still its URL**, and it uses the same API as before. The browser tests (`npm run test:browser`) were written against the old pages and find controls by role, so they held the new ones to the same behaviour.

## Considered options

- **The old pages with new colours.** Rejected: every menu, dialog and focus rule would stay ours to get right.
- **shadcn's look written by hand in plain CSS.** Rejected: it is a copy that has to be kept up by hand, without the behaviour.
- **Committing the build.** Rejected: large generated files in every review, and conflicts between branches.
- **Building on `npm install`.** Rejected: everyone who works on the interpreter would pay for a page they do not open.
