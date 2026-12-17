// After npm run build:web, assemble a portable runtime using only assets
// referenced by the current web build. Older hashed resources can stay in dist.
import { readFileSync, existsSync } from 'node:fs';
import { writeFile, mkdir, cp } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'esbuild';
const dest = resolve(process.argv[2] || 'dist/release');
const web = resolve('dist/web');
const index = readFileSync(web + '/index.html','utf8');
const {files} = JSON.parse(index.match(/id="delivery">([\s\S]+?)<\/script>/)[1]);
const names = new Set(['index.html','_headers',...Object.values(files),...index.match(/res\/[a-f0-9]{20}\.[a-z0-9]+/g)]);
await mkdir(dest + '/dist/web/res',{recursive:true});
for (const name of names) {
  if (!/^(index\.html|_headers|res\/[a-f0-9]{20}\.[a-z0-9]+)$/.test(name)) throw Error('Unexpected asset ' + name);
  for (const suffix of ['', '.br', '.gzip']) {
    const source=web+'/'+name+suffix;
    if (!suffix || existsSync(source)) await cp(source,dest+'/dist/web/'+name+suffix);
  }
}
await build({
  entryPoints:['tools/live/server.mjs'], bundle:true, platform:'node', format:'esm',
  external:['ws'], outfile:dest+'/server.mjs',
});
for (const name of ['node_modules/ws','LICENSE','CREDITS.md','docs/ONLINE.md','docs/RENDER.md','docs/BETA.md','docs/BETA.html','docs/ERSTI.md','docs/MENSA-MEETUP.md','docs/PGDP-CONNECTED.md','docs/PASSPORT.md'])
  await cp(name,dest+'/'+name,{recursive:true});
await writeFile(dest+'/package.json', JSON.stringify({private:true,type:'module',scripts:{start:'node server.mjs'},
  dependencies:JSON.parse(readFileSync('package.json','utf8')).dependencies},null,2));
await writeFile(dest+'/Dockerfile', 'FROM node:24-alpine\nWORKDIR /app\nCOPY . .\nENV HOST=0.0.0.0 PORT=5395\nEXPOSE 5395\nUSER node\nCMD ["node","server.mjs"]\n');
console.log(dest, names.size, 'files + Brotli variants and live server');
