import { describe, expect, it } from 'vitest';
// @ts-expect-error a browser module, without types
import { platformToast } from '../src/client/toastmodes.js';
import { moduleServer } from '../src/modules.ts';

describe('the published toast modules', () => {
  it('are served to the frame by name, as the module the base components import', () => {
    const modules = moduleServer({ components: () => new Map(), facts: () => ({}) as never, cacheDir: '', broken: () => {} });
    for (const name of ['toast', 'toastContainer']) {
      expect(modules.serve(new URL(`http://x/m/b/${name}`))?.code).toContain(`export { default } from "/m/l/${name}/${name}.js?b=`);
    }
  });
});

describe('a ShowToastEvent in the preview', () => {
  it('is dismissible unless it says otherwise: 3 seconds, with a button', () => {
    expect(platformToast({ title: 'Saved', variant: 'success' })).toEqual({ attributes: { title: 'Saved', message: '', messageData: {}, type: 'success' }, ms: 3000, closable: true });
    expect(platformToast({ title: 'x', mode: 'nonsense' })).toMatchObject({ ms: 3000, closable: true });
  });

  it('has no button as pester, and stays as sticky, an error too', () => {
    expect(platformToast({ title: 'x', mode: 'pester' })).toMatchObject({ ms: 3000, closable: false });
    expect(platformToast({ title: 'x', mode: 'sticky' })).toMatchObject({ ms: 0, closable: true });
    expect(platformToast({ title: 'x', variant: 'error' })).toMatchObject({ ms: 3000, closable: true });
  });

  it('fills text from messageData and leaves links to the toast', () => {
    const link = { url: 'https://example.com', label: 'Open' };
    expect(platformToast({ title: 'x', message: '{0} made, {1} {2}', messageData: ['Acme', link] }).attributes).toMatchObject({ message: 'Acme made, {1} {2}', messageData: { 1: link } });
    expect(platformToast({ title: 'x', message: 'See {record}', messageData: { record: link } }).attributes.messageData).toEqual({ record: link });
  });
});
