/* 3D PRINTER ONLINE — MVP game rules, no DOM dependencies. */
const MVP = (() => {
  'use strict';
  const version='5.0.1', key='printer-mvp-v5', layerCount=36;
  const toys=[
    {id:'duck',name:'Уточка',src:'assets/duck.obj',color:0xf1bd42,height:1.08,width:1.70,cost:2,value:10,seconds:8,unlock:0,grams:18,icon:'🦆'},
    {id:'british',name:'Британский кот',src:'assets/cats/BritishShorthair.obj',color:0xadb7c2,height:1.34,width:1.85,cost:3,value:15,seconds:10,unlock:0,grams:25,icon:'🐈'},
    {id:'para',name:'Паразауролоф',src:'assets/dinos/Parasaurolophus.obj',color:0x79b883,height:1.32,width:2.05,cost:4,value:20,seconds:13,unlock:0,grams:32,icon:'🦕'},
    {id:'siamese',name:'Сиамский кот',src:'assets/cats/SiameseCat.obj',color:0xe3cead,height:1.42,width:1.85,cost:4,value:25,seconds:14,unlock:3,grams:35,icon:'🐱'},
    {id:'stego',name:'Стегозавр',src:'assets/dinos/Stegosaurus.obj',color:0x7299c5,height:1.48,width:2.10,cost:6,value:38,seconds:18,unlock:6,grams:48,icon:'🦖'}
  ];
  const upgrades=[
    {id:'speed',name:'Скорость',base:18,mult:1.7,max:3,description:'−15% времени за уровень'},
    {id:'quality',name:'Качество',base:24,mult:1.7,max:3,description:'+15% к цене за уровень'},
    {id:'material',name:'Экономия',base:16,mult:1.7,max:3,description:'−15% затрат за уровень'}
  ];
  const printer={cost:120,minSold:6,name:'Принтер Pro',speed:1.25,quality:1.10};
  const toy=id=>toys.find(t=>t.id===id);
  const integer=(x,fallback=0,max=1e9)=>typeof x==='number'&&Number.isFinite(x)?Math.max(0,Math.min(max,Math.floor(x))):fallback;
  const fresh=()=>({schema:1,cash:12,sold:0,printer:1,up:{speed:0,quality:0,material:0},selected:'duck',job:null,collection:{}});
  const available=(s,t)=>!!t&&s.sold>=t.unlock;
  function quote(s,t){
    if(!t)return null;
    return {cost:Math.max(1,Math.round(t.cost*(1-.15*s.up.material))),
      seconds:Math.max(3,t.seconds*(1-.15*s.up.speed)/(s.printer===2?printer.speed:1)),
      payout:Math.round(t.value*(1+.15*s.up.quality)*(s.printer===2?printer.quality:1))};
  }
  function normalize(raw){
    const s=fresh(); if(!raw||typeof raw!=='object'||raw.schema!==1)return s;
    s.cash=integer(raw.cash,12);s.sold=integer(raw.sold);s.printer=raw.printer===2?2:1;
    for(const u of upgrades)s.up[u.id]=integer(raw.up?.[u.id],0,u.max);
    for(const t of toys){const n=integer(raw.collection?.[t.id]);if(n)s.collection[t.id]=n;}
    if(available(s,toy(raw.selected)))s.selected=raw.selected;
    const j=raw.job,t=toy(j?.id);
    if(t&&available(s,t)&&Number.isFinite(j.seconds)&&j.seconds>=3&&j.seconds<=60&&Number.isInteger(j.cost)&&j.cost>=1&&j.cost<=100&&Number.isInteger(j.payout)&&j.payout>0&&j.payout<=500&&Number.isFinite(j.elapsed)){
      s.job={id:t.id,cost:j.cost,payout:j.payout,seconds:j.seconds,elapsed:Math.max(0,Math.min(j.seconds,j.elapsed))};
      s.selected=t.id;
    }
    return s;
  }
  function begin(s,id){
    const t=toy(id);if(s.job||!available(s,t))return false;
    const q=quote(s,t);if(s.cash<q.cost)return false;
    s.cash-=q.cost;s.selected=id;s.job={id,...q,elapsed:0};return true;
  }
  const ready=s=>!!s.job&&s.job.elapsed>=s.job.seconds;
  function advance(s,dt){if(!s.job||ready(s)||!Number.isFinite(dt)||dt<=0)return false;s.job.elapsed=Math.min(s.job.seconds,s.job.elapsed+dt);return ready(s);}
  function sell(s){if(!ready(s))return 0;const j=s.job;s.job=null;s.cash+=j.payout;s.sold++;s.collection[j.id]=(s.collection[j.id]||0)+1;return j.payout;}
  function cancel(s){if(!s.job)return false;s.cash+=s.job.cost;s.job=null;return true;}
  function upgradeCost(s,id){const u=upgrades.find(x=>x.id===id);return u&&s.up[id]<u.max?Math.round(u.base*u.mult**s.up[id]):null;}
  const reserve=s=>Math.min(...toys.filter(t=>available(s,t)).map(t=>quote(s,t).cost));
  function canBuy(s,id){const n=upgradeCost(s,id);return !s.job&&n!==null&&s.cash-n>=reserve(s);}
  function buy(s,id){if(!canBuy(s,id))return false;s.cash-=upgradeCost(s,id);s.up[id]++;return true;}
  function canBuyPrinter(s){return !s.job&&s.printer===1&&s.sold>=printer.minSold&&s.cash-printer.cost>=reserve(s);}
  function buyPrinter(s){if(!canBuyPrinter(s))return false;s.cash-=printer.cost;s.printer=2;return true;}
  // Triangle / horizontal plane intersection. Each returned pair is a real mesh section.
  function intersect(a,b,c,y){
    const points=[];for(const [p,q] of [[a,b],[b,c],[c,a]]){if((p[1]<y&&q[1]>=y)||(q[1]<y&&p[1]>=y)){const t=(y-p[1])/(q[1]-p[1]);points.push([p[0]+(q[0]-p[0])*t,y,p[2]+(q[2]-p[2])*t]);}}
    if(points.length!==2||Math.hypot(points[0][0]-points[1][0],points[0][2]-points[1][2])<1e-6)return null;
    return points;
  }
  return {version,key,layerCount,toys,upgrades,printer,toy,fresh,normalize,available,quote,begin,advance,ready,sell,cancel,upgradeCost,reserve,canBuy,buy,canBuyPrinter,buyPrinter,intersect};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MVP;
