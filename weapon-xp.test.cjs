// Run with: node --test weapon-xp.test.cjs (no WebGL or CDN required).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
function section(start,end){return script.slice(script.indexOf(start),script.indexOf(end,script.indexOf(start)));}
test('kills never level weapons; only the selected wave card advances a weapon',()=>{
  const P={},G={wave:1,kills:0},nodes={},rings=[];
  const ctx=vm.createContext({P,G,state:'play',SK:{sword:{name:'연발사격',mile:{},color:'#ffd23a'},fire:{name:'열화장',mile:{},color:'#ffaa00'}},$:id=>nodes[id]??={style:{setProperty(){}},classList:{remove(){}}},startWave(){},setTimeout(){},clearTimeout(){},sfx(){},scene:{remove(){}},burst(){},floatText(){},fxRing(...args){rings.push(args)},ET:{grunt:{eye:1}},dropOrb(){}});
  vm.runInContext(section('function resetPlayer','let enemies=')+section('function resolveHit(','function dropOrb(')+section('const ITEMS=','let curChoices=')+section('function choose(',"$('rerollBtn').onclick")+section('let noticeTimer;','/* ================= 웨이브'),ctx);
  ctx.resetPlayer();P.crit=0;
  for(let i=0;i<50;i++){const e={type:'grunt',armor:0,hp:1,mesh:{scale:{y:1}},mat:{dispose(){}}};ctx.hurt(e,'sword',1);ctx.hurt(e,'sword',1);}
  assert.equal(G.kills,50);assert.equal(P.skills.sword,1);assert.equal(rings.length,0);
  ctx.curChoices=ctx.buildChoices();const i=ctx.curChoices.findIndex(c=>c.kind==='skill'&&c.id==='sword');assert.notEqual(i,-1);
  ctx.choose(i);assert.equal(P.skills.sword,1);ctx.state='pick';ctx.choose(i);ctx.choose(i);
  assert.equal(P.skills.sword,2);assert.equal(G.wave,2);assert.equal(rings.length,1);assert.doesNotMatch(nodes.skills.innerHTML,/XP/);
  ctx.state='pick';ctx.curChoices=[{kind:'item',id:'vest',lv:0}];ctx.choose(0);assert.equal(P.skills.sword,2);assert.equal(P.items.vest,1);
  P.skills.sword=8;assert.ok(ctx.buildChoices().every(c=>c.id!=='sword'));
  ctx.resetPlayer();assert.equal(P.skills.sword,1);
});
test('laser intersects live enemies in beam order and rejects off-axis and out-of-range targets',()=>{
  const enemy=(x,z,dead=false)=>({x,z,dead,r:1});
  const near=enemy(6,0),far=enemy(26,0.5),enemies=[far,enemy(-5,0),enemy(4,2),enemy(4,0,true),near,enemy(45,0)];
  const ctx=vm.createContext({enemies,targetable:e=>!e.dead&&e!==far});vm.runInContext(section('function laserHits(','function roundExplosion('),ctx);
  const hits=ctx.laserHits(1,0,1,0,0.25,38);
  assert.equal(hits.length,1);assert.equal(hits[0].e,near);assert.equal(hits[0].d,3.75);
  assert.equal(ctx.laserHits(1,0,1,0,.25,3).length,0);
  ctx.targetable=e=>!e.dead;assert.equal(ctx.laserHits(1,0,1,0,.25,38)[1].e,far);
});
test('armor mitigates both normal and critical hits; item upgrades stack and reset per run',()=>{
  const P={},ctx=vm.createContext({P});vm.runInContext(section('function resetPlayer','let enemies=')+section('function resolveHit(','function hurt(')+section('const ITEMS=','function buildChoices'),ctx);
  ctx.resetPlayer();const enemy={armor:25,crit:.1,critDamage:1.5};
  assert.equal(ctx.resolveHit(100,P,enemy,.5).d,80);assert.equal(ctx.resolveHit(100,P,enemy,0).d,160);
  vm.runInContext('ITEMS.vest.fn();ITEMS.precision.fn();ITEMS.armor.fn()',ctx);
  assert.equal(P.armor,17);assert.equal(ctx.resolveHit(100,enemy,P,0).d,119);assert.equal(ctx.resolveHit(100,P,enemy,0).d,180);
  assert.equal(ctx.resolveHit(.1,enemy,P,.8).d,1);ctx.resetPlayer();assert.equal(P.armor,5);assert.equal(P.critDamage,2);
});
test('mobile diameter defines a player-centered circle independent of camera and travel direction',()=>{
  const P={x:7,z:-4},ctx=vm.createContext({P});vm.runInContext(section('const BASE_REACH=','const composer='),ctx);
  const r=vm.runInContext('BASE_REACH',ctx);assert.ok(r>13&&r<14);
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.25]){const dx=Math.cos(angle),dz=Math.sin(angle);
    assert.ok(ctx.inRange(P.x+dx*r,P.z+dz*r));assert.ok(!ctx.inRange(P.x+dx*(r+.01),P.z+dz*(r+.01)));
    assert.ok(Math.abs(ctx.circleReach(P.x+dx*2,P.z+dz*2,dx*55,dz*55,1)-(r-2)/55)<1e-7);
  }
  P.x+=20;assert.equal(ctx.inRange(7,-4),false);assert.equal(ctx.circleReach(P.x,P.z,1,0,4),4);
  assert.ok(ctx.skillReach('fire',3)>r);assert.equal(ctx.skillReach('sword',8),r);
});
test('focus strands start at both arm cannons and converge on the centerline',()=>{
  const mesh=()=>({
    position:{copy(v){Object.assign(this,v);}},
    rotation:{set(x,y,z){Object.assign(this,{x,y,z});}},
    scale:{set(x,y,z){Object.assign(this,{x,y,z});},setScalar(){}},
  });
  const cannons=[{beamOrigin:{x:-.2,y:.08,z:-.87}},{beamOrigin:{x:-.2,y:-.08,z:.87}}];
  const filaments=[mesh(),mesh()],core=mesh(),impactCrown=mesh(),waveFronts=Array.from({length:4},mesh);
  const ctx=vm.createContext({G:{time:0},filaments,core,impactCrown,waveFronts,sheath:mesh(),corona:mesh(),flare:mesh()});
  vm.runInContext(section('function laserWidth(','function showFireMode('),ctx);
  for(let lv=2;lv<=8;lv++)assert.ok(ctx.laserWidth(lv,1)>ctx.laserWidth(lv-1,1));
  ctx.drawFocus(10,1,0,false,cannons);const open=core.position.x;
  ctx.drawFocus(10,1,.32,false,cannons);
  assert.ok(core.position.x<open);
  assert.equal(core.position.x+core.scale.x,10);
  for(const [i,{position,rotation,scale}] of filaments.entries()){
    assert.equal(position.z,cannons[i].beamOrigin.z);
    assert.equal(position.y,cannons[i].beamOrigin.y);
    assert.ok(Math.abs(position.z-Math.sin(rotation.y)*Math.cos(rotation.z)*scale.x)<1e-9);
    assert.ok(Math.abs(position.y+Math.sin(rotation.z)*scale.x)<1e-9);
  }
  assert.equal(impactCrown.visible,false);const x=waveFronts[0].position.x;
  ctx.drawFocus(10,1,.4,true,cannons);assert.equal(impactCrown.visible,true);assert.equal(impactCrown.position.x,10);
  assert.ok(waveFronts[0].position.x>x);
});
