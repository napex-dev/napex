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
});
