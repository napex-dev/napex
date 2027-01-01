// The name of a missing feature, in full and in its general form, which holds no name from the project: a part put into it is hidden there unless it is marked as safe to show.

export interface Feature {
  text: string;
  general: string;
}

const HIDDEN = '…';

export const safeToShow = (name: string): Feature => ({ text: name, general: name });

export function feature(strings: TemplateStringsArray, ...parts: (string | number | Feature)[]): Feature {
  const joined = (shown: (part: string | number | Feature) => string) => strings.reduce((text, next, i) => `${text}${shown(parts[i - 1]!)}${next}`);
  return {
    text: joined((part) => (typeof part === 'object' ? part.text : String(part))),
    general: joined((part) => (typeof part === 'object' ? part.general : HIDDEN)),
  };
}

const GLOBALS = new Set(['$action', '$api', '$client', '$component', '$custommetadata', '$flow', '$label', '$objecttype', '$orchestration', '$organization', '$permission', '$profile', '$record', '$record__prior', '$resource', '$setup', '$system', '$user', '$userrole']);
const FLOW_FIELDS = new Set(['activestages', 'currentdate', 'currentdatetime', 'currentrecord', 'currentstage', 'faultmessage', 'interviewguid', 'interviewstarttime']);

export function referenceName(name: string): Feature {
  const [head = '', ...path] = name.split('.');
  const global = head.toLowerCase();
  if (!GLOBALS.has(global)) return feature`${name}`;
  if (!path.length || (global === '$flow' && path.length === 1 && FLOW_FIELDS.has(path[0]!.toLowerCase()))) return safeToShow(name);
  return feature`${safeToShow(head)}.${path.join('.')}`;
}
