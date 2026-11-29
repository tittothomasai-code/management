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

test('demo plan advances in measured-distance order, lands and stays 2 m below local roof',async()=>{
  const {STATIONS,LAND,LENGTH,station,phase,dipAt}=await import('../drilling/seam-3d/plan.mjs');
  assert.ok(LENGTH>101&&LENGTH<125);
  assert.ok(STATIONS.slice(1).every((p,i)=>p.metres>STATIONS[i].metres&&p.x>STATIONS[i].x));
  assert.ok(dipAt(0).belowRoof<0);
  assert.equal(phase(LAND),'Landing in the sweet zone');
  for(let i=0;i<=70;i++){
    const p=LAND+(1-LAND)*i/70,q=station(p);
    const dip=dipAt(p);
    assert.ok(Math.abs(dip.belowRoof-2)<.002);
    assert.ok(Math.abs(dip.apparent)<=dip.trueDip+1e-9);
    assert.ok(dip.down.y<=0&&dip.trueDip>=0&&dip.trueDip<15);
    assert.ok(Math.abs(q.metres-p*LENGTH)<1e-9);
  }
  assert.equal(phase(1),'End of demo plan');
});
