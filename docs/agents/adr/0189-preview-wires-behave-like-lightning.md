# Preview wires share calls and emit as Lightning Data Service does

## Context

Components wire Apex and UI API adapters, and several wires may ask the same method with the same parameters. Parameters can be set one after another, and answers can come back out of order.

## Decision

Wires with the same key share one call and one cached value. A wire calls a turn after its parameters are set, only its latest run emits, and it emits only when what it would give has changed.

## Consequences

refreshApex and record refresh act on every wire of a key. Removing the turn counter or the delayed microtask causes duplicate calls or stale data.

## In the code

- `packages/lightning/preview/src/client/adapters.js`, `fieldOf`: Reading on through an empty relationship gives null (getFieldValue of @salesforce/lds-adapters-uiapi).
- `packages/lightning/preview/src/client/apex.js`, `asking`: The calls wires wait for, by key: wires of the same method and parameters share one.
- `packages/lightning/preview/src/client/apex.js`, `call`: One call of the server: what it gave as `value` or `error`, or `unmocked` for an adapter without a mock. `waiting` is told when the answer is one to wait for, so a wire can show that it loads.
- `packages/lightning/preview/src/client/apex.js`, `ask`: What a wire of this key gives: the call under way when there is one, else a new one, whose value is kept if it is still the latest.
- `packages/lightning/preview/src/client/apex.js`, `Wire.disconnect`: What it holds may be refreshed while it is away: a reconnect reads the cache, or asks again.
- `packages/lightning/preview/src/client/apex.js`, `Wire.run`: Fires once the reactive parameters are all defined, and again when one changes. `again` asks the server anew.
- `packages/lightning/preview/src/client/apex.js`, `Wire.run`: A turn later, so parameters set together make one call.
- `packages/lightning/preview/src/client/apex.js`, `Wire.run.turn`: Only the latest run emits: a slow answer must not overtake the one asked for after it.
- `packages/lightning/preview/src/client/apex.js`, `Wire.run.waiting`: A wire that holds a value shows nothing new while it waits, unless the wait is the mock's to show.
- `packages/lightning/preview/src/client/apex.js`, `Wire.emit.text`: Said once per key: an equal answer to other parameters is news, and so is a null where there was nothing yet.
- `packages/lightning/preview/src/client/apex.js`, `refreshApex`: Asks anew for what a wire gave, for it and every other wire of the same method and parameters.
- `packages/lightning/preview/src/client/apex.js`, `refreshRecords`: Lightning Data Service's one record cache: after a write through it, or a notify, every UI API wire that holds one of the records fetches it again. A wire whose record did not change emits nothing. Apex wires are left as they are.
- `packages/lightning/preview/src/client/wire-config.js`, `configOf.named`: Of those the wire names, one has to be there: `fields` not set yet is not a call without fields.
