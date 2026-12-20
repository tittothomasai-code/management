import * as T from 'three';
import {createCorridorAssets,gateQuaternion} from './corridor.mjs';

export function createLandingView(scene,{getGame,world}){
 let group=null,handles=null;const assets=createCorridorAssets(T);
 function clear(){if(!group)return;scene.remove(group);group.traverse(o=>{if(o.geometry&&o.geometry!==assets.rim&&o.geometry!==assets.halo&&o.geometry!==assets.glow&&o.geometry!==assets.fill)o.geometry.dispose();if(o.material&&o.material!==assets.rimMat){o.material.map?.dispose();o.material.dispose();}});}
 function frameQuaternion(target,last,pose,point){
  if(last)return gateQuaternion(T,{inc:pose.inc,azi:pose.azi,tangent:pose.tangent});
  return gateQuaternion(T,{inc:point.inc,azi:point.azi,tangent:point.tangent});
 }
 function addGate(position,quaternion,width,height,colour,fillOpacity){
  const sx=width,sy=height;
  const rim=new T.Mesh(assets.rim,new T.MeshBasicMaterial({color:colour,transparent:true,opacity:.95,toneMapped:false,depthWrite:false}));
  const halo=new T.Mesh(assets.halo,new T.MeshBasicMaterial({color:colour,transparent:true,opacity:.16,toneMapped:false,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
  const glow=new T.Mesh(assets.glow,new T.MeshBasicMaterial({color:colour,transparent:true,opacity:.05,toneMapped:false,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
  const fill=new T.Mesh(assets.fill,new T.MeshBasicMaterial({color:colour,transparent:true,opacity:fillOpacity,side:T.DoubleSide,depthWrite:false,toneMapped:false}));
  for(const mesh of [rim,halo,glow,fill]){mesh.position.copy(position);mesh.quaternion.copy(quaternion);mesh.scale.set(sx,sy,1);group.add(mesh);}
 }
 function update(){
  clear();const g=getGame();group=new T.Group();group.name='directional-target-corridor';handles=new T.Group();
  for(const target of g.targets){
   const last=target.role==='landing',pose=last?g.landingStatus.pose:target,point=g.path.find(p=>p.targetId===target.id)||g.path.at(-1),q=frameQuaternion(target,last,pose,point),width=last?g.landing.widthM:20,height=last?g.landing.heightM:16;
   const colour=target.passed?'#a1ffd1':last&&!g.landingStatus.good?'#ff987c':last?'#ffeea2':'#7be7ec';
   addGate(world(target),q,width,height,colour,last?.07:.03);
  }
  const end=g.targets.at(-1);for(const p of g.landingStatus.corners){const handle=new T.Mesh(new T.BoxGeometry(.4,.4,.4),new T.MeshBasicMaterial({color:'#fff8cb',toneMapped:false}));handle.position.copy(world(p));handles.add(handle);}group.add(handles);
  const dir=new T.Vector3(g.landingStatus.pose.tangent[1],-g.landingStatus.pose.tangent[2],g.landingStatus.pose.tangent[0]);
  group.add(new T.ArrowHelper(dir,world(end),24,g.landingStatus.good?'#b8ffd8':'#ff8d77',4,2));
  const geo=new T.BufferGeometry().setFromPoints(g.landingStatus.runout.map(world)),line=new T.Line(geo,new T.LineDashedMaterial({color:g.landingStatus.runoutFits?'#95f4c2':'#ff8877',dashSize:3,gapSize:2,transparent:true,opacity:.75}));line.computeLineDistances();group.add(line);scene.add(group);
 }
 return {update,showHandles(value){if(handles)handles.visible=value;},dispose(){clear();assets.dispose();}};
}
