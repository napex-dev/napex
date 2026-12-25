import report from '../data/supported-lightning.json';
import { gradeOf } from './supported.ts';

const MOBILE_ONLY = 'lightning-barcode-scanner';
const PREFIX = 'lightning-';
const GROUPS: [name: string, holds: RegExp][] = [
  ['Buttons and menus', /^(button|menu)/],
  ['Record forms', /^(record-|input-field$|output-field$|messages$)/],
  ['Inputs', /^(input|textarea$|checkbox|radio|combobox$|select$|slider$|dual-listbox$|file-upload$|rich-text-toolbar|barcode)/],
  ['Formatted text', /^(formatted-|relative-date-time$)/],
  ['Tables, trees and lists', /^(datatable|tree|tile$|pill)/],
  ['Layout', /^(layout|card$|accordion|tab|carousel)/],
  ['Navigation and progress', /^(vertical-navigation|breadcrumb|progress|spinner$)/],
  ['Modals and messages', /^(modal|quick-action-panel$|toast|helptext$)/],
  ['Icons and images', /^(icon$|dynamic-icon$|avatar$|badge$|illustration$|empty-state$|map$)/],
  ['Flow, phone and OmniStudio', /^(flow$|click-to-dial$|service-cloud-voice|omnistudio)/],
];
const OTHER = 'Other';

const bare = (name: string) => name.slice(PREFIX.length);
const byName = (runs: boolean) => report.components.filter(({ name, by }) => (by !== null && name !== MOBILE_ONLY) === runs).map(({ name }) => name);
export const components = { runs: byName(true), missing: byName(false), all: report.components.length };

const groupOf = (name: string) => GROUPS.find(([, holds]) => holds.test(bare(name)))?.[0] ?? OTHER;
export const componentGroups = [...GROUPS.map(([name]) => name), OTHER]
  .map((name) => {
    const [runs, missing] = [components.runs, components.missing].map((names) => names.filter((each) => groupOf(each) === name).map((full) => ({ full, short: bare(full) }))) as [{ full: string; short: string }[], { full: string; short: string }[]];
    return { name, runs, missing, ...gradeOf({ built: runs.length > 0, runs, missing }, 'component') };
  })
  .filter(({ runs, missing }) => runs.length + missing.length > 0);

export const modules = report.modules
  .map((each) => ({ ...each, ...gradeOf(each, 'function') }))
  .sort((a, b) => Number(b.built) - Number(a.built) || b.runs.length - a.runs.length);
export const builtModules = modules.filter(({ built }) => built).length;
