import { roof, OFFSET } from './model.mjs';

export const DURATION = 19;
const count = 300;
const smooth = t => t*t*(3-2*t);
const limit = t => Math.max(0,Math.min(1,t));

function point(t) {
  const x = -51+101*t;
  const z = 6+4*Math.sin(t*3.8)-2.8*Math.sin(t*8.4);
  // Smoothly land on the target; the lateral follows the local roof, not a fixed elevation.
  const drop = 1-smooth(limit(t/.33));
  return {x,y:roof(x,z)-OFFSET+13*drop,z};
}
let previous = point(0), metres = 0;
export const STATIONS = Object.freeze(Array.from({length:count+1},(_,i)=>{
  const q = point(i/count);
  metres += Math.hypot(q.x-previous.x,q.y-previous.y,q.z-previous.z);
  previous=q;
  return Object.freeze({...q,metres});
}));
export const LENGTH=STATIONS.at(-1).metres;
export const LAND=STATIONS[Math.ceil(count*.33)].metres/LENGTH;

export function station(progress) {
  const distance=limit(progress)*LENGTH;
  let l=0,h=count;
  while(h-l>1){
    const m=(h+l)>>1;
    if(STATIONS[m].metres<distance)l=m;
    else h=m;
  }
  const a=STATIONS[l],b=STATIONS[h],k=(distance-a.metres)/(b.metres-a.metres);
  return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,metres:distance};
}
export function phase(progress) {
  if(progress>=1)return 'End of demo plan';
  if(progress<LAND-.028)return 'Build section';
  if(progress<LAND+.035)return 'Landing in the sweet zone';
  return 'In-seam lateral';
}

// A local tangent to the illustrative roof, in metres. This uses model X/Z,
// not geographic bearings or the borehole's inclination.
export function dipAt(progress) {
  const p=station(progress), e=.05;
  const dx=(roof(p.x+e,p.z)-roof(p.x-e,p.z))/(2*e);
  const dz=(roof(p.x,p.z+e)-roof(p.x,p.z-e))/(2*e);
  const a=station(progress-.002), b=station(progress+.002);
  const vx=b.x-a.x,vz=b.z-a.z,span=Math.hypot(vx,vz)||1;
  const angle=v=>Math.atan(v)*180/Math.PI;
  return {
    trueDip:angle(Math.hypot(dx,dz)),
    apparent:angle((dx*vx+dz*vz)/span),
    belowRoof:roof(p.x,p.z)-p.y,
    down:{x:-dx,y:-dx*dx-dz*dz,z:-dz}
  };
}
