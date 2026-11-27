// Real Three.js + OBJ geometry with DOM and WebGL renderer test doubles.
// Run: node mvp-integration.test.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const T=require('./vendor/three.min.js'),M=require('./mvp-core.js');
new Function('THREE',read('vendor/OBJLoader.js'))(T);
class Element {
  constructor(){this.children=[];this.style={};this.classList={add(){},remove(){}};this.clientWidth=800;this.clientHeight=540;this.disabled=false;this.textContent='';}
  setAttribute(){}replaceChildren(){this.children=[];}append(x){this.children.push(x);}appendChild(x){this.children.push(x);}addEventListener(){}setPointerCapture(){}
}
T.WebGLRenderer=class {constructor(){this.domElement=new Element();this.shadowMap={};}setPixelRatio(){}setSize(){}render(scene){scene.updateMatrixWorld(true);}};
T.OBJLoader.prototype.load=function(url,onLoad,progress,onError){try{onLoad(this.parse(read(url)));}catch(e){onError(e);}};
async function main(){
  const ids=[...read('mvp.html').matchAll(/id="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,new Set(ids).size);
  const stored={};let clock=0,frame=null;const errors=[];
  const el=Object.fromEntries(ids.map(id=>[id,new Element()]));
  const doc={getElementById:id=>el[id],createElement:()=>new Element(),addEventListener(){},hidden:false};
  const win={THREE:T,ResizeObserver:class{observe(){}}};
  const storage={getItem:k=>stored[k]||null,setItem:(k,v)=>stored[k]=v};
  const run=new Function('MVP','window','document','localStorage','performance','devicePixelRatio','ResizeObserver','addEventListener','requestAnimationFrame','setTimeout','clearTimeout','console',read('mvp-app.js'));
  run(M,win,doc,storage,{now:()=>clock},1,win.ResizeObserver,()=>{},cb=>{frame=cb},()=>0,()=>{},{error:e=>errors.push(String(e)),warn:e=>errors.push(String(e)),log(){}});
  const state=()=>JSON.parse(stored[M.key]);
  async function print(id){
    const t=M.toy(id),i=M.toys.indexOf(t);assert(!el.catalog.children[i].disabled,'locked '+id);
    el.catalog.children[i].onclick();el.action.onclick();
    for(let i=0;i<5;i++)await Promise.resolve();
    let s=state();assert.equal(s.job?.id,id,errors.join(';'));assert.equal(s.job.elapsed,0);
    for(let i=0;i<Math.ceil((s.job.seconds+1)*20);i++){clock+=50;assert.equal(typeof frame,'function');frame(clock);}
    s=state();assert(M.ready(s),'not complete '+id);assert(!el.action.disabled);assert.equal(el.percent.textContent,'100%');
    const cash=s.cash,payout=s.job.payout;el.action.onclick();s=state();assert.equal(s.cash,cash+payout);assert.equal(s.job,null);
    console.log('PASS real OBJ + slice + print + sell: '+id);
  }
  for(const id of ['duck','british','para','siamese','para','siamese','stego'])await print(id);
  assert.equal(state().sold,7);assert(!el.goal.children[1].disabled);el.goal.children[1].onclick();assert.equal(state().printer,2);assert.equal(state().cash,18);
  assert.equal(errors.length,0,errors.join(';'));console.log('PASS progression and Pro purchase; Three.js r'+T.REVISION);
  console.log('NOTE: no real browser or GPU; those require manual/Playwright smoke tests.');
}
main().catch(e=>{console.error(e);if(typeof process!=='undefined')process.exitCode=1;else throw e;});
