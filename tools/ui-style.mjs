// Dev serves local CSS directly. Resolve its sibling imports into the one stylesheet
// embedded by standalone or content-addressed by the streaming build.
import { readFileSync } from 'node:fs';

export function uiStyle() {
  const read = name => readFileSync(new URL('../src/ui/' + name, import.meta.url), 'utf8');
  return read('ui.css').replace(/^@import '\.\/([\w-]+\.css)';$/gm, (_, name) => read(name));
}
