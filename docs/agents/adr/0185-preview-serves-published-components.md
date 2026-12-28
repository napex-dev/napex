# The preview serves Salesforce's published base components and patches around them as little as possible

## Context

The published packages are built for an org, and some of their behaviour differs or needs compiler and runtime settings outside one.

## Decision

The preview compiles them with the options they need, and adds its own sanitizer, toast lifetimes, date writing and styles only where the published code cannot do what an org does.

## Consequences

A change to compiler options or to import order can break published components in ways their own code does not explain.

## In the code

- `packages/lightning/preview/src/client/frame.js`: `lwc:inner-html` sanitizes its markup in the org.
- `packages/lightning/preview/src/client/lightning/toast.js`, `Toast.show`: An object of its own, without what a `ShowToastEvent` would carry.
- `packages/lightning/preview/src/client/runtime.js`, `formFactor`: The device the URL says, else what its width says, else what this screen is: a narrow component area on a desktop stays Large.
- `packages/lightning/preview/src/client/runtime.js`: The engine's development warnings about the base components' own markup, which the org's production build never says.
- `packages/lightning/preview/src/client/runtime.js`: The browser's own note that a resize observer skipped a frame is no error of the component.
- `packages/lightning/preview/src/client/sanitize.js`: The copy the base components sanitize their rich text with, served as they are.
- `packages/lightning/preview/src/client/sanitize.js`, `sanitize`: FORCE_BODY keeps a stylesheet that comes first, and `target` keeps a link's new tab.
- `packages/lightning/preview/src/client/toastmodes.js`, `MODES`: As the ShowToastEvent documentation has the modes, which `lightning-toast` itself does not: `dismissible`, the default, goes after 3 seconds or by its button, `pester` after 3 seconds and has none, `sticky` only by the button.
- `packages/lightning/preview/src/client/toastmodes.js`, `platformToast.text`: The container fills links only; a piece of text in `messageData` is filled here.
- `packages/lightning/preview/src/client/toasts.js`, `lasting.renderedCallback`: Sticky, so that the component starts no timer of its own.
- `packages/lightning/preview/src/modules/compile.ts`, `OPTIONS`: How the org compiles a component. Part of the key of what is cached on disk.
- `packages/lightning/preview/src/modules/compile.ts`, `OPTIONS.enableSyntheticElementInternals`: Base components call attachInternals, which synthetic shadow allows only when compiled with this.
- `packages/lightning/preview/src/modules/compile.ts`, `OPTIONS.enableStaticContentOptimization`: Only speed, and with it on the engine fails to find the parts of some published templates (NebulaLogger's logBatchPurge).
- `packages/lightning/preview/src/modules/compile.ts`, `compileFile.script`: The compiler reads no types. Blanking them keeps every line and column where it was.
- `packages/lightning/preview/src/modules/compile.ts`, `compileFile.message`: Babel repeats the path and its own frame in the message; the first line says what is wrong.
- `packages/lightning/preview/src/modules/packages.ts`, `packageDir`: A package with `exports` may hide package.json: look for the folder instead.
- `packages/lightning/preview/src/server/pages.ts`, `THEME`: Before the first paint, so that a dark page does not start white; next-themes takes over from it.
- `packages/lightning/preview/src/modules/patches.ts`, `WRITTEN`: An org writes a date by the user's pattern (`dd-MM-yyyy`); outside Aura the package asks Intl, which has separators of its own.
- `packages/lightning/preview/src/server/server.ts`, `listen.route`: The stylesheets of SLDS name their fonts and images by `/assets/...`.
