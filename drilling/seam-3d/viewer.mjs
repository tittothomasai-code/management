import * as T from '../vendor/three.module.js';
import { EXTENT, roof, floor, target, targetTop, targetBottom } from './model.mjs';

const host = document.querySelector('#view');
const $ = id => document.getElementById(id);
const scene = new T.Scene();
let renderer;
try {
  renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
} catch {
  $('fallback').hidden = false;
  for (const b of document.querySelectorAll('.controls button')) b.disabled = true;
}
if (renderer) start();

function start() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setClearColor(0, 0);
  host.prepend(renderer.domElement);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 720);
  const light = new T.HemisphereLight(0xd6eaff, 0x5a5047, 2.17);
  scene.add(light);
  const sun = new T.DirectionalLight(0xffdfbc, 2.4);
  sun.position.set(-36, 65, 34);
  scene.add(sun);
  const fill = new T.DirectionalLight(0x9abed9, .8);
  fill.position.set(40, 20, -32);
  scene.add(fill);
  const X = EXTENT.x/2, Z = EXTENT.z/2;
  const markX = 19;
  const coal = 0x30353b, stone = 0x74634e, sub = 0x585754, mint = 0x72e395, blue = 0x77d7e6, ochre = 0xe6b480;
  const targetGroup = new T.Group(), coverGroup = new T.Group();
  scene.add(targetGroup, coverGroup);
  const mat = (opts={}) => new T.MeshStandardMaterial({vertexColors:true, side:T.DoubleSide, roughness:.96, ...opts});
  const noise = (x,y,z) => {
    const a = Math.sin(x*12.9898 + y*55.17 + z*78.23)*43758.5453;
    return a-Math.floor(a);
  };
  function materialVariation(p, style) {
    const [x,y,z] = p;
    if (style==='band') return .88 + .12 * Math.sin(x/11+z/5);
    const local = y-roof(x,z);
    const layered = Math.sin(local*(style==='coal'?10:4.2)+.24*Math.sin(x/8)+z/17);
    return .77 + .29*noise(x,y,z) + .16*layered + .10*Math.sin(x/3+z/5);
  }
  function mesh(group, nu,nv, fn, hex, style, material) {
    const pos=[],colors=[],ids=[],color=new T.Color(), base=new T.Color(hex);
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){
      const p=fn(i/nu,j/nv); pos.push(...p);
      color.copy(base).multiplyScalar(materialVariation(p,style));
      colors.push(color.r,color.g,color.b);
    }
    for(let j=0;j<nv;j++) for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;ids.push(a,b,a+1,a+1,b,b+1);}
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(ids);g.computeVertexNormals();
    const m=new T.Mesh(g,material||mat()); group.add(m); return m;
  }
  function surface(group, fn, col, style, zmax=Z, material) {
    return mesh(group,128,53,(u,v)=>{const x=-X+2*X*u,z=-Z+(zmax+Z)*v;return [x,fn(x,z),z];},col,style,material);
  }
  const spline=(x,z)=>roof(x,z)+6.2+.25*Math.sin(x/6);
  const base=(x,z)=>floor(x,z)-6.4-.48*Math.sin(x/9+z/7);
  function volumeWalls(group, low,hi,col,style,zmax=Z,material) {
    for(const z of [-Z,zmax]) mesh(group,128,26,(u,v)=>{const x=-X+2*X*u;return [x,T.MathUtils.lerp(low(x,z),hi(x,z),v),z];},col,style,material);
    for(const x of [-X,X]) mesh(group,53,26,(u,v)=>{const z=-Z+(zmax+Z)*u;return [x,T.MathUtils.lerp(low(x,z),hi(x,z),v),z];},col,style,material);
  }
  const datum = new T.GridHelper(146,22,0x607b8c,0x354b57);
  datum.position.y=-14; datum.material.transparent=true; datum.material.opacity=.40;
  scene.add(datum);
  surface(scene,base,sub,'stone');
  volumeWalls(scene,base,floor,sub,'stone');
  const translucentRoof = mat({transparent:true,opacity:.29,depthWrite:false});
  const roofPlane=surface(scene,roof,ochre,'stone',Z,translucentRoof);roofPlane.renderOrder=3;
  const floorPlane=surface(scene,floor,blue,'stone',Z,mat({transparent:true,opacity:.45,depthWrite:false}));floorPlane.renderOrder=2;
  // Leave the front half cut away so the roof horizon and the internal interval are legible.
  surface(coverGroup,spline,stone,'stone',-3);
  volumeWalls(coverGroup,roof,spline,stone,'stone',-3);
  // The highlighted layer is a true 3D volume, not a screen overlay.
  const bandSkin=mat({emissive:0x194529,metalness:0,transparent:true,opacity:.85,depthWrite:false});
  const bandTop=surface(targetGroup,targetTop,mint,'band',Z,bandSkin); bandTop.renderOrder=1;
  volumeWalls(scene,floor,targetBottom,coal,'coal');
  volumeWalls(scene,targetTop,roof,coal,'coal');
  const bandFace=mat({emissive:0x245532});
  volumeWalls(targetGroup,targetBottom,targetTop,mint,'band',Z,bandFace);
  // Preserve the coal face when the target is hidden.
  const hiddenBand = new T.Group();
  volumeWalls(hiddenBand,targetBottom,targetTop,coal,'coal'); scene.add(hiddenBand);hiddenBand.visible=false;

  function line(group, points, col, alpha=1) {
    const geom=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));
    const l=new T.Line(geom,new T.LineBasicMaterial({color:col,opacity:alpha,transparent:alpha<1,depthTest:false}));
    l.renderOrder=8;group.add(l);return l;
  }
  function edge(fn, col,z,group=scene) {
    return line(group,Array.from({length:160},(_,i)=>{const x=-X+2*X*i/159;return [x,fn(x,z),z];}),col,.92);
  }
  edge(roof,ochre,Z+.05); edge(floor,blue,Z+.05);edge(target,mint,Z+.06,targetGroup);
  const measureZ=Z+.6, mx=markX, a=roof(mx,measureZ), b=target(mx,measureZ);
  line(targetGroup,[[mx,a,measureZ],[mx,b,measureZ]],0xffffff);
  line(targetGroup,[[mx-1.2,a,measureZ],[mx+1.2,a,measureZ]],0xffffff);
  line(targetGroup,[[mx-1.2,b,measureZ],[mx+1.2,b,measureZ]],0xffffff);
  const labels=[[$('r'),roof],[$('t'),target],[$('f'),floor]];
  const initial={theta:.34,phi:.68,zoom:1};
  const minZoom=.6, maxZoom=4, zoomStep=1.25;
  const zoomIn=$('zoom-in'), zoomOut=$('zoom-out'), zoomLevel=$('zoom-level');
  let state={...initial},mode='orbit',queued=false;
  function invalidate(){if(queued)return;queued=true;requestAnimationFrame(draw);}
  function draw(){
    queued=false;
    const {clientWidth:w,clientHeight:h}=host; if(!w||!h)return;
    const aspect=w/h;
    const vertical=Math.max(41, (w<520?138:148)/aspect)/state.zoom;
    const horizontal=vertical*aspect;
    Object.assign(camera,{left:-horizontal/2,right:horizontal/2,top:vertical/2,bottom:-vertical/2});
    camera.updateProjectionMatrix();
    const d=170, ph=state.phi,th=state.theta;
    camera.position.set(d*Math.sin(th)*Math.cos(ph),d*Math.sin(ph)-3,d*Math.cos(th)*Math.cos(ph));
    camera.lookAt(0,-3,0);camera.updateMatrixWorld();
    renderer.setSize(w,h,false);
    renderer.render(scene,camera);
    zoomIn.disabled=state.zoom>=maxZoom;
    zoomOut.disabled=state.zoom<=minZoom;
    const displayedZoom=Math.round(state.zoom*100)+'%';
    if(zoomLevel.value!==displayedZoom)zoomLevel.value=displayedZoom;
    for(const [el,fn] of labels){
      const v=new T.Vector3(markX+1.65,fn(markX,Z),Z+.7).project(camera);
      el.style.left=((v.x+1)*w/2)+'px';el.style.top=((1-v.y)*h/2 + (el.id==='r'?-5:el.id==='f'?5:0))+'px';
      el.hidden=Math.abs(v.x)>.85||Math.abs(v.y)>.94||(el.id==='t'&&!targetGroup.visible);
    }
    // At low zoom or on a narrow screen use the legend rather than overlapping labels.
    $('marks').hidden=w<520;
  }
  function modeTo(next,resetZoom=false){
    mode=next;
    if(next==='orbit') state={...initial,zoom:resetZoom?1:state.zoom};
    else state={theta:0,phi:.025,zoom:resetZoom?1:state.zoom};
    $('orbit').setAttribute('aria-pressed',String(mode==='orbit'));
    $('section').setAttribute('aria-pressed',String(mode==='section'));
    invalidate();
  }
  $('orbit').onclick=()=>modeTo('orbit',true);
  $('section').onclick=()=>modeTo('section',true);
  $('reset').onclick=()=>modeTo('orbit',true);
  $('roof').onclick=()=>{coverGroup.visible=!coverGroup.visible;$('roof').setAttribute('aria-pressed',String(coverGroup.visible));invalidate();};
  $('target').onclick=()=>{targetGroup.visible=!targetGroup.visible;hiddenBand.visible=!targetGroup.visible;$('target').setAttribute('aria-pressed',String(targetGroup.visible));invalidate();};
  const pointers=new Map(), cvs=renderer.domElement;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const zoom=step=>{
    state.zoom=clamp(state.zoom*step,minZoom,maxZoom);
    invalidate();
  };
  zoomIn.onclick=()=>zoom(zoomStep);
  zoomOut.onclick=()=>zoom(1/zoomStep);
  let pinched=false;
  cvs.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0018));},{passive:false});
  cvs.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    cvs.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointers.size>1)pinched=true;
  });
  cvs.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId); if(!old)return;
    const pt=[e.clientX,e.clientY];
    if(pointers.size===2){
      const other=[...pointers].find(([id])=>id!==e.pointerId)[1];
      const dist=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);
      if(dist(old)>0)zoom(dist(pt)/dist(old));
    } else if(pointers.size===1 && !pinched && mode==='orbit'){
      state.theta-=.009*(pt[0]-old[0]);
      state.phi=clamp(state.phi+.008*(pt[1]-old[1]),-.14,1.47);
      invalidate();
    }
    pointers.set(e.pointerId,pt);
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])cvs.addEventListener(ev,e=>{
    pointers.delete(e.pointerId);
    if(!pointers.size)pinched=false;
  });
  new ResizeObserver(invalidate).observe(host);
  invalidate();
}
