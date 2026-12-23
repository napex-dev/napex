// The More menu of the top bar: restart, the frame alone, how the component is hosted, the theme, and Reset data, which asks first.
import { EllipsisIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useState } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { framePath } from '@/lib/server';
import type { Info, Scenario } from '@/lib/types';
import { WIDTHS } from '@/page/widths';

interface OneOf {
  label: string;
  value: string;
  options: { label: string; value: string; disabled?: boolean }[];
  pick(value: string): void;
  className?: string;
}

function Submenu({ label, value, options, pick, className }: OneOf) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className={className}>{label}</DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-auto min-w-40">
        <DropdownMenuRadioGroup value={value} onValueChange={pick}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value} disabled={o.disabled} closeOnClick>
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

interface Props {
  name: string;
  info: Info;
  shown: Scenario;
  search: string;
  callouts: string[];
  setWidth(width: string): void;
  /** Sets a parameter of the URL that starts the component again. */
  prefer(key: string, value: string | null): void;
  restart(): void;
  reset(): void;
}

export function MoreMenu({ name, info, shown, search, callouts, setWidth, prefer, restart, reset }: Props) {
  const { theme = 'system', setTheme } = useTheme();
  const [asking, setAsking] = useState(false);
  const query = new URLSearchParams(search);
  const width = query.get('width') ?? '';
  // A component that only a record action shows is a modal unless the URL says otherwise.
  const host = query.get('host') ?? (info.targets.length === 1 && info.targets[0] === 'lightning__RecordAction' ? 'modal' : 'page');
  // A width only the URL names is listed too.
  const sizes = WIDTHS.map(({ label, width: value }) => ({ label, value }));
  if (!sizes.some((s) => s.value === width)) sizes.push({ label: `${Number(width)} px`, value: width });
  const mocks = [...new Set([...callouts, shown.calloutMock])].filter((c): c is string => !!c);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="More" className="text-muted-foreground" />}>
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={restart}>Restart component</DropdownMenuItem>
            <DropdownMenuItem render={<a href={framePath(name, search)} target="_blank" rel="noreferrer" />}>Open frame only</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <Submenu label="Width" className="sm:hidden" value={width} options={sizes} pick={setWidth} />
            <Submenu
              label="Host"
              value={host}
              options={[
                { label: 'Page', value: 'page' },
                { label: 'Quick action modal', value: 'modal' },
              ]}
              pick={(v) => prefer('host', v)}
            />
            <Submenu
              label="Design"
              value={query.get('slds') === '2' ? '2' : ''}
              options={[
                { label: 'SLDS 1', value: '' },
                { label: info.slds2 ? 'SLDS 2' : 'SLDS 2 (npm install @salesforce-ux/design-system-2)', value: '2', disabled: !info.slds2 },
              ]}
              pick={(v) => prefer('slds', v)}
            />
            {mocks.length > 0 && <Submenu label="Callouts" value={shown.calloutMock ?? ''} options={[{ label: 'none answers', value: '' }, ...mocks.map((c) => ({ label: c, value: c }))]} pick={(v) => prefer('callout', v || null)} />}
            <Submenu
              label="Theme"
              value={theme}
              options={[
                { label: 'Light', value: 'light' },
                { label: 'Dark', value: 'dark' },
                { label: 'System', value: 'system' },
              ]}
              pick={setTheme}
            />
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => setAsking(true)}>Reset data…</DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset data?</AlertDialogTitle>
            <AlertDialogDescription>Records go back to the seed data. What calls have changed is lost.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setAsking(false);
                reset();
              }}
            >
              Reset data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
