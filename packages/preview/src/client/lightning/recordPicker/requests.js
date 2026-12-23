// What the record picker asks the server, and the error its `error` event and message get from a refused request.

import { mockable } from '/client/apex.js';

export const loadRecord = (config) => mockable('lightning/recordPicker.record')(config);
export const search = (config) => mockable('lightning/recordPicker.search')(config);

/** `{message, errorCode, output}`, as the reference names them. */
export function errorOf(failure) {
    const body = failure?.body;
    const first = Array.isArray(body) ? body[0] : body;
    return { message: first?.message ?? String(failure?.message ?? failure), errorCode: first?.errorCode, output: body };
}
