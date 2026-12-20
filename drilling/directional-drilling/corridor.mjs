// Shared highway-in-the-sky gate geometry for the directional landing corridor.
const R=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

export function corridorAperture(ring,game){
 const landing=game.landing,endMd=game.path.at(-1).md,span=Math.max(90,Math.min(260,(endMd-game.kickoff.md)*.42)),remain=Math.max(0,endMd-ring.md),near=smooth(1-remain/span);
 if(ring.role==='landing')return {widthM:landing.widthM,heightM:landing.heightM,radiusM:Math.min(1.15,landing.widthM*.12,landing.heightM*.18)};
 const farW=Math.max(26,landing.widthM+12),farH=Math.max(16,landing.heightM+9),nearW=Math.max(landing.widthM*1.2,landing.widthM+2.2),nearH=Math.max(landing.heightM*1.28,landing.heightM+1.8);
 const widthM=lerp(farW,nearW,near),heightM=lerp(farH,nearH,near);
 return {widthM,heightM,radiusM:Math.min(widthM,heightM)*.16};
}

export function gateBasis(inc,azi,tangent){
 const i=inc*R,a=azi*R,right=[Math.cos(a),0,-Math.sin(a)],normal=[tangent[1],-tangent[2],tangent[0]],nLen=Math.hypot(...normal)||1,n=normal.map(v=>v/nLen);
 let up=[n[1]*right[2]-n[2]*right[1],n[2]*right[0]-n[0]*right[2],n[0]*right[1]-n[1]*right[0]];
 const uLen=Math.hypot(...up);
 if(uLen<1e-8)up=[Math.sin(a),0,Math.cos(a)];else up=up.map(v=>v/uLen);
 const r=[up[1]*n[2]-up[2]*n[1],up[2]*n[0]-up[0]*n[2],up[0]*n[1]-up[1]*n[0]],rLen=Math.hypot(...r)||1;
 return {right:r.map(v=>v/rLen),up,normal:n};
}

export function gateTint(ring,{selected=false,next=false,landingGood=true,onFinal=false}={}){
 if(!landingGood&&(ring.role==='landing'||(next&&onFinal)))return {rim:'#ff8d78',halo:'#ff6a55',fill:'#ff9a86',rimOpacity:1,haloOpacity:.28,fillOpacity:.07};
 if(ring.passed)return {rim:'#7dffc4',halo:'#3ee0a0',fill:'#8dffd0',rimOpacity:.55,haloOpacity:.08,fillOpacity:.016};
 if(selected)return {rim:'#ffffff',halo:'#d7fbff',fill:'#f4feff',rimOpacity:1,haloOpacity:.26,fillOpacity:.05};
 if(next)return {rim:'#f4ffff',halo:'#b8f6ff',fill:'#e8fbff',rimOpacity:1,haloOpacity:.3,fillOpacity:.055};
 if(ring.type==='target')return {rim:'#ffe7b0',halo:'#ffd27a',fill:'#fff1cc',rimOpacity:.95,haloOpacity:.18,fillOpacity:.04};
 return {rim:'#e7fbff',halo:'#9eecff',fill:'#d7f6ff',rimOpacity:.92,haloOpacity:.16,fillOpacity:.032};
}

function roundedRectCurve(T,width,height,radius){
 const hw=width/2,hh=height/2,r=Math.max(.001,Math.min(radius,hw,hh)),sw=Math.max(0,2*(hw-r)),sh=Math.max(0,2*(hh-r)),arc=Math.PI*.5*r,peri=2*sw+2*sh+4*arc;
 return new class extends T.Curve{
  getPoint(t,out=new T.Vector3()){
   let d=((t%1)+1)%1*peri;
   const put=(x,y)=>out.set(x,y,0);
   if(d<=sw)return put(-hw+r+d,-hh);d-=sw;
   if(d<=arc){const a=-Math.PI/2+d/r;return put(hw-r+Math.cos(a)*r,-hh+r+Math.sin(a)*r);}d-=arc;
   if(d<=sh)return put(hw,-hh+r+d);d-=sh;
   if(d<=arc){const a=d/r;return put(hw-r+Math.cos(a)*r,hh-r+Math.sin(a)*r);}d-=arc;
   if(d<=sw)return put(hw-r-d,hh);d-=sw;
   if(d<=arc){const a=Math.PI/2+d/r;return put(-hw+r+Math.cos(a)*r,hh-r+Math.sin(a)*r);}d-=arc;
   if(d<=sh)return put(-hw,hh-r-d);d-=sh;
   const a=Math.PI+d/r;return put(-hw+r+Math.cos(a)*r,-hh+r+Math.sin(a)*r);
  }
 }();
}

export function roundedRectShape(T,width,height,radius){
 const hw=width/2,hh=height/2,r=Math.max(.001,Math.min(radius,hw,hh)),shape=new T.Shape();
 shape.moveTo(-hw+r,-hh);shape.lineTo(hw-r,-hh);shape.absarc(hw-r,-hh+r,r,-Math.PI/2,0,false);shape.lineTo(hw,hh-r);shape.absarc(hw-r,hh-r,r,0,Math.PI/2,false);shape.lineTo(-hw+r,hh);shape.absarc(-hw+r,hh-r,r,Math.PI/2,Math.PI,false);shape.lineTo(-hw,-hh+r);shape.absarc(-hw+r,-hh+r,r,Math.PI,Math.PI*1.5,false);
 return shape;
}

export function createCorridorAssets(T){
 const rim=new T.TubeGeometry(roundedRectCurve(T,1,1,.18),80,.016,7,true);
 const halo=new T.TubeGeometry(roundedRectCurve(T,1,1,.18),60,.042,6,true);
 const glow=new T.TubeGeometry(roundedRectCurve(T,1,1,.18),44,.078,5,true);
 const fill=new T.ShapeGeometry(roundedRectShape(T,1,1,.18),8);
 const rimMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.96,toneMapped:false,depthWrite:false});
 const haloMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.11,toneMapped:false,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 const glowMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.035,toneMapped:false,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 const fillMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.026,toneMapped:false,depthWrite:false,side:T.DoubleSide});
 const passedRimMat=rimMat.clone();passedRimMat.opacity=.32;
 const passedHaloMat=haloMat.clone();passedHaloMat.opacity=.045;
 const passedGlowMat=glowMat.clone();passedGlowMat.opacity=.018;
 const passedFillMat=fillMat.clone();passedFillMat.opacity=.01;
 return {rim,halo,glow,fill,rimMat,haloMat,glowMat,fillMat,passedRimMat,passedHaloMat,passedGlowMat,passedFillMat,dispose(){for(const g of [rim,halo,glow,fill])g.dispose();for(const m of [rimMat,haloMat,glowMat,fillMat,passedRimMat,passedHaloMat,passedGlowMat,passedFillMat])m.dispose();}};
}

export function gateQuaternion(T,ring){
 const {right,up,normal}=gateBasis(ring.inc??0,ring.azi??0,ring.tangent||[0,0,1]);
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...right),new T.Vector3(...up),new T.Vector3(...normal)));
}

export function makeInstancedGates(T,geometry,material,count){
 const mesh=new T.InstancedMesh(geometry,material,Math.max(1,count));
 mesh.count=count;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 return mesh;
}
