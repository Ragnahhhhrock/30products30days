const pp=require('puppeteer-core'),fs=require('fs'),http=require('http');(async()=>{
const L=JSON.parse(fs.readFileSync(process.argv[2])),OFF=1+2/30,DUR=+process.argv[3],out=process.argv[4];
const N={},par={},find=x=>par[x]===x?x:(par[x]=find(par[x]));
for(const o of L)if(o[0]==='n'){N[o[1]]={k:o[2],id:o[1],ops:[],c:[]};par[o[1]]=o[1];}
for(const o of L){if(o[0]==='n'||o[0]==='x')continue;const n=N[o[1]];if(o[0]==='c'){n.c.push(o[2]);const d=Array.isArray(o[2])?o[2][0]:o[2];if(d)par[find(o[1])]=find(d);}else n.ops.push(o);}
const G={};for(const i in N){const r=find(+i);(G[r]=G[r]||[]).push(N[i]);}
const long=[],shot=[];let skipped=0;for(const g of Object.values(G)){let s=1e9,e=0,lg=false,blank=false;for(const n of g){const st=n.ops.find(o=>o[0]==='s'),en=n.ops.find(o=>o[0]==='e'),b=n.ops.find(o=>o[0]==='b');if(b&&b[2]==='blank')blank=true;if(!st)continue;s=Math.min(s,st[2]);if(en)e=Math.max(e,en[2]);else if(n.ops.some(o=>o[0]==='l')||n.k==='Oscillator')lg=true;else e=Math.max(e,st[2]+8);}
 if(blank||s>1e8){skipped++;continue;}(lg?long:shot).push({s,e,g});}
console.log('long',long.length,'shots',shot.length,'skipped',skipped,'suspends',L.filter(o=>o[0]==='x').length,'maxlen',Math.max(...shot.map(x=>x.e-x.s)));
const R='/home/user/ragnahhhhrock/30products30days/worker/kestrelstrike/public/audio/';
const srv=http.createServer((q,r)=>{if(q.url.endsWith('.mp3'))return r.end(fs.readFileSync(R+q.url.split('/').pop()));r.setHeader('content-type','text/html');r.end('<p>');});await new Promise(k=>srv.listen(0,k));
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],protocolTimeout:600000});const p=await b.newPage();await p.goto('http://localhost:'+srv.address().port+'/');
await p.evaluate(async()=>{const d=new OfflineAudioContext(2,44100,44100);window.B={};for(const k of[])B[k]=await d.decodeAudioData(await(await fetch('/'+k+'.mp3')).arrayBuffer());
 const n=B.noise=new AudioBuffer({length:44100,sampleRate:44100,numberOfChannels:1}),c=n.getChannelData(0);for(let i=0;i<44100;i++)c[i]=Math.random()*2-1;
 window.render=async(gs,t0,dur)=>{const x=new OfflineAudioContext(2,Math.ceil(dur*44100),44100),M={0:x.destination};const q=t=>Math.max(0,t-t0);
  for(const g of gs)for(const n of g)M[n.id]=x['create'+n.k]();
  for(const g of gs)for(const n of g){const m=M[n.id];for(const d of n.c)m.connect(Array.isArray(d)?M[d[0]][d[1]]:M[d]);
   for(const o of n.ops){if(o[0]==='t')m.type=o[2];else if(o[0]==='b')m.buffer=B[o[2]];else if(o[0]==='l')m.loop=o[2];else if(o[0]==='s')m.start(q(o[2]));else if(o[0]==='e')m.stop(q(o[2]));
    else if(o[0]==='p'){const a=m[o[2]];if(o[3]==='setTargetAtTime')a.setTargetAtTime(o[4],q(o[5]),o[6]);else if(o[3]==='setValueAtTime'&&q(o[5])<=0)a.value=o[4],a.setValueAtTime(o[4],0);else a[o[3]](o[4],q(o[5]));}}}
  const r=await x.startRendering();const l=r.getChannelData(0),h=r.getChannelData(1),z=new Float32Array(l.length*2);for(let i=0;i<l.length;i++){z[2*i]=l[i];z[2*i+1]=h[i];}
  window.Z=new Uint8Array(z.buffer);return Z.length;};
 window.part=(a,n)=>{const u=Z.subarray(a,a+n);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);};});
const seed=process.argv[5];for(const c of JSON.parse(fs.readFileSync(process.env.CL||'cliplist.json')).filter(c=>c.s==seed)){const t0=1+(c.a+1)/30,d=c.l/30+1.2;const gs=shot.filter(s=>s.s>=t0-.25&&s.s<t0+c.l/30+.3);
 const len=await p.evaluate((g,t,d)=>render(g,t,d),gs.map(s=>s.g),t0,d);const b0=[];for(let a=0;a<len;a+=12e6)b0.push(Buffer.from(await p.evaluate(a=>part(a,12e6),a),'base64'));fs.writeFileSync('sfx/'+c.n+'.f32',Buffer.concat(b0));}
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});