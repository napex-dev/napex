// A component's page: the frame it runs in, the top bar and the dock with its four tabs.
import { useState } from 'react';
import { CallsTab } from '@/calls/calls-tab';
import { keep, kept } from '@/lib/kept';
import { framePath } from '@/lib/server';
import type { Call, Choices, Info, Scenario } from '@/lib/types';
import { methodsOf, MocksTab } from '@/mocks/mocks-tab';
import { Dock } from '@/page/dock';
import { stopRun, useLog } from '@/page/log';
import { MoreMenu } from '@/page/more-menu';
import { usePreviewState } from '@/page/preview-state';
import { StateMenu } from '@/page/state-menu';
import { TopBar } from '@/page/top-bar';
import { ComponentTab } from '@/record/component-tab';
import { UserTab } from '@/user/user-tab';

const TABS = ['calls', 'mocks', 'component', 'user'];

export function ComponentPage({ name, info: firstInfo, shown: firstShown, choices }: { name: string; info: Info; shown: Scenario; choices: Choices }) {
  const preview = usePreviewState(name, firstInfo, firstShown);
  const { frame, info, shown, search, set, another } = preview;
  const log = useLog(name, preview);
  const [firstSrc] = useState(() => framePath(name, location.search));
  const [tab, setTab] = useState(() => TABS.find((t) => t === kept('tab')) ?? 'calls');
  const [hidden, setHidden] = useState(() => kept('hidden') === '1');
  const [open, setOpen] = useState(new Set<string>());
  const [focus, setFocus] = useState<{ name: string }>();
  const width = new URLSearchParams(search).get('width') ?? '';

  const hide = (next: boolean) => {
    setHidden(next);
    keep('hidden', next ? '1' : '');
  };
  const show = (key: string) => {
    setTab(key);
    keep('tab', key);
    hide(false);
  };
  const unfold = (method: string, on: boolean) =>
    setOpen((all) => {
      const next = new Set(all);
      if (on) next.add(method);
      else next.delete(method);
      return next;
    });

  /** Opens a method's editor filled with what a call of it answered, as its mock. */
  async function mockThis({ outcome, method = '' }: Call) {
    const called = methodsOf(shown).find((n) => n.toLowerCase() === method.toLowerCase()) ?? method;
    show('mocks');
    unfold(called, true);
    await preview.mock(called, outcome.kind === 'error' ? { error: outcome.error?.body ?? 'Mocked error' } : { result: outcome.kind === 'result' ? (outcome.value ?? null) : null });
    setFocus({ name: called });
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <TopBar
        name={name}
        shown={shown}
        width={width}
        setWidth={preview.setWidth}
        live={log.live}
        showMocks={() => show('mocks')}
        showUser={() => show('user')}
        states={<StateMenu shown={shown} select={(state) => another({ state })} save={preview.save} revert={() => another({})} />}
        more={<MoreMenu name={name} info={info} shown={shown} search={search} callouts={choices.calloutMocks ?? []} setWidth={preview.setWidth} prefer={(key, value) => set({ [key]: value }, true)} restart={preview.load} reset={preview.reset} />}
      />
      <Dock
        tab={tab}
        setTab={show}
        hidden={hidden}
        setHidden={hide}
        tabs={[
          { key: 'calls', label: 'Calls', view: <CallsTab entries={log.entries} running={log.running} clear={log.clear} stop={stopRun} mockThis={mockThis} /> },
          { key: 'mocks', label: 'Mocks', view: <MocksTab shown={shown} open={open} setOpen={unfold} focus={focus} answered={log.answered} change={preview.mock} /> },
          { key: 'component', label: 'Component', view: <ComponentTab info={info} shown={shown} search={search} set={set} records={log.records} /> },
          { key: 'user', label: 'User', view: <UserTab shown={shown} choices={choices} set={(changes) => set(changes, true)} /> },
        ]}
      >
        <main className="flex min-h-0 min-w-0 flex-1 overflow-auto bg-stage p-3">
          {/* Inside the panel the frame leaves it to the panel to say what is mocked. */}
          <iframe ref={frame} title={`${name} preview`} data-panel="true" src={firstSrc} className="mx-auto h-full shrink-0 rounded-lg bg-white ring-1 ring-border" style={{ width: width ? `${Number(width)}px` : '100%' }} />
        </main>
      </Dock>
    </div>
  );
}
