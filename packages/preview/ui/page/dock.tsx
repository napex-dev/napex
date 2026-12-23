// The dock: its tabs, its place at the right or the bottom, its size dragged or keyed at its edge, and hidden, all remembered in this browser.
import { cn } from 'cn';
import { PanelBottomIcon, PanelRightIcon, PanelRightOpenIcon, XIcon } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { keep, kept } from '@/lib/kept';

export interface DockTab {
  key: string;
  label: string;
  view: ReactNode;
}

/** At this width and below the dock is under the component. */
const NARROW = '(max-width: 760px)';
const sizeKey = (bottom: boolean) => `size-${bottom ? '--aside-height' : '--aside-width'}`;
const STEPS: Record<string, number> = { ArrowLeft: 24, ArrowUp: 24, ArrowRight: -24, ArrowDown: -24 };

function useNarrow() {
  const [narrow, setNarrow] = useState(() => matchMedia(NARROW).matches);
  useEffect(() => {
    const media = matchMedia(NARROW);
    const follow = () => setNarrow(media.matches);
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, []);
  return narrow;
}

interface Props {
  tabs: DockTab[];
  tab: string;
  setTab(key: string): void;
  hidden: boolean;
  setHidden(hidden: boolean): void;
  children: ReactNode;
}

/** `children` is what the dock is beside. */
export function Dock({ tabs, tab, setTab, hidden, setHidden, children }: Props) {
  const narrow = useNarrow();
  const [place, setPlace] = useState(() => kept('dock') ?? 'right');
  const bottom = narrow || place === 'bottom';
  const [sizes, setSizes] = useState(() => ({ right: Number(kept(sizeKey(false))) || 480, bottom: Number(kept(sizeKey(true))) || 360 }));
  const [resizing, setResizing] = useState(false);
  const size = bottom ? sizes.bottom : sizes.right;
  const dock = useRef<HTMLElement>(null);

  function resize(to: number) {
    const room = bottom ? innerHeight : innerWidth;
    const next = Math.round(Math.max(Math.min(to, room - 200), bottom ? 200 : 360));
    setSizes({ ...sizes, [bottom ? 'bottom' : 'right']: next });
    keep(sizeKey(bottom), String(next));
  }
  const handle = {
    onPointerDown(e: PointerEvent) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setResizing(true);
    },
    onPointerMove(e: PointerEvent) {
      if (resizing) resize(bottom ? innerHeight - e.clientY : innerWidth - e.clientX);
    },
    onLostPointerCapture: () => setResizing(false),
    onKeyDown(e: KeyboardEvent) {
      const step = STEPS[e.key];
      if (!step) return;
      e.preventDefault();
      const box = dock.current!.getBoundingClientRect();
      resize((bottom ? box.height : box.width) + step);
    },
  };
  const other = bottom ? 'right' : 'bottom';

  return (
    <div className={cn('flex min-h-0 flex-1', bottom && 'flex-col', resizing && '[&_iframe]:pointer-events-none')}>
      {children}
      {!hidden && (
        <div
          role="separator"
          aria-label="Resize the panel"
          aria-orientation={bottom ? 'horizontal' : 'vertical'}
          aria-valuenow={size}
          tabIndex={0}
          className={cn('z-10 shrink-0 outline-none hover:bg-ring focus-visible:bg-ring', bottom ? '-my-0.5 h-1 cursor-row-resize' : '-mx-0.5 w-1 cursor-col-resize', resizing && 'bg-ring')}
          {...handle}
        />
      )}
      <aside ref={dock} aria-label="Debug panel" className={cn('@container/dock flex max-w-full shrink-0 flex-col bg-background', bottom ? 'max-h-[80vh] border-t' : 'border-l')} style={hidden ? undefined : { [bottom ? 'height' : 'width']: size }}>
        <Tabs value={tab} onValueChange={(key) => setTab(String(key))} className="min-h-0 flex-1 gap-0">
          <div className="flex h-12 shrink-0 items-center gap-1 px-3">
            {!hidden && (
              <>
                <TabsList variant="line" className="-ml-1.5">
                  {tabs.map(({ key, label }) => (
                    <TabsTrigger key={key} value={key} className="px-2">
                      {label}
                    </TabsTrigger>
                  ))}
                </TabsList>
                <span className="flex-1" />
                {!narrow && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Dock at the ${other}`}
                    title={`Dock at the ${other}`}
                    className="text-muted-foreground"
                    onClick={() => {
                      setPlace(other);
                      keep('dock', other);
                    }}
                  >
                    {bottom ? <PanelRightIcon /> : <PanelBottomIcon />}
                  </Button>
                )}
              </>
            )}
            <Button variant="ghost" size="icon-sm" aria-label={hidden ? 'Show the panel' : 'Hide the panel'} title={hidden ? 'Show the panel' : 'Hide the panel'} className={cn('text-muted-foreground', hidden && '-mx-1.5')} onClick={() => setHidden(!hidden)}>
              {hidden ? <PanelRightOpenIcon /> : <XIcon />}
            </Button>
          </div>
          {!hidden &&
            tabs.map(({ key, view }) => (
              <TabsContent key={key} value={key} keepMounted className="min-h-0 overflow-auto data-hidden:hidden">
                {view}
              </TabsContent>
            ))}
        </Tabs>
      </aside>
    </div>
  );
}
