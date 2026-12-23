// A block of code or JSON with a button that copies the whole of it.
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

const SHOWN_CHARACTERS = 20_000;

export function Code({ value }: { value: unknown }) {
  const [copied, setCopied] = useState(false);
  const text = typeof value === 'string' ? value : (JSON.stringify(value, null, 2) ?? String(value));
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
      () => toast.error('The browser did not let the page copy'),
    );
  return (
    <div className="group/code relative rounded-lg border bg-stage">
      <pre tabIndex={0} className="overflow-auto p-3 pr-10 font-mono text-xs leading-5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {text.length > SHOWN_CHARACTERS ? `${text.slice(0, SHOWN_CHARACTERS)}\n…` : text}
      </pre>
      <Button variant="ghost" size="icon-xs" aria-label="Copy" title="Copy" className="absolute top-2 right-2 text-muted-foreground" onClick={copy}>
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </div>
  );
}
