// The HTML of the pages: the one the preview's interface draws itself in, and the frame a component runs in.

const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
const text = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Before the first paint, so that a dark page does not start white; next-themes takes over from it. */
const THEME = `try { const t = localStorage.getItem('napex-panel-theme'); if (t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.classList.add('dark'); } catch {}`;

/** The page the interface of packages/preview/ui draws itself in, which reads from the URL what to show. */
export const interfacePage = (title: string) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${text(title)}</title>
  <script>${THEME}</script>
  <link rel="stylesheet" href="/ui/ui.css">
  <link rel="icon" href="/icon.svg">
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/ui/ui.js"></script>
</body>
</html>`;

export function framePage(boot: { slds: 1 | 2; [key: string]: unknown }, slds2: boolean): string {
  const styles =
    boot.slds === 2 && slds2
      ? '<link rel="stylesheet" href="/slds2/dist/css/bundled/slds2.cosmos.css">'
      : '<link rel="stylesheet" href="/slds/styles/salesforce-lightning-design-system.min.css">\n  <link rel="stylesheet" href="/client/slds1.css">';
  return `<!doctype html>
<html lang="en" class="${boot.slds === 2 && slds2 ? 'slds-theme_cosmos' : ''}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" href="data:,">
  ${styles}
  <link rel="stylesheet" href="/client/frame.css">
  <script>window.process = { env: { NODE_ENV: 'development' } }; window.__boot = ${json(boot)};</script>
</head>
<body>
  <div id="stage"></div>
  <script type="module" src="/client/frame.js"></script>
</body>
</html>`;
}
