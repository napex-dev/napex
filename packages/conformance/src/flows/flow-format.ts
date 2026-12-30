// The committed format of a flow and how often real flows use each part of it, both written by scripts/build-flow-format.ts.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { FlowFormat, FormatField } from './wsdl.ts';

export interface FlowUsage {
  flows: number;
  fields: Record<string, number>;
  values: Record<string, number>;
}

export const FORMAT_FILE = fileURLToPath(new URL('./flow-format.json', import.meta.url));
export const USAGE_FILE = fileURLToPath(new URL('./flow-usage.json', import.meta.url));

const json = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

export const FORMAT: FlowFormat = json(FORMAT_FILE);

export const readUsage = (): FlowUsage => json(USAGE_FILE);

export const VALUE_TYPE = 'FlowElementReferenceOrValue';
export const CONNECTOR_TYPE = 'FlowConnector';

const fields = new Map(Object.entries(FORMAT.types).map(([type, own]) => [type, new Map(own.map((f) => [f.name, f]))]));

export const fieldOf = (type: string, name: string): FormatField | undefined => fields.get(type)?.get(name);

const FILLED_IN: Record<string, string | number> = { locationX: 0, locationY: 0, defaultConnectorLabel: 'Default Outcome' };

export const filledIn = (field: string, name: unknown): unknown => (field === 'label' ? name : FILLED_IN[field]);
