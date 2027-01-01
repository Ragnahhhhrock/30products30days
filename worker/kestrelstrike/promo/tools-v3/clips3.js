// node clips2.js seed dsf every outdir : draws the clips for one seed from cliplist.json with a promo camera (closer, no HUD)
const {open}=require('./lib'),fs=require('fs');(async()=>{const [,,seed,dsf,every,out]=process.argv;const L=JSON.parse(fs.readFileSync(process.env.CL||'cliplist.json')).filter(c=>c.s==seed).sort((a,b)=>a.a-b.a);
const {p,done,waitAudio}=await open(720,1280,+seed,+dsf);const cp=JSON.parse(fs.readFileSync(`simp/${seed}.json`)).cp;let f=0,bad=0;
await p.evaluate(()=>__e(`window.__cam=null;window.__pre3=()=>{const C=__cam;if(!C)return null;const s=[camera.zoom,camera.left,camera.right,camera.top,camera.bottom];
 if(state==='replay'){return s.concat([TGT.map(g=>g.visible)]);}
 const j=P.pos.clone().project(camera);let fx=j.x+(C.dx??.22)*DIRf(),fy=j.y+(C.dy??.08)*DIRf();if(C.boss&&boss){const b=boss.g.position.clone().project(camera);const k=C.boss;fx=j.x+(b.x-j.x)*k;fy=j.y+(b.y-j.y)*k;}
 fx+=C.ox||0;fy+=C.oy||0;fx=clamp(fx,-1.4,1.4);fy=clamp(fy,-.8,.8);if(!C.f)C.f=[fx,fy];C.f[0]+=(fx-C.f[0])*.12;C.f[1]+=(fy-C.f[1])*.12;
 const hw=(camera.right-camera.left)/2/camera.zoom,hh=(camera.top-camera.bottom)/2/camera.zoom,ox=C.f[0]*hw*camera.zoom,oy=C.f[1]*hh*camera.zoom;
 const z=C.z;camera.left=camera.left/z+ox;camera.right=camera.right/z+ox;camera.top=camera.top/z+oy;camera.bottom=camera.bottom/z+oy;camera.updateProjectionMatrix();
 const pj=q=>{const w=q.clone().project(camera);return[+((w.x+1)/2).toFixed(4),+((1-w.y)/2).toFixed(4)]};window.__pp={j:pj(P.pos),b:boss&&!boss.dead?pj(boss.g.position):0,e:enemies.filter(e=>!e.dead).map((e,i)=>[e.id||(e.id=window.__eid=(window.__eid||0)+1),e.type,...pj(e.pos)]).filter(q=>q[2]>0&&q[2]<1&&q[3]>0&&q[3]<1),p:pickups.map(k=>[k.t,...pj(k.m.position)])};
 const v=TGT.map(g=>g.visible);const bv=bubble.visible;if(!C.sh)bubble.visible=false;if(!C.tg)for(const g of TGT)g.visible=false;return s.concat([v,bv]);};
 window.__post3=s=>{if(!s)return;[camera.zoom,camera.left,camera.right,camera.top,camera.bottom]=s;TGT.forEach((g,i)=>{if(i<s[5].length)g.visible=s[5][i]});if(s.length>6)bubble.visible=s[6];camera.updateProjectionMatrix();};`));
const to=async n=>{while(f<n){const k=Math.min(n-f,500-(f%500));const r=await p.evaluate(k=>{for(let i=0;i<k;i++)if(tick(false))return[i+1,1];return[k,0]},k);f+=r[0];if(r[1])await waitAudio();if(f%500===0){const c=await p.evaluate(()=>__rng.get()+'|'+__e('P.pos.x'));if(cp[f]&&cp[f]!==c)bad++;}}};
for(const c of L){const d=`${out}/${c.n}`;fs.mkdirSync(d,{recursive:true});if(f>c.a){console.log('overlap',c.n);continue;}await to(c.a);const POS={};await p.evaluate(c=>{window.__cam=Object.assign({},c)},c);
 while(f<c.a+c.l){const n=f-c.a,want=n%every===0;f++;
  const r=await p.evaluate((w)=>{window.__skip=!w;window.__grab=w;tick(false);window.__skip=true;const g=window.__img;window.__img=null;return[g,w?window.__pp:0]},want);
  if(want){POS[n]=r[1];fs.writeFileSync(`${d}/${String(n).padStart(4,'0')}.jpg`,Buffer.from(r[0].split(',')[1],'base64'));}}
 await p.evaluate(()=>{window.__cam=null});fs.writeFileSync(d+'/pos.json',JSON.stringify(POS));}
console.log(seed,'done',f,'diverged',bad);await done();})().catch(e=>{console.error(e);process.exit(1)});
