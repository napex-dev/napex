import { describe, expect, it } from 'vitest';
import { memoryTree } from '@napex/schema';
import { parseLabels, readLabels } from '@napex/project';

describe('parseLabels', () => {
  it('reads names case-insensitively and decodes XML entities and CDATA', () => {
    const xml = `<CustomLabels>
      <labels><fullName>A_B</fullName><value>Tom &amp; Jerry &lt;3 &quot;q&quot; &#233;</value></labels>
      <labels><fullName>Raw</fullName><value><![CDATA[a & <b>]]></value></labels>
      <labels><fullName>Empty</fullName></labels>
    </CustomLabels>`;
    const labels = parseLabels(xml);
    expect(labels.get('a_b')).toBe('Tom & Jerry <3 "q" é');
    expect(labels.get('raw')).toBe('a & <b>');
    expect(labels.get('empty')).toBe('');
  });
});

describe('readLabels', () => {
  it('starts from the platform labels, keyed site.<name>', () => {
    const labels = readLabels([{ tree: memoryTree({}) }]);
    expect(labels.get('site.login')).toBe('Login');
    expect(labels.get('site.email_us')).toBe('email us');
  });

  const split = (name: string, value: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<CustomLabel>\n    <fullName>${name}</fullName>\n    <language>en_US</language>\n    <protected>false</protected>\n    <shortDescription>${name}</shortDescription>\n    <value>${value}</value>\n</CustomLabel>\n`;
  const whole = (name: string, value: string) => `<labels><fullName>${name}</fullName><value>${value}</value></labels>`;

  it('reads labels that stand in a file each, in both folders the Salesforce CLI writes them to', () => {
    const labels = readLabels([{ tree: memoryTree({
      'labels/Mine.label-meta.xml': split('Mine', 'Tom &amp; Jerry'),
      'labels/CustomLabels/CustomLabels.labels-meta.xml': '<CustomLabels xmlns="http://soap.sforce.com/2006/04/metadata"></CustomLabels>',
      'labels/CustomLabels/Other.label-meta.xml': split('Other', 'other'),
    }) }]);
    expect(labels.get('mine')).toBe('Tom & Jerry');
    expect(labels.get('other')).toBe('other');
  });

  it('reads them beside a CustomLabels file, and takes the split one of a name in both, as the Salesforce CLI sends it', () => {
    const labels = readLabels([{ tree: memoryTree({
      'labels/CustomLabels.labels-meta.xml': `<CustomLabels>${whole('Alpha', 'file')}${whole('OnlyFile', 'file')}${whole('Zulu', 'file')}</CustomLabels>`,
      'labels/Alpha.label-meta.xml': split('Alpha', 'split'),
      'labels/Zulu.label-meta.xml': split('Zulu', 'split'),
    }) }]);
    expect(['alpha', 'onlyfile', 'zulu'].map((name) => labels.get(name))).toEqual(['split', 'file', 'split']);
  });
});
