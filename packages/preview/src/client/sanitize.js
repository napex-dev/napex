// What `lwc:inner-html` may put on the page: the markup DOMPurify allows, which runs no script.

// The copy the base components sanitize their rich text with, served as they are.
import DOMPurify from '/m/l/purifyLib/purify.js';

// FORCE_BODY keeps a stylesheet that comes first, and `target` keeps a link's new tab.
export const sanitize = (content) => DOMPurify.sanitize(String(content ?? ''), { FORCE_BODY: true, ADD_ATTR: ['target'] });
