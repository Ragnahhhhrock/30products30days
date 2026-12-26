const http=require('http'),fs=require('fs'),path=require('path'),pp=require('puppeteer-core');
const ROOT='/home/user/ragnahhhhrock/30products30days/worker/kestrelstrike/public';
const rep=(s,a,b)=>{if(!s.includes(a))throw new Error('patch missing: '+a);return s.replace(a,()=>b)};
function page(){let s=fs.readFileSync(ROOT+'/index.html','utf8');
 s=s.replace(/<link href="https:\/\/fonts.googleapis[^>]*>/,'<link href="/__fonts/fonts.css" rel="stylesheet">').replace(/<img src="https:\/\/sea\.[^>]*>/,'').replace('https://30products30days.com/brand/logos/launch-badge.svg','/icons/icon.svg');
 s=rep(s,'let last=performance.now(), clock=0;','let last=performance.now(), clock=0;window.__e=src=>eval(src);');
 // drawing can be skipped, and never disturbs the game's random numbers
 s=rep(s,'  renderer.setRenderTarget(rt); renderer.render(scene,camera);\n','  if(window.__skip){scene.updateMatrixWorld();camera.updateMatrixWorld();return;}const rs_=__rng.get();const c3_=window.__pre3?__pre3():null;\n  renderer.setRenderTarget(rt); renderer.render(scene,camera);\n');
 s=rep(s,'renderer.setRenderTarget(null); renderer.render(pScene,pCam);\n}','renderer.setRenderTarget(null); renderer.render(pScene,pCam);if(window.__grab)window.__img=canvas.toDataURL("image/jpeg",.94);if(window.__post3)__post3(c3_);__rng.set(rs_);\n}');
 s=rep(s,'this.r.render(this.sc,this.cam);','if(!window.__skip){const rs_=__rng.get();this.r.render(this.sc,this.cam);__rng.set(rs_);}else this.sc.updateMatrixWorld();');
 if(process.env.PRMAX)s=rep(s,'devicePixelRatio||1,1.5)','devicePixelRatio||1,'+process.env.PRMAX+')');
 return s;}
const MT={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg'};
exports.open=async(W=1280,H=720,seed=1,dsf=1)=>{
 const html=page();
 const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];
  if(u==='/'){r.setHeader('content-type','text/html');return r.end(html);}
  if(u.startsWith('/api')){r.setHeader('content-type','application/json');return r.end(u.includes('scores')?'{"scores":[]}':'{}');}
  const f=u.startsWith('/__fonts/')?__dirname+'/fonts/'+path.basename(u):path.join(ROOT,path.normalize(u));
  try{const b=fs.readFileSync(f);r.setHeader('content-type',MT[path.extname(f)]||'application/octet-stream');r.end(b);}catch(e){r.statusCode=404;r.end();}});
 await new Promise(k=>srv.listen(0,'127.0.0.1',k));const base='http://127.0.0.1:'+srv.address().port+'/';
 const b=await pp.launch({executablePath:process.env.CB||'/usr/bin/google-chrome',headless:process.env.HL||true,args:['--no-sandbox','--mute-audio','--hide-scrollbars','--force-color-profile=srgb']});
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('PAGEERR',e.message,(e.stack||'').slice(0,300))});
 p.on('console',m=>{if(m.type()==='error'&&!/ERR_|404/.test(m.text()))console.log('CON',m.text().slice(0,300))});
 await p.setRequestInterception(true);p.on('request',q=>q.url().startsWith(base)||/^(data|blob):/.test(q.url())?q.continue():q.abort());
 await p.setViewport({width:W,height:H,deviceScaleFactor:dsf});await p.evaluateOnNewDocument(fs.readFileSync(__dirname+'/inject.js','utf8'));
 await p.goto(base,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready.then(()=>1));await new Promise(k=>setTimeout(k,800));
 await p.evaluate((bot,seed)=>{window.__skip=true;__e(bot);__rng.set(seed*7919);
  __e(`{const h=hurt;hurt=function(n){const s0=P.shield,k=h(n);if(k)EV('hit',{n,sh:!!s0,lives:P.lives,why:__RP.why,sec:curSec,m:P.lvl,by:n===20?'terrain':n===25?'solid':n===14?'missile':n===100?'ram/laser':n===12?'flak':n===10?'frag':'shot'});return k;};
   const bd=bossDown;bossDown=function(){EV('bossdown',{b:BOSSES[boss.b].name,passes:boss.passes+1});return bd();};const be=bossEscape;bossEscape=function(){EV('escape',{b:BOSSES[boss.b].name});return be();};
   const go=gameOver;gameOver=function(a,b){EV('over',{a,b});return go(a,b);};}`);
  window.__ev=[];window.__f=0;window.EV=(k,o)=>__ev.push(Object.assign({f:__f,k},o));},fs.readFileSync(__dirname+'/bot.js','utf8'),seed);
 // one scripted flight: title screen for 9 s, then Launch; the bot flies the rest
 await p.evaluate(()=>{let ls='';const TITLE=270;
  window.tick=(anim)=>{__f++;if(__f===TITLE){__e(`$('start').click()`);EV('launch');}
   if(__e('P.lvl===TRN+9&&!!P.land'))window.__hold=1;if(__f>TITLE)window.__pre=()=>__e('window.__bot()');__step(1000/30,anim);
   const s=__e(`state+'|'+P.lvl+'|'+(P.land?'land-'+P.land.ph:P.home?'home':curSec)`);if(s!==ls){ls=s;EV('sec',{s});}
   return __f===TITLE;};});
 const zz=ms=>new Promise(k=>setTimeout(k,ms));const waitAudio=async()=>{for(let i=0;i<600;i++){if(await p.evaluate(()=>(window.__dec||[]).length)>=1){await zz(150);return;}await zz(50);}throw new Error('audio never decoded');};
 return{p,b,errs,waitAudio,done:async()=>{await b.close();srv.close();}};};
