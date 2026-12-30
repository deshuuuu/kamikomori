// src/를 dist/ 하나로 묶는다. npm run dev 는 http://localhost:8000 에서 바로 보여 준다.
import * as esbuild from 'esbuild'; import fs from 'node:fs';
const O = 'dist/'; fs.rmSync(O, { recursive: true, force: true }); fs.mkdirSync(O);
const opt = { entryPoints: ['src/game.js'], bundle: true, format: 'esm', target: 'es2022', minify: true, outfile: O + 'game.js', legalComments: 'none' };
for (const f of ['index.html', 'icon.svg']) fs.copyFileSync('src/' + f, O + f);
const lic = (n) => `${n}\n${'='.repeat(n.length)}\n${fs.readFileSync(`node_modules/${n}/LICENSE`, 'utf8')}\n\n`;
fs.writeFileSync(O + 'LICENSES.txt', lic('three') + lic('peerjs') + 'Shippori Mincho B1 (subset)\n===========================\n' + fs.readFileSync('src/FONT-LICENSE.txt', 'utf8'));
if (process.argv.includes('--serve')) { const c = await esbuild.context(opt); await c.serve({ servedir: 'dist', port: 8000 }); console.log('http://localhost:8000'); }
else { await esbuild.build(opt); for (const f of fs.readdirSync(O)) console.log(f, fs.statSync(O + f).size); }
