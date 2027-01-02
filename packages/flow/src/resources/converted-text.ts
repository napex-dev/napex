// Flow runner: the text a flow writes for a number, a date or a checkbox that goes into a text field or a text variable, by where the value came from and by the running user's locale and language (flow questions of #183).

import { ApexException, MS_PER_DAY, string, temporalOf, type Value } from '@napex/apex-model';
import { fieldsOf, formatNumber, formatPattern, formatScaled, offsetAt } from '@napex/apex-values';
import { type FlowFormula, type FlowVariable, type XmlNode } from '@napex/schema';
import type { Build, Frame, Origin } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { kindOf } from './collections.ts';
import { exactly } from './number-text.ts';
import { isText } from './variable-types.ts';
import { resolveReference } from './flow-reference.ts';

export interface Writing {
  frame: Frame;
  element: string;
  origin?: Origin | undefined;
}

export const UNSET_CHECKBOX: Value = { t: 'Boolean', v: false };
export const UNSET_PARENT_CHECKBOX: Value = { t: 'Boolean', v: false };

const CONVERTED = new Set(['Number', 'Currency', 'Date', 'DateTime', 'Boolean']);
const GLOBAL_DATES: Readonly<Record<string, string>> = { currentdate: 'Date', currentdatetime: 'DateTime' };

const declared = (from: 'variable' | 'formula', resource: { dataType: string; scale?: number | undefined; isCollection?: boolean } | undefined): Origin | undefined =>
  resource && !resource.isCollection && CONVERTED.has(resource.dataType) ? { from, dataType: resource.dataType, scale: resource.scale } : undefined;

export function originOf(b: Build, node: XmlNode | undefined): Origin | undefined {
  const value = node?.children[0];
  if (!value) return undefined;
  if (value.name !== 'elementReference') return { from: 'literal' };
  const reference = resolveReference(b.def, value.text);
  const [field] = reference.path;
  const ofRecord: Origin | undefined = field === undefined ? undefined : { from: 'field' };
  switch (reference.kind) {
    case 'constant':
      return field === undefined && reference.constant.dataType === 'String' ? { from: 'constant' } : undefined;
    case 'variable':
      return field === undefined ? declared('variable', reference.variable) : reference.variable.objectType === undefined ? undefined : ofRecord;
    case 'formula':
      return field === undefined ? declared('formula', reference.formula) : undefined;
    case 'found records':
    case 'loop item':
      return ofRecord;
    case 'global':
      if (reference.global === '$flow') return declared('variable', { dataType: GLOBAL_DATES[field?.toLowerCase() ?? ''] ?? '' });
      return reference.global === '$record' || reference.global === '$record__prior' ? ofRecord : undefined;
    default:
      return undefined;
  }
}

interface Spelling {
  date: string;
  moment: string;
}

const SPELLINGS: Readonly<Record<string, Spelling>> = {
  en_US: { date: 'MMMM d, yyyy', moment: 'M/d/yyyy, h:mm a' },
  da_DK: { date: 'd. MMMM yyyy', moment: 'dd.MM.yyyy HH.mm' },
  de_DE: { date: 'd. MMMM yyyy', moment: 'dd.MM.yyyy, HH:mm' },
  en_GB: { date: 'd MMMM yyyy', moment: 'dd/MM/yyyy, HH:mm' },
  fr_FR: { date: 'd MMMM yyyy', moment: 'dd/MM/yyyy HH:mm' },
  de_CH: { date: 'd. MMMM yyyy', moment: 'dd.MM.yyyy, HH:mm' },
  en_CA: { date: 'MMMM d, yyyy', moment: 'yyyy-MM-dd, h:mm a' },
  en_IN: { date: 'd MMMM yyyy', moment: 'dd/MM/yyyy, h:mm a' },
  ja_JP: { date: 'yyyy年M月d日', moment: 'yyyy/MM/dd H:mm' },
};

const HALVES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'en_US en_US': { AM: 'AM', PM: 'PM' },
  'en_US de': { AM: 'AM' },
  'en_US fr': { AM: 'AM' },
  'en_US es': { PM: 'p.\u00a0m.' },
  'en_CA en_US': { AM: 'a.m.', PM: 'p.m.' },
  'en_CA fr': { PM: 'PM' },
  'en_IN en_US': { AM: 'am', PM: 'pm' },
  'en_IN da': { AM: 'AM', PM: 'PM' },
};

const MONTHS: Readonly<Record<string, readonly string[]>> = {
  da: ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
};

const ENGLISH = { locale: 'en_US', language: 'en_US' };
const STANDARD_TIMES = Date.UTC(1900, 0, 1);
const HALF_OF_DAY = /[AP]M$/;

type Unrecorded = (what: string) => Error;

function spellingFor(fr: Frame, gap: Unrecorded): Spelling {
  const { locale } = fr.host.userLocale();
  const spelling = SPELLINGS[locale];
  if (!spelling) throw gap(`for a user of the locale ${locale}`);
  return spelling;
}

function temporalText(fr: Frame, kind: 'Date' | 'Datetime', key: number, gap: Unrecorded): string {
  const { locale, language } = fr.host.userLocale();
  const { date, moment } = spellingFor(fr, gap);
  const zone = kind === 'Date' ? 'GMT' : fr.host.timeZone();
  const ms = kind === 'Date' ? key * MS_PER_DAY : key;
  if (zone !== 'GMT' && ms < STANDARD_TIMES) throw gap('before 1900');
  const { month } = fieldsOf(ms, offsetAt(zone, ms));
  const pattern = kind === 'Date' ? date : moment;
  const monthName = (): string => {
    const name = MONTHS[language]?.[month - 1];
    if (!name) throw gap(`with the name of month ${month} in the language ${language}`);
    return `'${name}'`;
  };
  const text = formatPattern(language === 'en_US' ? pattern : pattern.replace('MMMM', monthName), ms, zone, ENGLISH, fr.host.loc);
  return text.replace(HALF_OF_DAY, (half) => {
    const written = HALVES[`${locale} ${language}`]?.[half];
    if (!written) throw gap(`with ${half} in the locale ${locale} and the language ${language}`);
    return written;
  });
}

function numberText(fr: Frame, v: Value, origin: Origin, gap: Unrecorded): string {
  const exact = exactly(v);
  if (!exact) throw gap('that is not finite');
  const { locale } = fr.host.userLocale();
  if (origin.from !== 'variable' && origin.from !== 'formula') {
    spellingFor(fr, gap);
    return (formatNumber(v, locale, fr.host.loc) as { v: string }).v;
  }
  if (origin.scale === undefined) throw gap('with no scale');
  if (origin.dataType !== 'Currency') {
    spellingFor(fr, gap);
    return formatScaled(exact, origin.scale, locale, fr.host.loc);
  }
  const currency = fr.host.companyCurrency();
  if (currency !== 'USD') throw gap(`in the currency ${currency}`);
  return formatScaled(exact, origin.scale, 'en_US', fr.host.loc).replace(/^-?/, '$&$$');
}

export function asText({ frame, element, origin }: Writing, v: Value): Value {
  if (v === null || v.t === 'String') return v;
  const kind = kindOf(v);
  const gap: Unrecorded = (what) => flowGap(frame, element, `the text of a ${kind} ${what}`);
  if (!origin) throw gap('that comes from no variable, formula, record field or literal of its own type');
  if ((v === UNSET_CHECKBOX || v === UNSET_PARENT_CHECKBOX) && origin.from === 'field') return null;
  switch (kind) {
    case 'Boolean':
      return string(String((v as { v: boolean }).v));
    case 'Date':
    case 'Datetime':
      return string(temporalText(frame, kind, temporalOf(v)!.key, gap));
    case 'Time':
      if (frame.record) throw gap('in a flow that runs for a record');
      throw new ApexException('System.FlowException', 'Value of class com.force.swag.soap.Time is not a ValueType: STRING');
    case 'Integer':
    case 'Long':
    case 'Decimal':
    case 'Double':
      return string(numberText(frame, v, origin, gap));
    default:
      throw gap('in a text field');
  }
}

const WRITTEN_AS_IN_A_TEMPLATE = /^[^.,$]*$/;

export function formulaInTemplate(at: Writing, formula: FlowFormula, v: Value): Value {
  const text = asText({ ...at, origin: declared('formula', formula) }, v);
  const { locale } = at.frame.host.userLocale();
  if (locale !== 'en_US' && text?.t === 'String' && !WRITTEN_AS_IN_A_TEMPLATE.test(text.v)) throw flowGap(at.frame, at.element, `the formula ${formula.name} in a text template, for a user of the locale ${locale}`);
  return text;
}

export function givenToSubflow(at: Writing, variable: FlowVariable, v: Value): Value {
  const text = heldByVariable(at, variable, v);
  if (text === null && at.origin) throw flowGap(at.frame, at.element, `an empty value given to the text variable ${variable.name} of a subflow`);
  return text;
}

export function notToText({ frame, element }: Writing, v: Value): Value {
  if (v === UNSET_PARENT_CHECKBOX) throw flowGap(frame, element, 'an empty checkbox of a parent record, written to anything but a text');
  return v;
}

export function heldByVariable(at: Writing, variable: FlowVariable, v: Value): Value {
  if (!isText(variable)) return notToText(at, v);
  if (variable.dataType !== 'String' && v !== null && v.t !== 'String') throw flowGap(at.frame, at.element, `a ${kindOf(v)} given to the ${variable.dataType} variable ${variable.name}`);
  return asText(at, v);
}
