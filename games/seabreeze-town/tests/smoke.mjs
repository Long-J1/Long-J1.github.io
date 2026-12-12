import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const required = ['index.html','styles.css','src/app.js','src/state.js','src/drive.js','README.md','AGENT_TASK.md','THIRD_PARTY_NOTICES.md','RUN_LOCAL.bat','tests/drive-features.test.mjs'];
for (const file of required) {
  if (!existsSync(path.join(root,file))) throw new Error(`Missing ${file}`);
}
const html=readFileSync(path.join(root,'index.html'),'utf8');
const app=readFileSync(path.join(root,'src/app.js'),'utf8');
const drive=readFileSync(path.join(root,'src/drive.js'),'utf8');
for (const id of ['view-shop','view-town','view-drive','stock-list','orders-list','drive-canvas-wrap']) if(!html.includes(`id="${id}"`)) throw new Error(`HTML missing ${id}`);
for (const symbol of ['acceptOrder','openShop','finishOrder','saveGame']) if(!app.includes(symbol)) throw new Error(`App missing ${symbol}`);
for (const symbol of ['startDrive','CatmullRomCurve3','WebGLRenderer','makeWater','makeSky','makeRain','data-drive']) if(!drive.includes(symbol)) throw new Error(`Drive module missing ${symbol}`);
console.log(`OK: ${required.length} files present; shop, free-drive, procedural road, weather, and camera hooks found.`);
