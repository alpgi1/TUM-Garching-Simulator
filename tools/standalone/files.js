// The standalone build injects this local binding for fetch. Leave the browser's window.fetch intact.
const node = document.getElementById('campus-files');
const files = JSON.parse(node.textContent);
node.remove();

function source(url) {
  const name = url.replace(/^\.\//, '');
  if (!Object.hasOwn(files, name)) throw new Error(`Missing campus file: ${name}`);
  const mime =
    {
      jpg: 'image/jpeg',
      webp: 'image/webp',
      png: 'image/png',
      json: 'application/json',
      md: 'text/markdown',
      mp3: 'audio/mpeg',
    }[name.split('.').pop()] ?? 'application/octet-stream';
  return { data: files[name], mime };
}

// Use data URLs only for images loaded via THREE.TextureLoader.
export function imageUrl(url) {
  if (/^(data|blob):/.test(url)) return url;
  const { data, mime } = source(url);
  return `data:${mime};base64,${data}`;
}

export async function fetch(url) {
  const { data, mime } = source(url);
  const bytes =
    typeof Uint8Array.fromBase64 === 'function' ? Uint8Array.fromBase64(data) : Uint8Array.from(atob(data), c => c.charCodeAt(0));
  return new Response(bytes, { headers: { 'Content-Type': mime } });
}
