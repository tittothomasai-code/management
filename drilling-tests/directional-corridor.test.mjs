import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../drilling/directional-drilling/core.mjs';
import {corridorAperture,gateBasis,gateTint} from '../drilling/directional-drilling/corridor.mjs';

const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);

test('approach gates taper toward the landing window and the landing gate matches the sweet zone',()=>{
 const g=createGame(),start=g.rings[0],end=g.rings.at(-1),mid=g.rings.find(r=>g.path.at(-1).md-r.md<80&&r.role!=='landing');
 const far=corridorAperture(start,g),midA=corridorAperture(mid,g),landing=corridorAperture(end,g);
 assert.ok(far.widthM>=midA.widthM&&midA.widthM>landing.widthM);
 assert.ok(far.heightM>=midA.heightM&&midA.heightM>landing.heightM);
 assert.ok(far.widthM>landing.widthM+8);
 near(landing.widthM,g.landing.widthM);near(landing.heightM,g.landing.heightM);
 assert.equal(end.role,'landing');
});

test('gate bases stay orthonormal and align the rectangle with the well heading',()=>{
 for(const [inc,azi,tangent] of [[0,15,[0,0,1]],[90,15,[Math.cos(15*Math.PI/180),Math.sin(15*Math.PI/180),0]],[84.95,15,[Math.sin(84.95*Math.PI/180)*Math.cos(15*Math.PI/180),Math.sin(84.95*Math.PI/180)*Math.sin(15*Math.PI/180),Math.cos(84.95*Math.PI/180)]]]){
  const {right,up,normal}=gateBasis(inc,azi,tangent);
  near(Math.hypot(...right),1);near(Math.hypot(...up),1);near(Math.hypot(...normal),1);
  near(dot(right,up),0,1e-6);near(dot(right,normal),0,1e-6);near(dot(up,normal),0,1e-6);
  near(right[1],0,1e-6);
 }
});

test('gate tint keeps upcoming ice-cyan, next-gate highlight, passed emerald and bad-landing coral',()=>{
 const upcoming=gateTint({passed:false,type:'guide'});
 const next=gateTint({passed:false,type:'guide'},{next:true});
 const passed=gateTint({passed:true,type:'guide'});
 const bad=gateTint({passed:false,role:'landing',type:'target'},{landingGood:false});
 assert.equal(upcoming.rim,'#e7fbff');
 assert.equal(next.rim,'#f4ffff');
 assert.ok(next.haloOpacity>upcoming.haloOpacity);
 assert.equal(passed.rim,'#7dffc4');
 assert.ok(passed.fillOpacity<upcoming.fillOpacity);
 assert.equal(bad.rim,'#ff8d78');
});
