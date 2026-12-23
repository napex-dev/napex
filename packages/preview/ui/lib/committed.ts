// A text field whose value is applied when it is left or Enter is pressed, as a browser's `change` does, and that follows its value when that changes elsewhere.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

/** `apply` says false when the text cannot be applied; it is then tried again at the next leave. */
export function useCommitted(value: string, apply: (text: string) => boolean | void) {
  const [text, setText] = useState(value);
  const last = useRef(value);
  useEffect(() => {
    last.current = value;
    setText(value);
  }, [value]);
  const commit = () => {
    if (text !== last.current && apply(text) !== false) last.current = text;
  };
  return {
    value: text,
    onChange: (e: { target: { value: string } }) => setText(e.target.value),
    onBlur: commit,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' && ((e.target as HTMLElement).tagName !== 'TEXTAREA' || e.metaKey || e.ctrlKey)) commit();
    },
  };
}
