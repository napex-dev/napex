// The entry of the preview's interface: picks the page by the URL and reads what it needs first.
import { ThemeProvider } from 'next-themes';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from '@/components/ui/sonner';
import { get, readScenario } from '@/lib/server';
import { ComponentPage } from '@/page/component-page';
import { firstOf } from '@/page/preview-state';
import { StatesPage } from '@/page/states-page';
import { StartPage, type Listed } from '@/start/start-page';
import '@/ui.css';

async function pageOf(url: URL): Promise<ReactNode> {
  const [, first, written = ''] = url.pathname.split('/');
  if (first !== 'c') return <StartPage {...await get<{ project: string; components: Listed[] }>('/api/components')} />;
  const name = decodeURIComponent(written);
  if (url.searchParams.get('view') === 'all') return <StatesPage name={name} states={(await readScenario(name, '')).states} />;
  return <ComponentPage {...await firstOf(name)} />;
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider attribute="class" storageKey="napex-panel-theme" disableTransitionOnChange>
    {await pageOf(new URL(location.href))}
    <Toaster position="bottom-center" closeButton duration={6000} />
  </ThemeProvider>,
);
