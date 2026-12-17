import { pathToFileURL } from 'node:url';
import { serve } from './http.mjs';
export { serve };

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT ?? 5394);
  serve().listen(port, '127.0.0.1', () => console.log('Web build on http://127.0.0.1:' + port + '/'));
}
