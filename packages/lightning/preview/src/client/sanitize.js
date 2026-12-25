// What `lwc:inner-html` may put on the page: the markup DOMPurify allows, which runs no script.

import DOMPurify from '/m/l/purifyLib/purify.js';

export const sanitize = (content) => DOMPurify.sanitize(String(content ?? ''), { FORCE_BODY: true, ADD_ATTR: ['target'] });
