import { describe, expect, it } from 'vitest';
import { checkCase } from '@napex/conformance';

describe('checkCase', () => {
  it('reports a crash inside the run as that case failing, so the other cases still run', () => {
    const o = checkCase({ kind: 'script', id: 'x/001-missing.apex', path: '/nonexistent/x/001-missing.apex', expectedPath: '/nonexistent/x/001-missing.expected.json', variant: 'default', switched: [] });
    expect(o.status).toBe('fail');
    expect(o.status === 'fail' && o.diff[0]).toMatch(/^crashed: .*ENOENT/);
  });
});
