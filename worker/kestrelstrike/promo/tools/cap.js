// usage: node cap.js <scene> <w|p> <outdir>
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const [,, sceneName, orient, outDir] = process.argv;
const W = orient === 'p' ? 720 : 1280, H = orient === 'p' ? 1280 : 720;
fs.mkdirSync(outDir, { recursive: true });

const VT = `(()=>{let vt=1000;const q=[];let tid=1;const tm=[];
performance.now=()=>vt;const D0=Date.now();Date.now=()=>D0+vt;
window.requestAnimationFrame=cb=>{q.push(cb);return tid++};window.cancelAnimationFrame=()=>{};
window.setTimeout=(f,ms,...a)=>{const id=tid++;tm.push({id,t:vt+(+ms||0),f,a});return id};
window.clearTimeout=id=>{const i=tm.findIndex(x=>x.id===id);if(i>=0)tm.splice(i,1)};
window.setInterval=()=>0;
try{localStorage.setItem('kestrel-trained','1');localStorage.setItem('kestrel-brdown','1');}catch(e){}
window.__step=(dt)=>{vt+=dt*1000;
 tm.sort((a,b)=>a.t-b.t);let g=0;while(tm.length&&tm[0].t<=vt&&g++<500){const x=tm.shift();try{typeof x.f==='function'&&x.f(...x.a)}catch(e){console.log('ERR',e.message)}}
 if(window.__pre)try{window.__pre()}catch(e){console.log('ERRpre',e.message)}
 const c=q.splice(0);for(const f of c){try{f(vt)}catch(e){console.log('ERR',e.message)}}
 for(const a of document.getAnimations()){if(a.playState==='finished')continue;if(!a.__v){a.__v=1;a.pause();a.currentTime=0;}
  const e=a.effect.getComputedTiming().endTime;const n=(a.currentTime||0)+dt*1000;if(isFinite(e)&&n>=e)a.finish();else a.currentTime=n;}
};})();`;

// autopilot, evaluated inside the game's block scope
const BOT = `window.__god=1;
hurt=function(){return false};
window.__aim=1;
window.bot=function(){
 if(state!=='play'||P.land||P.turn){touch.x=0;touch.y=0;keys.f=false;return;}
 const D=DIRf(),z=P.pos.z;
 let tx=cx(z-30*D);const gnd=(x,zz)=>Math.max(height(x,zz),bossTop?bossTop(x,zz):0);
 let ty=Math.max(gnd(P.pos.x,z-30*D),gnd(tx,z-15*D),gnd(P.pos.x,z-8*D))+(window.__alt||7);
 let ob=null;
 for(const o of obstacles){const dz=(z-o.z)*D;if(dz<-1||dz>75)continue;if(o.type==='bridge'&&o.broken)continue;if(!ob||dz<ob.dz)ob={o,dz};}
 let busy=false;
 if(ob){const o=ob.o;
  if(o.type==='gate'){tx=o.gx;ty=o.gy;busy=true;}
  else if(o.type==='bridge'){const g=gnd(P.pos.x,o.z);ty=(o.y-3.4>g+2.2)?o.y-3.4:o.y+3.8;busy=ob.dz<40;}
  else if(Math.abs(P.pos.x-o.x)<o.r+7){tx=o.x+Math.sign(P.pos.x-o.x||1)*(o.r+9);busy=true;}}
 keys.f=false;
 if(window.__aim&&!busy){let best=null;
  for(const e of enemies){if(e.dead||e.type==='emsl')continue;const dz=(z-e.pos.z)*D;if(dz<6||dz>110)continue;
   if(e.crit&&!vuln(e,D,'b'))continue;
   const s=dz+Math.abs(e.pos.x-P.pos.x)*1.5;if(!best||s<best.s)best={e,s,dz};}
  if(best){const e=best.e;tx=e.pos.x;
   if(e.air){keys.f=Math.abs(e.pos.x-P.pos.x)<6;ty=Math.max(ty,Math.min(e.pos.y,CEIL-2));}
  }
  if(typeof ret!=='undefined'&&ret.visible){const r=ret.position;let hit=false;
   for(const e of enemies)if(!e.dead&&(!e.air||(e.crit&&vuln(e,D,'b')))&&(e.pos.x-r.x)**2+(e.pos.z-r.z)**2<(e.r+4)**2)hit=true;
   for(const o of obstacles)if(o.weak&&!o.broken&&Math.abs(r.z-o.z)<6&&o.kps.some(k=>Math.abs(r.x-k.x)<4))hit=true;
   if(hit){press.b=true;}
   for(const o of obstacles)if(o.weak&&!o.broken){const dz=(z-o.z)*D;if(dz>20&&dz<140){const k=o.kps[0];tx=k.x;}}
  }
  P.bmb=Math.max(P.bmb,3);
 }
 if(window.__fire)keys.f=true;
 touch.x=Math.max(-1,Math.min(1,(tx-P.pos.x)/5))*D;
 touch.y=Math.max(-1,Math.min(1,(Math.min(ty,CEIL-1)-P.pos.y)/2.5));
};
window.__pre=()=>window.bot&&window.bot();`;

(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const page = await b.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1.5 });
  await page.setRequestInterception(true);
  page.on('request', r => r.url().startsWith('http://localhost:8080/') ? r.continue() : r.abort());
  page.on('console', m => { const t = m.text(); if (/ERR|LOG/.test(t)) console.log(t); });
  page.on('pageerror', e => console.log('PAGEERR', e.message));
  await page.evaluateOnNewDocument(VT);
  await page.goto('http://localhost:8080/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const E = s => page.evaluate(s => window.__e(s), s);
  const step = (dt) => page.evaluate(dt => window.__step(dt), dt);
  let fn = 0; const POS = {};
  const shot = async () => { await page.screenshot({ path: `${outDir}/${String(fn++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 90 }); };
  const S = {
    E, step,
    async ff(sec, cond) { await page.evaluate(() => window.__skipR = 1); for (let t = 0; t < sec; t += .05) { await step(.05); if (cond && await E(cond)) break; } await page.evaluate(() => window.__skipR = 0); await step(1 / 30); },
    async rec(sec, cond) { const t0 = Date.now(); const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { await step(1 / 30); POS[fn] = await E(`(()=>{const v=P.pos.clone().project(camera);return [+v.x.toFixed(3),+v.y.toFixed(3),state]})()`); await shot(); fs.writeFileSync(`${outDir}/pos.json`, JSON.stringify(POS)); if (cond && await E(cond)) break; } console.log(`rec ${n} frames ${(Date.now() - t0) / n | 0}ms/f`); },
    async info() { return E(`JSON.stringify({st:state,sec:curSec,lvl:P.lvl,z:Math.round(P.pos.z),y:+P.pos.y.toFixed(1),dist:Math.round(P.dist),en:enemies.filter(e=>!e.dead).length,boss:!!boss,bd:boss&&boss.dead,land:!!P.land,pts:P.pts})`); },
    async play(m) { await E(`start();` + (m ? `M0=${m};reset();state='play';stageStart(M0);` : '')); await E(BOT); },
    BOT,
  };
  const scene = require('./scenes.js')[sceneName];
  try { await scene(S); } catch (e) { console.log('SCENE ERR', e); }
  console.log('final', await S.info(), 'frames', fn);
  await b.close();
})();
