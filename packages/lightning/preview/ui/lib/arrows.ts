// Arrow keys over the links of a page: down and up go along them, and up from the first goes back to where it began.
import type { RefObject } from 'react';

export function walkLinks(e: KeyboardEvent, list: RefObject<HTMLElement | null>, start: HTMLElement | null) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const links = [...(list.current?.querySelectorAll('a') ?? [])];
  const at = links.indexOf(document.activeElement as HTMLAnchorElement);
  if (at < 0 && !(document.activeElement === start && e.key === 'ArrowDown')) return;
  e.preventDefault();
  (links[at + (e.key === 'ArrowDown' ? 1 : -1)] ?? start)?.focus();
}
