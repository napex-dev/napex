// What the browser remembers of the panel; one that keeps nothing for this page still has a panel.

export function kept(key: string): string | null {
  try {
    return localStorage.getItem(`napex-panel-${key}`);
  } catch {
    return null;
  }
}

export function keep(key: string, value: string): void {
  try {
    localStorage.setItem(`napex-panel-${key}`, value);
  } catch {
    // Forgotten on the next load.
  }
}
