import assert from 'node:assert/strict';
import test from 'node:test';
import { floor,roof,target,targetTop,targetBottom,EXTENT } from '../drilling/seam-3d/model.mjs';
import {patchSeam3dGameHtml,patchSeam3dStartJs} from './install-seam-3d.mjs';
test('target remains two vertical metres below the local roof everywhere, within the seam', () => {
 for (let x=-EXTENT.x/2; x<=EXTENT.x/2;x+=.5) for (let z=-EXTENT.z/2;z<=EXTENT.z/2;z+=.5) {
  assert.ok(Math.abs(roof(x,z)-target(x,z)-2)<1e-12);
  assert.ok(Math.abs(targetTop(x,z)-targetBottom(x,z)-.5)<1e-12);
  assert.ok(roof(x,z)>targetTop(x,z)&&targetBottom(x,z)>floor(x,z));
 }
});
test('removes old launchers and updates only the start module URL',()=>{
 const src='<div id="hudTools">\n<a id="seam3dEntry" href="./seam-3d/">Seam 3D</a><button>Keep</button></div><script type="module" src="./start.js?v=old"></script><script src="./seam-3d/launch.js?v=1" defer></script>';
 const out=patchSeam3dGameHtml(src);
 assert.equal(out,'<div id="hudTools"><button>Keep</button></div><script type="module" src="./start.js?v=seam-drill-v1"></script>');
 assert.equal(patchSeam3dGameHtml(out),out);
});
test('adds a native Drill tile and launches in a new tab only',()=>{
 const input="const LEAF=()=>({drill:[hasSave()&&['continue'],['sim']]});\n if(go=='sim'){ST.menu='sim';return render()}";
 const out=patchSeam3dStartJs(input);
 assert.match(out,/drill:\[\['seam3d'/);
 assert.match(out,/window.open\(new URL\('\.\/seam-3d\/',location.href\),'_blank','noopener,noreferrer'\)/);
 assert.equal(patchSeam3dStartJs(out),out);
});
test('an unknown start module stops the release instead of modifying it',()=>{
 assert.throws(()=>patchSeam3dGameHtml('<body>unsupported</body>'),/start module/);
 assert.throws(()=>patchSeam3dStartJs('unknown'),/Drill list/);
});
