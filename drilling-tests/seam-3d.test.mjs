import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { floor,roof,target,targetTop,targetBottom,EXTENT } from '../drilling/seam-3d/model.mjs';
import {patchSeam3dGameHtml} from './install-seam-3d.mjs';
test('target remains two vertical metres below the local roof everywhere, within the seam', () => {
 for (let x=-EXTENT.x/2; x<=EXTENT.x/2;x+=.5) for (let z=-EXTENT.z/2;z<=EXTENT.z/2;z+=.5) {
  assert.ok(Math.abs(roof(x,z)-target(x,z)-2)<1e-12);
  assert.ok(Math.abs(targetTop(x,z)-targetBottom(x,z)-.5)<1e-12);
  assert.ok(roof(x,z)>targetTop(x,z)&&targetBottom(x,z)>floor(x,z));
 }
});
test('game launcher is additive and idempotent',async()=>{
 const src=await readFile(new URL('../drilling/index.html',import.meta.url),'utf8');
 const out=patchSeam3dGameHtml(src);
 assert.equal(patchSeam3dGameHtml(out),out);
 assert.match(out,/id="seam3dEntry" href=".\/seam-3d\/" target="_blank"/);
 assert.match(out,/seam-3d\/launch.js/);
 assert.equal(out.replace(/\n<a id="seam3dEntry".*?<\/a>/,'').replace(/<script src=".\/seam-3d\/launch.js\?v=1" defer><\/script>\n/,''),src);
});
test('unknown production entry stops rather than overwriting launcher',()=>assert.throws(()=>patchSeam3dGameHtml('<body>unsupported</body>'),/Tools menu/));
