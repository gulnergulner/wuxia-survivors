// Run with: node --test weapon-xp.test.cjs (no WebGL or CDN required).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
function section(start,end){return script.slice(script.indexOf(start),script.indexOf(end,script.indexOf(start)));}
test('combat XP credits the finishing weapon once; overflow, max, cleanup and restart',()=>{
  const P={},G={kills:0},nodes={},rings=[];
  const ctx=vm.createContext({P,G,state:'play',SK:{sword:{name:'연발사격',mile:{},color:'#ffd23a'},fire:{name:'열화장',mile:{},color:'#ffaa00'}},$:id=>nodes[id]??={style:{setProperty(){}}},setTimeout(){},clearTimeout(){},sfx(){},scene:{remove(){}},burst(){},floatText(){},fxRing(...args){rings.push(args)},ET:{grunt:{eye:1}},dropOrb(){}});
  vm.runInContext(section('function resetPlayer','let enemies=')+section('function resolveHit(','function dropOrb(')+section('const xpNeeded=','/* ================= 웨이브'),ctx);
  ctx.resetPlayer();P.skills.fire=1;P.crit=0;
  const enemy=()=>({type:'grunt',armor:0,hp:2,mesh:{scale:{y:1}},mat:{dispose(){}}});
  const e=enemy();ctx.hurt(e,'sword',1);ctx.hurt(e,'fire',1);ctx.hurt(e,'fire',1);
  assert.equal(P.weaponXp.fire,1);assert.equal(P.weaponXp.sword,undefined);assert.equal(G.kills,1);
  ctx.kill(enemy(),true,'sword');assert.equal(P.weaponXp.sword,undefined);
  ctx.earnWeaponXp('sword',16);assert.equal(P.skills.sword,3);assert.equal(P.weaponXp.sword,1);assert.equal(rings.length,1);assert.match(nodes.skills.innerHTML,/XP 1\/15/);
  ctx.earnWeaponXp('sword',999);ctx.earnWeaponXp('sword',5);assert.equal(P.skills.sword,8);assert.equal(P.weaponXp.sword,0);assert.match(nodes.skills.innerHTML,/MAX/);
  ctx.resetPlayer();assert.equal(P.skills.sword,1);assert.equal(Object.keys(P.weaponXp).length,0);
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
test('viewport limits acquisition and each shot direction without extending shorter ranges',()=>{
  const planes=[[1,0,0,5],[-1,0,0,5],[0,0,1,12],[0,0,-1,12]].map(([x,y,z,constant])=>({normal:{x,y,z},constant}));
  const visible={x:0,z:10},hidden={x:6,z:0};const ctx=vm.createContext({attackView:{planes},enemies:[hidden,visible],P:{x:0,z:0}});
  vm.runInContext(section('function inView(','const composer=')+section('function nearestList(','const cdOf='),ctx);
  assert.equal(ctx.nearestList(1,38)[0],visible);assert.equal(ctx.viewReach(2,0,0,1,0,38),3);assert.equal(ctx.viewReach(0,0,0,0,1,8),8);assert.equal(ctx.inView(5,0),true);assert.equal(ctx.inView(5.01,0),false);
  planes[1].constant=15;assert.equal(ctx.nearestList(1,38)[0],hidden);
});