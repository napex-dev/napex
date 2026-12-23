// lightning/platformResourceLoader: a static resource's script or stylesheet, loaded once.

const loaded = new Map();

function load(url, create) {
  if (!loaded.has(url)) {
    loaded.set(
      url,
      new Promise((resolve, reject) => {
        const node = create();
        node.onload = () => resolve();
        node.onerror = () => {
          loaded.delete(url);
          node.remove();
          reject(new Error(`could not load ${url}`));
        };
        document.head.append(node);
      }),
    );
  }
  return loaded.get(url);
}

export const loadScript = (_component, url) => load(url, () => Object.assign(document.createElement('script'), { src: url }));
export const loadStyle = (_component, url) => load(url, () => Object.assign(document.createElement('link'), { rel: 'stylesheet', href: url }));
