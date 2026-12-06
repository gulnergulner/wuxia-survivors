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
test('weapon reach is 50 percent longer and independent of camera and travel direction',()=>{
  const P={x:7,z:-4},ctx=vm.createContext({P});vm.runInContext(section('const REACH_MULTIPLIER=','const composer='),ctx);
  const r=vm.runInContext('BASE_REACH',ctx),originalReach=Math.hypot(63,16)*Math.tan(24*Math.PI/180)*390/844;
  assert.ok(Math.abs(r/originalReach-1.5)<1e-9);
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.25]){const dx=Math.cos(angle),dz=Math.sin(angle);
    assert.ok(ctx.inRange(P.x+dx*r,P.z+dz*r));assert.ok(!ctx.inRange(P.x+dx*(r+.01),P.z+dz*(r+.01)));
    assert.ok(Math.abs(ctx.circleReach(P.x+dx*2,P.z+dz*2,dx*55,dz*55,1)-(r-2)/55)<1e-7);
  }
  P.x+=25;assert.equal(ctx.inRange(7,-4),false);assert.equal(ctx.circleReach(P.x,P.z,1,0,4),4);
  assert.ok(ctx.skillReach('fire',3)>r);assert.equal(ctx.skillReach('sword',8),r);
});
test('both laser lanes keep their muzzle origin and share a parallel firing direction',()=>{
  const mesh=()=>({position:{copy(v){Object.assign(this,v);}},rotation:{},scale:{set(x,y,z){Object.assign(this,{x,y,z});},setScalar(){}}});
  const lane=()=>({group:mesh(),sheath:mesh(),core:mesh(),halo:mesh(),flare:mesh(),waveFronts:Array.from({length:3},mesh)});
  const left=lane(),right=lane(),leftMuzzle={x:5,y:2,z:-1},rightMuzzle={x:5,y:1.8,z:1};
  const ctx=vm.createContext({G:{time:0},faceDir:(m,x,z)=>{m.rotation.y=-Math.atan2(z,x);}});
  vm.runInContext(section('function laserWidth(','function showFireMode('),ctx);
  for(let lv=2;lv<=8;lv++)assert.ok(ctx.laserWidth(lv,1)>ctx.laserWidth(lv-1,1));
  ctx.drawLaser(left,leftMuzzle,1,0,4,1,.2,true);
  ctx.drawLaser(right,rightMuzzle,1,0,10,1,.2,false);
  assert.equal(left.group.position.z,-1);
  assert.equal(right.group.position.z,1);
  assert.equal(left.group.rotation.y,right.group.rotation.y);
  assert.equal(left.core.scale.x,4);
  assert.equal(right.core.scale.x,10);
  assert.equal(left.flare.visible,true);
  assert.equal(right.flare.visible,false);
});

test('laser armor penetration improves hits against armored targets',()=>{
  const P={dmg:1,crit:0},ctx=vm.createContext({P,floatText(){},sfx(){}});
  vm.runInContext(section('function resolveHit(','function kill('),ctx);
  const enemy=armor=>({armor,hp:100,mesh:{scale:{y:1}}});
  const light=enemy(0),lightLaser=enemy(0),heavy=enemy(24),heavyLaser=enemy(24);
  ctx.hurt(light,'sword',20);ctx.hurt(lightLaser,'laser',20);
  ctx.hurt(heavy,'sword',20);ctx.hurt(heavyLaser,'laser',20);
  assert.equal(light.hp,lightLaser.hp);
  assert.ok(heavyLaser.hp<heavy.hp);
});

test('EMP clears nearby shots, returns up to ten to an enemy, and enforces recharge',()=>{
  const shot=x=>({x,z:0,vx:-12,vz:0,m:{position:{y:1.4}}});
  const nearby=Array.from({length:12},(_,i)=>shot(15-i/4)),far=shot(15.1);
  const scout={x:14.5,z:0},boss={x:4,z:0,boss:true},outside={x:15.1,z:0};
  const removed=[],hit=[],projs=[],messages=[];
  const button={lastElementChild:{textContent:'준비 · Space'},setAttribute(k,v){this[k]=v;}};
  const Mesh=class {position={set(x,y,z){Object.assign(this,{x,y,z});}};scale={setScalar(){}};};
  const ctx=vm.createContext({
    state:'pause',P:{x:0,z:0,empCooldown:0},G:{wave:3,shake:0},ebul:[...nearby,far],enemies:[scout,boss,outside],
    inRange:(x,z,r)=>x*x+z*z<=r*r,targetable:(e,r)=>!e.dead&&e.x*e.x+e.z*e.z<=r*r,
    $:()=>button,scene:{remove:m=>removed.push(m),add(){}},hurt:(e,source)=>hit.push([e,source]),
    THREE:{Mesh},gBullet:{},projs,nearestList:()=>[boss],floatText:(x,y,z,label)=>messages.push(label),
    sfx(){},fxRing(){},fxDisc(){},burst(){},shotMaterial(){},faceDir(){},
  });
  vm.runInContext(section('const REACH_MULTIPLIER=','const composer=')+section('const EMP_RADIUS=','function laserHits('),ctx);
  ctx.fireEmp();assert.equal(ctx.P.empCooldown,0);assert.equal(removed.length,0);
  ctx.state='play';ctx.fireEmp();ctx.fireEmp();
  assert.deepEqual(removed,nearby.map(b=>b.m));assert.equal(ctx.ebul.length,1);assert.equal(ctx.ebul[0],far);
  assert.equal(projs.length,10);assert.deepEqual(messages,['역류 10발']);
  assert.equal(projs[0].x,nearby[0].x);assert.equal(projs[0].m.position.y,1.4);
  assert.ok(projs.every(p=>p.vx<0&&Math.abs(p.vz)<1e-9&&p.source==='emp'));
  assert.deepEqual(hit,[[scout,'emp'],[boss,'emp']]);assert.ok(scout.empSlow>boss.empSlow);
  assert.equal(outside.empSlow,undefined);
  assert.equal(ctx.P.empCooldown,16);assert.equal(button['aria-disabled'],'true');
  ctx.P.empCooldown=0;ctx.syncEmpButton();assert.equal(button['aria-disabled'],'false');
  ctx.returnEmpShot(far);assert.ok(projs.at(-1).vx>0);
});

test('support weapons are offered in the first supply and use different targeting',()=>{
  const near={x:6,z:0},left={x:10,z:-5},crowd=[{x:0,z:12},{x:1,z:12},{x:2,z:12}];
  const P={x:0,z:0,cd:1,area:1,t:{},skills:{sword:1},items:{},hp:100,maxHp:100};
  const launches=[],drones=[],enemies=[near,left,...crowd];
  const ctx=vm.createContext({
    P,G:{time:0,wave:1},enemies,drones,TAU:2*Math.PI,ITEMS:{},sfx(){},
    launchSupportRound:(...args)=>launches.push(args),
    buildDrone:()=>({position:{set(x,y,z){Object.assign(this,{x,y,z});}},rotation:{}}),
    faceDir:(m,x,z)=>{m.rotation.y=-Math.atan2(z,x);},
    clamp:(x,min,max)=>Math.max(min,Math.min(max,x)),
  });
  vm.runInContext(section('const REACH_MULTIPLIER=','const composer=')+
    section('function nearestList(','// Both beams')+
    section('function nearestThreat(','function launchSupportRound(')+
    section('function steerMissile(','const palmGeo=')+
    section('function buildChoices(','let curChoices='),ctx);
  const choices=ctx.buildChoices();
  assert.equal(choices[0].id,'sword');
  assert.ok(choices.some(c=>['missile','drone','rocket'].includes(c.id)));
  vm.runInContext('SK.missile.update(3,.016); SK.drone.update(4,.016); SK.rocket.update(1,.016)',ctx);
  assert.deepEqual(launches.map(s=>s[0]),['missile','missile','drone','drone','rocket']);
  assert.equal(launches[0][7].target,near);assert.equal(launches[1][7].target,left);
  assert.equal(drones.length,2);assert.notEqual(launches[2][1],launches[3][1]);
  assert.equal(launches[4][4],Math.PI/2);assert.equal(launches[4][7].splash,3.2);
  const missile={x:0,z:0,vx:24,vz:0,turnRate:5,target:crowd[0],m:{rotation:{}}};
  ctx.steerMissile(missile,.05);
  assert.ok(missile.vz>0);assert.ok(Math.abs(Math.hypot(missile.vx,missile.vz)-24)<1e-9);
  missile.target.dead=true;ctx.steerMissile(missile,.05);assert.equal(missile.target,near);
});

test('siege hits charge the finisher and a full, in-range strike ends the siege',()=>{
  const P={x:0,z:0,dmg:1,crit:0},boss={x:0,z:-15,hp:1400,armor:0,dmg:18,beast:{kind:'horn',scale:5.8,attack:0xff6143,cycle:5.6}};
  const siege={boss,required:120,charge:0,integrity:100,attackIn:2,recover:0,warning:false,lane:1};boss.siege=siege;
  let inReach=true,cleared=0,defeatReason;
  const ctx=vm.createContext({
    state:'play',P,G:{siege,wave:1,shake:0},CITY_RELAY:{x:0,z:9},pg:{rotation:{}},
    inRange:()=>inReach,sfx(){},fxRing(){},fxBolt(){},fxPillar(){},siegeBeam(){},burst(){},damagePlayer(){},kaijuMuzzle:()=>({x:0,y:6,z:-13}),
    kill:(e,silent,source)=>{assert.equal(source,'strike');e.dead=true;},clearWave:()=>cleared++,
    gameOver:reason=>{defeatReason=reason;},
  });
  vm.runInContext(section('function resolveHit(','function kill(')+section('const KAIJU_WINDUP=','const BOSS_STANCES=')+
    section('function warnKaijuAttack(','function startWave('),ctx);
  ctx.hurt(boss,'sword',20);assert.equal(siege.charge,20);assert.equal(boss.hp,1400);
  ctx.updateSiege(.8);assert.equal(siege.warning,true);
  ctx.hurt(boss,'sword',20);assert.equal(siege.charge,60);
  ctx.fireStrike();assert.equal(cleared,0);
  ctx.updateSiege(1.3);assert.equal(siege.integrity,78);assert.equal(siege.warning,false);assert.equal(siege.lane,-1);assert.ok(siege.recover>0);
  ctx.hurt(boss,'sword',80);assert.equal(siege.charge,120);
  inReach=false;ctx.fireStrike();assert.equal(cleared,0);
  inReach=true;ctx.fireStrike();ctx.fireStrike();assert.equal(boss.hp,0);assert.equal(cleared,1);
  boss.dead=false;siege.integrity=22;siege.attackIn=.1;
  ctx.updateSiege(.2);assert.equal(siege.integrity,0);assert.match(defeatReason,/도시 방벽/);
});

test('heavy monsters keep planted feet fixed and transfer weight one footstep at a time',()=>{
  const legs=[{stanceX:.9,stanceZ:-1},{stanceX:.9,stanceZ:1},{stanceX:-1,stanceZ:-1},{stanceX:-1,stanceZ:1}];
  const gait={legs,order:[2,0,3,1],motion:{step:.37,gap:.14},next:0,untilStep:0,distance:0};
  const monster={x:0,z:0,gait,mesh:{scale:{x:6},rotation:{y:Math.PI-.06}}};
  const ctx=vm.createContext({});vm.runInContext(section('function turnDelta(','function solveBossKnee('),ctx);
  ctx.advanceBossFeet(monster,0);
  const landings=new Set();
  for(let i=0;i<54;i++){
    const previous=legs.map(leg=>({x:leg.x,z:leg.z,airborne:!!leg.step}));
    monster.x+=.11;monster.z+=.07;
    if(i===8)monster.mesh.rotation.y=-Math.PI+.06;
    ctx.advanceBossFeet(monster,.05);
    assert.ok(legs.filter(leg=>leg.step).length<=1);
    for(const [j,leg] of legs.entries()){
      if(!previous[j].airborne){assert.equal(leg.x,previous[j].x);assert.equal(leg.z,previous[j].z);}
      if(leg.landed)landings.add(j);
      if(leg.step)assert.ok(Math.abs(leg.step.turn)<=.12+1e-9);
    }
  }
  assert.equal(landings.size,4);
});

test('the siege campaign starts a distinct monster on every wave and ends in victory',()=>{
  const G={wave:1,kills:0},P={x:0,z:0,hp:100,maxHp:100};
  const names=[],hazards=[],overlays=[];
  const ctx=vm.createContext({
    P,G,state:'play',beam:{},cityRelay:{},enemies:[],ebul:[],projs:[],waves:[],drones:[],
    $:id=>({classList:{add:()=>overlays.push(id)}}),showFireMode(){},banner(){},sfx(){},
    fxRing(){},fxPillar(){},scene:{},setTimeout:fn=>fn(),saveBestWave(){},showPick(){overlays.push('pick');},
    spawnEnemy:(type,x,z)=>({type,x,z,mesh:{rotation:{}},beast:ctx.roster[G.wave-1]}),
  });
  vm.runInContext(section('const KAIJU=','function alien()')+
    section('function beginSiege(','function warnKaijuAttack(')+section('function startWave(','function banner(')+
    section('function clearWave(','/* ================= 적 투사체'),ctx);
  ctx.roster=vm.runInContext('KAIJU',ctx);
  for(let w=1;w<=ctx.roster.length;w++){
    G.wave=w;ctx.state='play';ctx.startWave();
    assert.equal(G.siege.boss.type,'boss');
    names.push(G.siege.boss.beast.name);hazards.push(G.siege.boss.beast.kind);
    G.siege.boss.dead=true;ctx.clearWave();
  }
  assert.equal(new Set(names).size,6);assert.equal(new Set(hazards).size,6);
  assert.deepEqual(overlays,['pick','pick','pick','pick','pick','victory']);
  assert.equal(ctx.state,'won');
});
