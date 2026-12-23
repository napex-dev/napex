// The preview state menu of the top bar: picks a state, saves what is mocked and set as one, and reverts to it.
import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import type { Scenario } from '@/lib/types';

/** What is wrong with the preview state as asked, worst first. */
export const stateProblems = (shown: Scenario): string[] =>
  [shown.problem && (shown.problem.line ? `line ${shown.problem.line}: ${shown.problem.message}` : shown.problem.message), shown.refused].filter((p) => p !== undefined && p !== '') as string[];

interface Props {
  shown: Scenario;
  select(state: string): void;
  save(state: string): void;
  revert(): void;
}

export function StateMenu({ shown, select, save, revert }: Props) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const problems = stateProblems(shown);
  const unsaved = shown.unsaved || (!shown.state && Object.keys(shown.mocks).length > 0);
  const none = shown.states.length ? 'No state' : 'No states yet';
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="text-muted-foreground" />}>
          <span className="max-w-48 truncate">{shown.state ?? none}</span>
          {(problems.length > 0 || unsaved) && (
            <span title={problems.join('\n') || 'Unsaved'} className={cn('size-1.5 rounded-full', problems.length ? 'bg-destructive' : 'bg-mark')}>
              <span className="sr-only">{problems.length ? 'problem' : 'unsaved'}</span>
            </span>
          )}
          <ChevronDownIcon data-icon="inline-end" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-60">
          {problems.map((problem) => (
            <p key={problem} className="px-1.5 py-1 text-xs wrap-anywhere text-destructive">
              {problem}
            </p>
          ))}
          <DropdownMenuGroup>
            <DropdownMenuRadioGroup value={shown.state ?? ''} onValueChange={select}>
              <DropdownMenuRadioItem value="" closeOnClick>
                {none}
              </DropdownMenuRadioItem>
              {shown.states.map((state) => (
                <DropdownMenuRadioItem key={state} value={state} closeOnClick>
                  {state}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem disabled={!(shown.state && shown.unsaved)} onClick={() => save(shown.state!)}>
              Save
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setName('');
                setNaming(true);
              }}
            >
              Save as…
            </DropdownMenuItem>
            <DropdownMenuItem disabled={!shown.unsaved} onClick={revert}>
              Revert
            </DropdownMenuItem>
          </DropdownMenuGroup>
          {shown.states.length > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem render={<a href="?view=all" />}>All states side by side</DropdownMenuItem>
              </DropdownMenuGroup>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={naming} onOpenChange={setNaming}>
        <DialogContent className="sm:max-w-sm">
          <form
            className="contents"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              setNaming(false);
              save(name.trim());
            }}
          >
            <DialogHeader>
              <DialogTitle>Save as a state</DialogTitle>
              <DialogDescription>Keeps the mocks, properties, record and user under a name, in the project's napex-preview folder.</DialogDescription>
            </DialogHeader>
            <Input autoFocus placeholder="empty" aria-label="Name of the new state" value={name} onChange={(e) => setName(e.target.value)} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNaming(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim()}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
