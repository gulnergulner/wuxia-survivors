const {test}=require('node:test');
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const source=html.slice(html.indexOf('let audio=null'),html.indexOf('/* ================= 렌더러'));
test('blocked audio can retry; an interrupted context resumes but muted audio stays muted',async()=>{
  const button={setAttribute(){}},listeners={},event={target:{closest:()=>null}};
  let ac,blocked=true;
  class AudioContext{
    constructor(){ac=this;this.state='suspended';}
    createGain(){return {gain:{},connect(){}};}
    async resume(){if(blocked)throw Error('blocked');this.state='running';}
  }
  const env={window:{AudioContext},navigator:{},$:()=>button,document:{addEventListener(){}},addEventListener:(k,fn)=>listeners[k]=fn};
  vm.runInNewContext(source,env);
  assert.equal(await env.unlockSound(),false);assert.equal(button.textContent,'효과음 재생하기');
  blocked=false;listeners.pointerup(event);await new Promise(setImmediate);assert.equal(button.textContent,'효과음 켬');
  ac.state='suspended';ac.onstatechange();listeners.keydown(event);await new Promise(setImmediate);assert.equal(ac.state,'running');
  await button.onclick();ac.state='suspended';listeners.pointerup(event);await new Promise(setImmediate);assert.equal(button.textContent,'효과음 끔');assert.equal(ac.state,'suspended');
});
