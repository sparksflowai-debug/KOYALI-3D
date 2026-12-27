import { build } from 'esbuild';
import { readFile, writeFile, readdir } from 'node:fs/promises';
const files = await readdir('dist/assets');
const entry = 'dist/assets/' + files.find((f) => f.startsWith('index-') && f.endsWith('.js'));
const code = (await build({ entryPoints: [entry], write: false, bundle: true, minify: true, format: 'esm' }))
  .outputFiles[0].text;
const css = await readFile('dist/assets/' + files.find((f) => f.endsWith('.css')), 'utf8');
const svg = (await readFile('dist/data/koyali_verification.svg')).toString('base64');
const html = (await readFile('index.html', 'utf8'))
  .replace(/ *<link .*?>/g, '')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    ' src="/src/main.tsx">',
    () => '>' + code.replaceAll('/data/koyali_verification.svg', 'data:image/svg+xml;base64,' + svg),
  );
await writeFile(
  'Koyali-Enhanced.html',
  html + '\n<!--\n' + (await readFile('FONT-LICENSE.txt', 'utf8')) + '\n-->',
);
