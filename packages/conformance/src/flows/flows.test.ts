import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';
import { describe, expect, test } from 'vitest';
import { parseXml, type XmlNode } from '@napex/schema';
import { aboutText, nearText } from './about.ts';
import { FORMAT, fieldOf, readUsage } from './flow-format.ts';
import { problemsOf } from './flow-problems.ts';
import { each, flow, ref, route, type FlowPart, type FlowSpec, type FlowValue } from './index.ts';
import { specText } from './flow-text.ts';
import { metadataOf, xmlOf } from './flow-xml.ts';
import { typesText } from './type-text.ts';
import { usageOf } from './usage-count.ts';
import { formatOfWsdl } from './wsdl.ts';

const FLOWS = fileURLToPath(new URL('../../org/main/default/flows/', import.meta.url));
const conformanceFlows = readdirSync(FLOWS).filter((f) => f.endsWith('.flow-meta.xml')).map((f) => ({ name: f.replace('.flow-meta.xml', ''), xml: parseXml(readFileSync(`${FLOWS}${f}`, 'utf8'), f) }));

const variables: FlowPart = { variables: [{ name: 'vText', dataType: 'String' }] };
const assign = (name: string, value: FlowValue = 'x'): FlowPart => ({
  start: { connector: name },
  assignments: [{ name, assignmentItems: [{ assignToReference: 'vText', operator: 'Assign', value }] }],
});
const problems = (...parts: FlowPart[]) => problemsOf(metadataOf(flow('Sb_Test', ...parts)));

function inFormatOrder(node: XmlNode, type = 'Flow'): XmlNode {
  const place = (c: XmlNode) => FORMAT.types[type]?.findIndex((f) => f.name === c.name) ?? 0;
  return {
    ...node,
    children: node.children.filter((c) => !/^location[XY]$/.test(c.name)).sort((a, b) => place(a) - place(b)).map((c) => inFormatOrder(c, fieldOf(type, c.name)?.type)),
  };
}

function specOf(text: string): FlowSpec {
  const body = stripTypeScriptTypes(text).replace(/^import .*$/m, '').replace('export default', 'return');
  return new Function('flow', 'ref', body)(flow, ref) as FlowSpec;
}

describe('the format', () => {
  test('is the one the types were written from', () => {
    expect(readFileSync(new URL('./flow-types.ts', import.meta.url), 'utf8')).toBe(typesText(FORMAT));
  });

  test('reads a type with what it inherits first, and only the types a flow reaches', () => {
    const wsdl = `<!-- Metadata API version 68.0 --><definitions><types><xsd:schema>
      <xsd:complexType name="Flow"><xsd:sequence><xsd:element name="steps" minOccurs="0" maxOccurs="unbounded" type="tns:Step"/></xsd:sequence></xsd:complexType>
      <xsd:complexType name="Base"><xsd:sequence><xsd:element name="name" minOccurs="0" type="xsd:string"/></xsd:sequence></xsd:complexType>
      <xsd:complexType name="Step"><xsd:complexContent><xsd:extension base="tns:Base"><xsd:sequence><xsd:element name="kind" type="tns:Kind"/></xsd:sequence></xsd:extension></xsd:complexContent></xsd:complexType>
      <xsd:complexType name="Other"><xsd:sequence/></xsd:complexType>
      <xsd:simpleType name="Kind"><xsd:restriction base="xsd:string"><xsd:enumeration value="A"/></xsd:restriction></xsd:simpleType>
    </xsd:schema></types></definitions>`;
    expect(formatOfWsdl(wsdl)).toEqual({
      apiVersion: '68.0',
      types: { Flow: [{ name: 'steps', type: 'Step', many: true }], Step: [{ name: 'name', type: 'string', required: true }, { name: 'kind', type: 'Kind', required: true }] },
      enums: { Kind: ['A'] },
    });
  });
});

describe('a spec', () => {
  test('becomes a file in the order of the format, with the short forms written out', () => {
    expect(xmlOf(metadataOf(flow('Sb_Small', variables, assign('Set', 'a & b'))))).toBe(`<?xml version="1.0" encoding="UTF-8"?>
<Flow xmlns="http://soap.sforce.com/2006/04/metadata">
    <apiVersion>62.0</apiVersion>
    <assignments>
        <name>Set</name>
        <label>Set</label>
        <locationX>0</locationX>
        <locationY>0</locationY>
        <assignmentItems>
            <assignToReference>vText</assignToReference>
            <operator>Assign</operator>
            <value>
                <stringValue>a &amp; b</stringValue>
            </value>
        </assignmentItems>
    </assignments>
    <label>Sb Small</label>
    <processType>AutoLaunchedFlow</processType>
    <start>
        <locationX>0</locationX>
        <locationY>0</locationY>
        <connector>
            <targetReference>Set</targetReference>
        </connector>
    </start>
    <status>Active</status>
    <variables>
        <name>vText</name>
        <dataType>String</dataType>
    </variables>
</Flow>
`);
  });

  test('makes a part for each question', () => {
    const spec = flow('Sb_Each', ...each(['a', 'b'], (name) => ({ variables: [{ name, dataType: 'String' }] })));
    expect(spec.metadata.variables?.map((v) => v.name)).toEqual(['a', 'b']);
  });

  test('takes a list from several parts, and anything else from one', () => {
    expect(flow('Sb_Two', { variables: [{ name: 'a', dataType: 'String' }] }, { variables: [{ name: 'b', dataType: 'String' }] }).metadata.variables).toHaveLength(2);
    expect(() => flow('Sb_Two', { description: 'a' }, { description: 'b' })).toThrow('two parts give description');
  });

  test.each(conformanceFlows)('$name comes back from its text unchanged and has no problem', ({ name, xml }) => {
    expect(inFormatOrder(metadataOf(specOf(specText(name, xml))))).toEqual({ ...inFormatOrder(xml), attrs: {} });
    expect(problemsOf(xml)).toEqual([]);
  });
});

describe('the problems an org refuses too', () => {
  test('a routed flow has none, and a name may be in another letter case', () => {
    expect(problems(variables, { ...assign('Set', ref('VTEXT')), start: { connector: 'Pick' }, decisions: [route('Pick', 'vText', { a: 'sEt' })] })).toEqual([]);
  });

  test.each<[string, FlowPart[], string]>([
    ['a target that is not there', [variables, { ...assign('Set'), start: { connector: 'Sett' } }], 'start.connector.targetReference: nothing in the flow is named Sett: did you mean Set'],
    ['a reference to nothing', [variables, assign('Set', ref('vGone.Name'))], 'nothing in the flow is named vGone'],
    ['a name twice in another case', [variables, assign('VTEXT')], 'the name vText is taken'],
    ['a name with two underscores', [variables, assign('Set__a')], 'single underscores'],
    ['a name that ends in one', [variables, assign('Set_')], 'none at the end'],
    ['a name of 81 characters', [variables, assign('S'.repeat(81))], '80 is the most'],
    ['a start that leads nowhere', [variables], 'nothing is connected'],
    ['a decision with no label for its default outcome', [variables, { start: { connector: 'Ask' }, decisions: [{ name: 'Ask', defaultConnectorLabel: undefined }] }], 'defaultConnectorLabel is missing'],
    ['two values', [variables, assign('Set', { stringValue: 'x', numberValue: 1 })], 'takes one value, not stringValue and numberValue'],
    ['a value no enum has', [{ ...assign('Set'), variables: [{ name: 'vText', dataType: 'Text' as 'String' }] }], "'Text' is no FlowDataType"],
    ['a field no type has', [{ ...assign('Set'), variables: [{ name: 'vText', dataType: 'String', isInputs: true } as { name: string; dataType: 'String' }] }], 'FlowVariable has no field isInputs: did you mean isInput'],
    ['a missing field', [variables, assign('Set'), { formulas: [{ name: 'f' } as { name: string; expression: string }] }], 'formulas[f]: expression is missing'],
  ])('%s', (_, parts, text) => {
    expect(problems(...parts)).toEqual([expect.stringContaining(text)]);
  });

  test('elements of one kind that stand apart in a file', () => {
    const { children, ...rest } = metadataOf(flow('Sb_Apart', variables, assign('Set')));
    const extra: XmlNode = { name: 'variables', attrs: {}, text: '', children: [{ name: 'name', attrs: {}, text: 'v2', children: [] }, { name: 'dataType', attrs: {}, text: 'String', children: [] }] };
    expect(problemsOf({ ...rest, children: [extra, ...children] })).toEqual(['the flow: the variables do not stand together: the org refuses "Element variables is duplicated"']);
  });
});

describe('about', () => {
  const xml = metadataOf(flow('Sb_Shows', variables, assign('Set')));
  const known = { usage: usageOf([xmlOf(xml)]), runs: new Set(['assignments']), flows: [{ name: 'Sb_Shows', xml, size: 1 }] };

  test('lists the elements, those real flows use first', () => {
    expect(aboutText(undefined, known)).toMatch(/assignments: in 1, Napex runs it\n.*variables: in 1, a resource/);
  });

  test.each([
    ['ASSIGNMENTS', /assignments: FlowAssignment, in 1 of 1 real flows; Napex runs it[\s\S]*operator: Assign \(1\); unused: None[\s\S]*shown by: Sb_Shows/],
    ['screens', /in 0 of 1 real flows; Napex has a Gap here/],
    ['FlowRule', /held by FlowDecision.rules/],
    ['FlowAssignmentOperator', /FlowAssignmentItem.operator: Assign \(1\)/],
    ['StartsWith', /FlowCondition.operator=StartsWith: in 0 of 1/],
    ['FlowVariable.dataType', /^FlowVariable.dataType: String \(1\)/],
  ])('%s', (word, text) => {
    expect(aboutText(word, known)).toMatch(text);
  });

  test('says nothing of a name the format lacks, and names the nearest', () => {
    expect(aboutText('recordLokups', known)).toBeUndefined();
    expect(nearText('recordLokups')).toContain('recordLookups');
  });
});

test('usage counts hold names of the format and no name or value of a flow', () => {
  const { flows, fields, values } = readUsage();
  expect(flows).toBeGreaterThan(0);
  for (const place of Object.keys(fields)) expect(fieldOf(...(place.split('.') as [string, string])), place).toBeDefined();
  for (const place of Object.keys(values)) {
    const [, type, name, value] = /^(\w+)\.(\w+)=(.*)$/.exec(place)!;
    expect(FORMAT.enums[fieldOf(type!, name!)!.type], place).toContain(value);
  }
});
