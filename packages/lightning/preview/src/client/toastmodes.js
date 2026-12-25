// What a ShowToastEvent asks for, in the terms of the published toast container: its attributes, and how long the toast stays.

const MODES = {
  dismissible: { ms: 3000, closable: true },
  pester: { ms: 3000, closable: false },
  sticky: { ms: 0, closable: true },
};

export function platformToast({ title, label, message = '', variant, mode, messageData }) {
  const links = {};
  const text = String(message).replace(/\{(\w+)\}/g, (all, key) => {
    const part = messageData?.[key];
    if (part === undefined || part === null) return all;
    if (typeof part !== 'object') return String(part);
    links[key] = part;
    return all;
  });
  return {
    attributes: { title: String(title ?? label ?? ''), message: text, messageData: links, type: variant },
    ...(MODES[mode] ?? MODES.dismissible),
  };
}
