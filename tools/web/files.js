// esbuild injects this binding only for browser bundles. No global fetch override.
const node = document.getElementById('delivery');
const { files, small } = JSON.parse(node.textContent);
node.remove();
export const previews = small;
export function webPath(url) {
  if (typeof url !== 'string' || /^(data:|blob:|https?:)/.test(url)) return url;
  const name = url.replace(/^\.\//, '');
  if (!Object.hasOwn(files, name)) throw Error('Missing web resource ' + name);
  return './' + files[name];
}
export function fetch(url, options) {
  return globalThis.fetch(webPath(url), options);
}
