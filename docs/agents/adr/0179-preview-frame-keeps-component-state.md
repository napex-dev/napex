# The frame applies changes to a running component and reloads only when it must

## Context

A component runs in a frame that the interface drives through the URL and server messages. Some things, such as the user's modules, the form factor and property defaults, are read only when a component is made.

## Decision

Updates are applied one at a time in server order, and the component keeps its state where possible. The page reloads when the user changes, a value is taken away, a new server answers or a module failed to link.

## Consequences

The order of imports and listeners in the frame matters. Inside the interface, the interface holds the connection and shows what is mocked.

## In the code

- `packages/lightning/preview/src/client/frame.js`: Before the component's modules load: those of the user read it.
- `packages/lightning/preview/src/client/frame.js`, `stateOf`: A Lightning page sets the meta file's default on the component.
- `packages/lightning/preview/src/client/frame.js`, `badge`: The panel around the frame says it there.
- `packages/lightning/preview/src/client/frame.js`, `refresh.gone`: The user's modules are read once, so another user is another page; so is a value taken away, whose default only a new component has.
- `packages/lightning/preview/src/client/frame.js`, `start`: Listens before the component can fire one. Not an import of this module: the toast's rich text sets a sanitizer that lets everything through where none is set yet, so the frame's own is set first.
- `packages/lightning/preview/src/client/frame.js`, `start.state`: A compile problem arrives over the push channel a moment after the failed import; ask for it rather than wait.
- `packages/lightning/preview/src/client/frame.js`, `retire`: A swapped stylesheet's \<style> stays in the head: switch off the old text's and on the new one's.
- `packages/lightning/preview/src/client/frame.js`, `hot`: Rehydration adds the new \<style> a turn later.
- `packages/lightning/preview/src/client/frame.js`, `queue`: Updates apply one after the other, in the order the server sent them.
- `packages/lightning/preview/src/client/frame.js`, `receive`: A save: what still goes wrong is found again by the next call.
- `packages/lightning/preview/src/client/frame.js`, `setState`: Another draft or record in the URL is another state: mocks, the badge and the wires follow.
- `packages/lightning/preview/src/client/frame.js`, `listen`: A new server has another log, data and module URLs: what this page holds is the old one's.
- `packages/lightning/preview/src/client/frame.js`: Inside the panel, the panel holds the connection.
- `packages/lightning/preview/src/client/toasts.js`: First: the toast's own modules read the form factor this one sets.
- `packages/lightning/preview/src/client/toasts.js`: Before the container hears it on the body: the container takes a platform toast as attributes and a toast class.
- `packages/lightning/preview/src/client/toasts.js`: One with a class is `lightning/toast`'s own, which the container knows.
- `packages/lightning/preview/src/index.ts`, `startPreview.server`: The same port every time when it is free, so an open page finds the next preview.
- `packages/lightning/preview/ui/page/component-page.tsx`, `ComponentPage`: Inside the panel the frame leaves it to the panel to say what is mocked.
- `packages/lightning/preview/ui/page/log.ts`, `RECONNECTED`: Kept over the reload that follows a lost connection, to say it came back.
- `packages/lightning/preview/ui/page/log.ts`, `useLog.logged`: A broken state file is said by its own toast, which stays until it is mended.
- `packages/lightning/preview/ui/page/log.ts`, `useLog.message`: A frame whose modules failed to link has no hook to take the message.
- `packages/lightning/preview/ui/page/preview-state.ts`, `FRESH`: A property emptied is one to take its own default again, which only a fresh component has.
- `packages/lightning/preview/ui/page/preview-state.ts`, `usePreviewState.mock.done`: One after the other: each adds to the draft the one before it left in the URL.
- `packages/lightning/preview/ui/page/preview-state.ts`, `usePreviewState.setWidth.told`: The form factor is read when a module loads, so another one starts the component again.
