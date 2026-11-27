/* MVP 5 — scene, mesh slicing, input and UI */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const el={scene:$('scene'),cash:$('cash'),sold:$('sold'),catalog:$('catalog'),upgrades:$('upgrades'),goal:$('goal'),button:$('action'),status:$('status'),progress:$('progress'),percent:$('percent'),details:$('details'),toast:$('toast'),storage:$('storage'),reset:$('reset'),printer:$('printer')};
let s=MVP.fresh(),storageOK=true,loading=false,model=null,sections=[],modelHeight=0,saveClock=0,last=performance.now(),toastTimer=0,layerShown=-1,previousSegment=-1;
try{s=MVP.normalize(JSON.parse(localStorage.getItem(MVP.key)||'null'))}catch(e){storageOK=false;}
function persist(){try{localStorage.setItem(MVP.key,JSON.stringify(s));storageOK=true;}catch(e){storageOK=false;}el.storage.textContent=storageOK?'Прогресс сохраняется автоматически':'Сохранение недоступно в этом браузере';}
function notify(t){el.toast.textContent=t;el.toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.toast.classList.remove('show'),2100);}
function money(n){return '$'+n;}
const T=window.THREE;
if(!T||!T.OBJLoader){el.status.textContent='Не загрузился 3D-движок';el.button.disabled=true;return;}
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false});}catch(e){el.status.textContent='Этот браузер не поддерживает WebGL';el.button.disabled=true;return;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.localClippingEnabled=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
el.scene.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0xcbdad5);scene.fog=new T.Fog(0xcbdad5,15,30);
const camera=new T.PerspectiveCamera(37,1,.1,60);
scene.add(new T.HemisphereLight(0xfff8e9,0x879caa,1.65));
const sun=new T.DirectionalLight(0xffefd5,2.1);sun.position.set(5,8,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-5;sun.shadow.camera.right=5;sun.shadow.camera.top=5;sun.shadow.camera.bottom=-5;sun.shadow.bias=-.0003;scene.add(sun);
const fill=new T.DirectionalLight(0xc5e7ff,.7);fill.position.set(-5,3,2);scene.add(fill);
const mat=(color,roughness=.7,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const frame=mat(0x31404a,.37,.5),shell=mat(0xf2eee4,.38,.1),accent=mat(0x397e80,.34,.24),rail=mat(0xb8c3c5,.32,.6),bedMat=mat(0x384249,.85,.1),wood=mat(0xb98b5f,.78),plastic=mat(0xe9b449,.48),black=mat(0x253239,.55);
function mesh(g,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
const box=(g,w,h,d,m,x=0,y=0,z=0)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
function cyl(g,r,h,m,x,y,z,axis='y'){const o=mesh(g,new T.CylinderGeometry(r,r,h,32),m,x,y,z);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;return o;}
const room=new T.Group();scene.add(room);
box(room,18,.12,18,mat(0xb6ada0),0,-1.67,0);
box(room,18,7,.15,mat(0xd5dfd5),0,1.8,-5.5);
box(room,.15,7,18,mat(0xe5e1d6),-7,1.8,0);
box(room,6.9,.19,5.0,wood,0,-.17,0);
for(const x of [-2.85,2.85])for(const z of [-1.95,1.95])box(room,.22,1.42,.22,mat(0x776550),x,-.95,z);
box(room,2.2,.15,.55,wood,-2.6,2.25,-5.26);
for(let i=0;i<5;i++)box(room,.13,.45+(i%3)*.12,.3,mat([0xc7836d,0x7d9ba7,0xe4c57a][i%3]),-3.35+i*.19,2.55,-5.23);
box(room,1.9,.07,.12,mat(0xf5f0e5),2.1,2.4,-5.35);
box(room,1.9,1.15,.08,mat(0xece5d7),2.1,3,-5.39);
const printer=new T.Group();scene.add(printer);
box(printer,3.68,.27,3.28,shell,0,.16,0);
box(printer,3.45,.10,3.05,frame,0,.33,0);
for(const x of [-1.52,1.52]){box(printer,.15,2.85,.18,frame,x,1.78,-.26);cyl(printer,.038,2.65,rail,x+.12,1.74,-.17);}
box(printer,3.22,.19,.23,frame,0,3.18,-.26);
box(printer,3.25,.055,.10,accent,0,3.08,-.14);
box(printer,.75,.30,.08,black,1.05,.23,1.68);
box(printer,.58,.18,.028,accent,1.05,.24,1.73);
const upgradeTrim=new T.Group();printer.add(upgradeTrim);
box(upgradeTrim,.24,2.63,.21,accent,-1.55,1.7,-.26);box(upgradeTrim,.24,2.63,.21,accent,1.55,1.7,-.26);box(upgradeTrim,3.55,.26,.36,shell,0,3.23,-.26);
const BED=.57,NOZZLE_Z=.16;
const carriage=new T.Group();printer.add(carriage);
box(carriage,2.94,.13,2.56,bedMat,0,BED-.065,0);
for(let i=-6;i<=6;i++){box(carriage,2.88,.004,.009,mat(0x5d696e),0,BED+.003,i*.18);box(carriage,.009,.004,2.48,mat(0x5d696e),i*.21,BED+.003,0);}
const root=new T.Group();root.position.y=BED;carriage.add(root);
const gantry=new T.Group();printer.add(gantry);
box(gantry,3.12,.12,.17,rail,0,0,-.26);
box(gantry,.22,.28,.24,frame,-1.52,0,-.26);box(gantry,.22,.28,.24,frame,1.52,0,-.26);
const head=new T.Group();printer.add(head);box(head,.50,.40,.46,accent,0,0,-.04);box(head,.33,.21,.08,black,0,.04,.22);
const fan=cyl(head,.09,.035,rail,0,.04,.275,'z');
const nozzle=mesh(head,new T.ConeGeometry(.07,.22,18),mat(0xc58b46,.32,.65),0,-.24,NOZZLE_Z);nozzle.rotation.x=Math.PI;
const tip=mesh(head,new T.SphereGeometry(.025,8,6),mat(0xffbd5d),0,-.35,NOZZLE_Z);
const glow=new T.PointLight(0xffc06a,0,1.7,2);glow.position.set(0,-.33,NOZZLE_Z);head.add(glow);
const spool=new T.Group();spool.position.set(-.8,3.71,-.26);printer.add(spool);
box(printer,.14,.42,.18,frame,-.8,3.38,-.26);
cyl(spool,.40,.33,plastic,0,0,0,'z');cyl(spool,.47,.06,black,0,0,-.18,'z');cyl(spool,.47,.06,black,0,0,.18,'z');
for(let i=0;i<6;i++){const a=i*Math.PI/3;box(spool,.08,.25,.025,rail,Math.cos(a)*.25,Math.sin(a)*.25,.22).rotation.z=a-Math.PI/2;}
const filamentGeo=new T.BufferGeometry(),filamentArray=new Float32Array(15);filamentGeo.setAttribute('position',new T.BufferAttribute(filamentArray,3));const filament=new T.Line(filamentGeo,new T.LineBasicMaterial({color:0xe9b449}));filament.frustumCulled=false;printer.add(filament);
function filamentPath(){const pts=[[-.8,4.02,-.26],[-.35,4.14,-.25],[head.position.x,3.75,-.23],[head.position.x,head.position.y+.6,-.1],[head.position.x,head.position.y+.19,0]];let k=0;for(const p of pts)for(const v of p)filamentArray[k++]=v;filamentGeo.attributes.position.needsUpdate=true;}
const clip=new T.Plane(new T.Vector3(0,-1,0),BED),loader=new T.OBJLoader();
const traceGeo=new T.BufferGeometry();let traceBuffer=new Float32Array(6);traceGeo.setAttribute('position',new T.BufferAttribute(traceBuffer,3));const trace=new T.LineSegments(traceGeo,new T.LineBasicMaterial({color:0xffc567}));trace.frustumCulled=false;trace.visible=false;root.add(trace);
const winLight=new T.PointLight(0xffd39e,0,4,2);winLight.position.set(0,2.6,1.5);scene.add(winLight);
function clearModel(){if(model){root.remove(model);model.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});model=null;}sections=[];trace.visible=false;layerShown=-1;root.rotation.y=0;carriage.position.z=0;winLight.intensity=0;}
function materialFor(o,t){const n=(o.name||'').toLowerCase();let color=t.color;if(n.includes('detail_eye'))color=t.id==='siamese'?0x42679c:0x709277;else if(n.includes('detail_nose'))color=0x8b6561;else if(n.includes('mark_dark'))color=t.id==='siamese'?0x493832:0x697686;else if(n.includes('mark_cream'))color=0xf0dfc6;else if(n.includes('mark_warm'))color=0xb86838;
return new T.MeshStandardMaterial({color,roughness:.56,metalness:.02,side:T.DoubleSide,clippingPlanes:[clip],clipShadows:true});}
function prepare(raw,t){
raw.updateMatrixWorld(true);let b=new T.Box3().setFromObject(raw),size=b.getSize(new T.Vector3());if(!Number.isFinite(size.y)||size.y<.00001)throw Error('Empty mesh');
raw.scale.multiplyScalar(Math.min(t.height/size.y,t.width/Math.max(size.x,size.z,.001)));raw.updateMatrixWorld(true);b=new T.Box3().setFromObject(raw);const c=b.getCenter(new T.Vector3());raw.position.set(-c.x,-b.min.y,-c.z);raw.updateMatrixWorld(true);
raw.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();o.material=materialFor(o,t);o.castShadow=o.receiveShadow=true;});
modelHeight=new T.Box3().setFromObject(raw).getSize(new T.Vector3()).y;return raw;
}
const endpoint=p=>Math.round(p[0]*10000)+','+Math.round(p[2]*10000);
function orderSegments(arr){
const links=new Map();arr.forEach((seg,i)=>seg.forEach((p,j)=>{const k=endpoint(p);if(!links.has(k))links.set(k,[]);links.get(k).push([i,j]);}));
const used=new Uint8Array(arr.length),out=[];let seed=0,prev=null;
while(out.length<arr.length){let found=prev?(links.get(endpoint(prev))||[]).find(([i])=>!used[i]):null;if(!found){while(used[seed])seed++;found=[seed,0];}
const [i,j]=found;used[i]=1;const pair=j?[arr[i][1],arr[i][0]]:arr[i];out.push(pair);prev=pair[1];}
return out;
}
function sliceMesh(raw){
const count=MVP.layerCount,h=modelHeight/count,buckets=Array.from({length:count},()=>[]),v=new T.Vector3();raw.updateMatrixWorld(true);
raw.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position,index=o.geometry.index;if(!pos)return;const triangles=Math.floor((index?index.count:pos.count)/3);
const point=i=>{v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(o.matrixWorld);return [v.x,v.y-BED,v.z];};
for(let i=0;i<triangles;i++){const a=point(i*3),b=point(i*3+1),c=point(i*3+2),lo=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])/h-.5)),hi=Math.min(count-1,Math.floor(Math.max(a[1],b[1],c[1])/h-.5));for(let k=lo;k<=hi;k++){const seg=MVP.intersect(a,b,c,(k+.5)*h);if(seg)buckets[k].push(seg);}}
});return buckets.map(orderSegments);
}
function setupTrace(layer){layerShown=layer;previousSegment=-1;traceGeo.dispose();const segs=sections[layer];traceBuffer=new Float32Array(Math.max(6,segs.length*6));traceGeo.setAttribute('position',new T.BufferAttribute(traceBuffer,3));let i=0;for(const seg of segs)for(const p of seg)for(const n of p)traceBuffer[i++]=n;traceGeo.setDrawRange(0,0);trace.visible=segs.length>0;}
function setPose(x,y,z){head.position.set(x,y+.35,0);gantry.position.y=y+.35;carriage.position.z=NOZZLE_Z-z;filamentPath();}
function home(){setPose(1.12,2.35,NOZZLE_Z);}
function showPrint(p){
root.rotation.y=0;const total=MVP.layerCount,step=Math.min(total-1,Math.floor(p*total)),part=Math.min(1,p*total-step),segs=sections[step]||[];
clip.constant=BED+modelHeight*step/total;
if(layerShown!==step)setupTrace(step);
if(segs.length){const j=Math.min(segs.length-1,Math.floor(part*segs.length)),f=Math.min(1,part*segs.length-j),a=segs[j][0],b=segs[j][1],x=a[0]+(b[0]-a[0])*f,z=a[2]+(b[2]-a[2])*f;
const end=j*6+3;traceBuffer[end]=x;traceBuffer[end+1]=a[1];traceBuffer[end+2]=z;if(previousSegment>=0&&previousSegment!==j){const p=segs[previousSegment][1],k=previousSegment*6+3;traceBuffer[k]=p[0];traceBuffer[k+1]=p[1];traceBuffer[k+2]=p[2];}previousSegment=j;traceGeo.attributes.position.needsUpdate=true;traceGeo.setDrawRange(0,(j+1)*2);setPose(x,BED+a[1],z);
}else{trace.visible=false;setPose(0,BED+modelHeight*(step+.5)/total,NOZZLE_Z);}
}
function showReady(){clip.constant=BED+modelHeight+5;trace.visible=false;home();winLight.intensity=1.1;}
function updatePrinter(){upgradeTrim.visible=s.printer===2;accent.color.setHex(s.printer===2?0x6f58b1:0x397e80);el.printer.textContent=s.printer===2?'02 / PRO':'01 / HOME';}
function render(){
const t=MVP.toy(s.job?.id||s.selected),q=s.job||MVP.quote(s,t),busy=loading||!!s.job;
el.cash.textContent=money(s.cash);el.sold.textContent=s.sold+' изделий';
el.catalog.replaceChildren();for(const toy of MVP.toys){const b=document.createElement('button');b.type='button';b.className='toy'+(toy.id===t.id?' selected':'');b.disabled=busy||!MVP.available(s,toy);b.setAttribute('aria-pressed',String(toy.id===t.id));const price=MVP.quote(s,toy);b.textContent=toy.icon+' '+toy.name;const info=document.createElement('small');info.textContent=MVP.available(s,toy)?money(price.payout)+' · '+Math.ceil(price.seconds)+' с':'🔒 '+toy.unlock+' продаж';b.append(info);b.onclick=()=>{s.selected=toy.id;persist();render();};el.catalog.append(b);}
el.details.textContent=t.name+' · '+t.grams+' г номинально · расход '+money(q.cost)+' · продажа '+money(q.payout);
el.upgrades.replaceChildren();for(const u of MVP.upgrades){const b=document.createElement('button'),n=MVP.upgradeCost(s,u.id);b.className='upgrade';b.disabled=busy||!MVP.canBuy(s,u.id);b.textContent=u.name+' '+s.up[u.id]+'/'+u.max;const sub=document.createElement('small');sub.textContent=u.description+' · '+(n===null?'MAX':money(n));b.append(sub);b.onclick=()=>{if(MVP.buy(s,u.id)){persist();render();notify('Улучшение куплено');}};el.upgrades.append(b);}
el.goal.replaceChildren();const p=document.createElement('p');p.textContent=s.printer===2?'Принтер Pro установлен. Скорость и цена изделий увеличены.':'Следующая цель: принтер Pro · '+money(s.cash)+' / '+money(MVP.printer.cost)+' · '+Math.min(s.sold,6)+'/6 продаж. Оставьте '+money(MVP.reserve(s))+' на пластик.';el.goal.append(p);if(s.printer===1){const b=document.createElement('button');b.className='goal-button';b.textContent='Купить принтер Pro · '+money(MVP.printer.cost);b.disabled=busy||!MVP.canBuyPrinter(s);b.onclick=()=>{if(MVP.buyPrinter(s)){updatePrinter();persist();render();notify('Принтер Pro установлен!');}};el.goal.append(b);}
el.button.disabled=loading||(!s.job&&s.cash<q.cost)||(!!s.job&&!MVP.ready(s));el.button.textContent=loading?'Загрузка модели…':s.job?(MVP.ready(s)?'Продать за '+money(q.payout):'Печать…'):'Напечатать · '+money(q.cost);
el.status.textContent=loading?'Подготовка модели':s.job?(MVP.ready(s)?'Изделие готово':'Печать идёт'):'Готов к печати';
updateProgress();updatePrinter();
}
function updateProgress(){const p=s.job?Math.min(1,s.job.elapsed/s.job.seconds):0;el.progress.style.width=(p*100)+'%';el.percent.textContent=Math.floor(p*100)+'%';}
async function start(restore=false){
if(loading)return;const t=MVP.toy(restore?s.job?.id:s.selected);if(!t||(!restore&&(s.job||s.cash<MVP.quote(s,t).cost)))return;
loading=true;render();let raw=null;
try{raw=await new Promise((res,rej)=>loader.load(t.src,res,undefined,rej));clearModel();model=prepare(raw,t);root.add(model);scene.updateMatrixWorld(true);plastic.color.setHex(t.color);filament.material.color.setHex(t.color);sections=sliceMesh(model);if(!sections.some(a=>a.length))throw Error('No printable cross-sections');
if(!restore&&!MVP.begin(s,t.id))throw Error('Cannot start job');persist();if(MVP.ready(s))showReady();else showPrint(s.job.elapsed/s.job.seconds);
}catch(e){console.error(e);if(restore||s.job)MVP.cancel(s);if(raw&&!model){raw.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();}});}clearModel();home();persist();notify('Не удалось подготовить модель. Оплата возвращена, если была списана.');}
finally{loading=false;last=performance.now();render();}
}
el.button.onclick=()=>{if(loading)return;if(MVP.ready(s)){const value=MVP.sell(s);clearModel();home();persist();render();notify('Продано! +'+money(value));}else if(!s.job)start();};
const orbit={yaw:.53,pitch:.28,dist:8.4};let width=1,height=1;
function cameraUpdate(){const cp=Math.cos(orbit.pitch),d=orbit.dist;camera.position.set(Math.sin(orbit.yaw)*cp*d,1.55+Math.sin(orbit.pitch)*d,Math.cos(orbit.yaw)*cp*d);camera.lookAt(0,1.55,0);}
function resetCamera(){orbit.yaw=.53;orbit.pitch=.28;orbit.dist=Math.max(7.4,Math.min(13,7.8/Math.min(1,width/height)));cameraUpdate();}
function resize(){width=Math.max(1,el.scene.clientWidth);height=Math.max(1,el.scene.clientHeight);camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height,false);resetCamera();}
if(window.ResizeObserver)new ResizeObserver(resize).observe(el.scene);else addEventListener('resize',resize);resize();el.reset.onclick=resetCamera;
const canvas=renderer.domElement,points=new Map();canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();persist();el.status.textContent='Графический контекст потерян. Перезагрузите страницу.';el.button.disabled=true;});canvas.style.touchAction='none';
canvas.addEventListener('pointerdown',e=>{points.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;const old=points.get(e.pointerId),others=[...points.entries()].filter(([id])=>id!==e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);if(others.length){const p=others[0][1],a=Math.hypot(old[0]-p[0],old[1]-p[1]),b=Math.hypot(e.clientX-p[0],e.clientY-p[1]);if(b>4)orbit.dist*=a/b;}else{orbit.yaw=Math.max(-1.15,Math.min(1.15,orbit.yaw-(e.clientX-old[0])*.008));orbit.pitch=Math.max(.08,Math.min(.95,orbit.pitch+(e.clientY-old[1])*.006));}orbit.dist=Math.max(4.5,Math.min(15,orbit.dist));cameraUpdate();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>points.delete(e.pointerId));
canvas.addEventListener('wheel',e=>{e.preventDefault();orbit.dist=Math.max(4.5,Math.min(15,orbit.dist+e.deltaY*.009));cameraUpdate();},{passive:false});
addEventListener('pagehide',persist);document.addEventListener('visibilitychange',()=>{persist();last=performance.now();});
function loop(now){requestAnimationFrame(loop);const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
if(!loading&&s.job&&model&&!MVP.ready(s)&&!document.hidden){const done=MVP.advance(s,dt);if(done){showReady();persist();render();notify('Печать завершена!');}else{showPrint(s.job.elapsed/s.job.seconds);spool.rotation.z-=dt*1.3;fan.rotation.z+=dt*5;glow.intensity=1.2;updateProgress();saveClock+=dt;if(saveClock>.7){persist();saveClock=0;}}}else{glow.intensity=0;}
renderer.render(scene,camera);}
home();render();persist();if(s.job)start(true);requestAnimationFrame(loop);
})();
