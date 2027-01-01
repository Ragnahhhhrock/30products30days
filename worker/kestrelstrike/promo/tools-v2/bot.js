// a pilot that plays by the rules: steers, shoots and bombs through the same inputs a player has
{const RP={ix:0,iy:0,ox:0,oy:0,n:0,vel:new Map(),shop:0,wv:0};window.__RP=RP;
const cl=clamp;
function bossSolid(){return boss&&!boss.dead?boss.g.userData.col:[]}
function goal(D){
  const z=P.pos.z,ws=wSec();let g=-9;for(const k of[4,10,18,28])g=Math.max(g,height(P.pos.x,z-k*D),solidTop(P.pos.x,z-k*D));
  let tx=cx(z-40*D)+Math.sin(clock*.45)*Math.min(12,cw(z)*.25),ty=cl(Math.max(g,0)+(isCbt(ws)?13:9),6,CEIL-2),why='fly',w=1;
  let ob=null,od=1e9;for(const o of obstacles){if(!(o.type==='gate'||(o.type==='bridge'&&!o.broken)))continue;const d=(z-o.z)*D;if(d>-1&&d<od&&d<170){od=d;ob=o;}}
  // targets
  const T=[];const cb=isCbt(ws)||P.amb>0;
  if(cb)for(const e of enemies){if(e.dead||e.type==='emsl')continue;const v=RP.vel.get(e)||{x:0,z:0,bx:0};const d=(z-e.pos.z)*D;
    if(e.air&&!e.crit){if(e.leave&&!e.esc||e.part)continue;if(d<14||d>120||WOK[ws]&&!WOK[ws].includes(0)&&!P.amb)continue;T.push({x:e.pos.x+v.x*d/200,d,s:d*.6+Math.abs(e.pos.x-P.pos.x)*1.6-(e.type==='gunship'||e.type==='halo'?25:0),e,air:1});}
    else{if(!(WOK[ws]||WOK.run).includes(2)||(e.type==='sub'&&e.pos.y<-1.6)||P.amb>0&&!isCbt(ws))continue;
      if(e.crit&&!vuln(e,D,'b'))continue;const y=P.pos.y-e.pos.y,ft=(-2+Math.sqrt(4+80*Math.max(0,y)))/40,lead=P.speed*.95*ft,dd=d-lead;if(dd<(e.crit?1:3)||dd>(e.crit?230:120))continue;
      const tt=dd/P.speed+ft,ex=e.pos.x+v.x*tt;const need=Math.abs(ex-P.pos.x)/34;if(!e.crit&&need>dd/P.speed+.15)continue;
      T.push({x:ex,d,s:e.crit?-1000+Math.abs(ex-P.pos.x)+(v.x?0:0):dd*.7+Math.abs(ex-P.pos.x)*1.2-(P.bmb>2?22:0)-e.score*.05,e});}}
  if(ob&&ob.type==='gate'&&od<130)return{x:ob.gx,y:ob.gy,w:3,why:'gate'};
  T.sort((a,b)=>a.s-b.s);let t=T[0];
  if(cb&&!P.amb&&t&&!t.e.crit)for(const o of obstacles)if(o.weak&&!o.broken){const d=(z-o.z)*D;if(d>30&&d<150&&P.bmb>0){const k=o.kps.slice().sort((a,b)=>Math.abs(a.x-P.pos.x)-Math.abs(b.x-P.pos.x))[0];if(Math.abs(k.x-P.pos.x)<d*.5){t={x:k.x,e:{},d};ty=Math.max(ty,o.y+6);why='br';}}}
  if(t){tx=t.x;why=why==='br'?'br':t.e.crit?'crit':t.air?'air':'gnd';w=2;if(t.air)ty=cl(Math.max(ty,t.e.pos.y-3),6,CEIL-2);if(t.e.crit){w=3;ty=cl(boss.g.position.y+(boss.b===6&&boss.tf>=1?19:13),10,CEIL-1);}}
  else if(curSec==='boss'&&boss&&!boss.dead){ty=cl(ty,14,CEIL-1);if(boss.b===7)tx=boss.g.position.x+boss.g.userData.cars[3].position.x;}
  for(const p of pickups||[]){const d=(z-p.m.position.z)*D;if(d>0&&d<110&&!(t&&t.e.crit&&t.d<110)){tx=p.m.position.x;w=2.4;why='pu';}}
  if(ob&&ob.type==='bridge'&&why!=='br'&&od<90){const lo=Math.max(height(P.pos.x,ob.z),height(P.pos.x,ob.z-8*D),height(P.pos.x,ob.z+8*D))+2.4,hi=ob.y-3;if(hi-lo>1.2&&!cb){ty=(lo+hi)/2;w=2;}else ty=Math.max(ty,Math.min(CEIL-.5,ob.y+4.5));}
  if(NK.on&&!NK.me)ty=CEIL-1;
  return{x:tx,y:ty,w,why};}
function plan(D){
  const G=goal(D),z=P.pos.z,H=1.7,ds=.085,sp=P.speed*D;RP.why=G.why;
  const near=obstacles.filter(o=>{const d=(z-o.z)*D;return d>-22&&d<P.speed*H+22;}),sh=eShots.filter(s=>!s.dead&&s.mesh.position.distanceTo(P.pos)<190);
  const air=enemies.filter(e=>!e.dead&&(e.air||e.base||e.type==='hangar'||e.type==='ctower')&&!e.part&&Math.abs(e.pos.z-z)<130);
  const las=enemies.filter(e=>!e.dead&&e.las&&(e.las.k||e.las.t<LZF(DF())+.25));
  const flds=[];for(const f of AF.concat(EB))if(f.base&&f.bld)for(const b of f.bld)flds.push(b);
  let best=null;
  for(const ax of[-1,-.5,0,.5,1,null])for(const ay of[-1,0,1,null]){
    let x=P.pos.x,y=P.pos.y,vx=P.vx,vy=P.vy,zz=z,c=0,hit=0;
    for(let t=ds;t<=H;t+=ds){const fr=t<.42;
      const gx=cl((G.x-x-vx*.12)/5,-1,1),gy=cl((G.y-y-vy*.1)/3.5,-1,1),ix=fr&&ax!==null?ax:gx,iy=fr&&ay!==null?ay:gy;
      const k=1-Math.exp(-ds*6);vx+=(ix*44-vx)*k;vy+=(iy*22-vy)*k;x+=vx*ds;y=cl(y+vy*ds,2.5,CEIL);const pz=zz;zz-=sp*ds;
      let h=0;const W=t<P.inv?.15:1;
      const g=height(x,zz);if(y<g+1.7)h=Math.max(h,1);else if(y<g+3)c+=4;
      for(const o of near){
        if(o.type==='spire'||o.type==='pylon'){const ox=o.type==='pylon'?o.c+Math.sin((clock+t)*o.f+o.ph)*o.amp:o.x,d=Math.hypot(x-ox,zz-o.z);if(d<o.r+2.6)h=Math.max(h,1);else if(d<o.r+5)c+=5;}
        else if(o.type==='tower'||o.type==='bld'){if(Math.abs(x-o.x)<o.hx+2.4&&Math.abs(zz-o.z)<o.hz+2.6&&y<o.h+1.2)h=1;}
        else if(o.type==='bridge'){if(!o.broken&&Math.abs(zz-o.z)<Math.abs(sp*ds)&&Math.abs(y-o.y)<2.9&&Math.abs(x-o.x)<o.hw)h=1;}
        else if(o.type==='gate'&&(pz-o.z)*(zz-o.z)<=0&&!(Math.abs(x-o.gx)<o.gw-1.2&&Math.abs(y-o.gy)<o.gh-.4))h=1.2;}
      for(const b of flds)if(Math.abs(x-b.x)<b.hx+2&&Math.abs(zz-b.z)<b.hz+2.5&&y<b.h+2)h=1;
      if(boss&&!boss.dead){const g0=boss.g.position,bv=RP.bv||{x:0,z:0};for(const[a,b,hx,hz,top]of bossSolid())if(Math.abs(x-g0.x-bv.x*t-a)<hx+2.6&&Math.abs(zz-g0.z-bv.z*t-b)<hz+2.6&&y<g0.y+top+2.2)h=1;
        if(boss.beam){const bm=boss.beam,on=bm.fire?t<bm.t:t>bm.t&&t<bm.t+.8;if(Math.abs(x-bm.x)<6.5&&(on||!bm.fire&&bm.t<.8))h=Math.max(h,on?1:.1);}}
      for(const e of air){const v=RP.vel.get(e)||{x:0,y:0,z:0};if(e.type==='emsl'){const d=Math.hypot(x-e.pos.x-v.x*t,y-e.pos.y-v.y*t,zz-e.pos.z-v.z*t);if(d<5)h=Math.max(h,.8);continue;}
        if(!e.air&&e.type!=='hangar'&&e.type!=='ctower')continue;
        const d=Math.hypot(x-e.pos.x-v.x*t,zz-e.pos.z-v.z*t);if(d<e.r+3.6&&Math.abs(y-e.pos.y-v.y*t)<(e.air?5:9))h=Math.max(h,1);}
      for(const s of sh){const p=s.mesh.position;
        if(s.fuse!=null){const d=Math.hypot(x-s.at.x,y-s.at.y,zz-s.at.z);if(t>s.fuse-.1&&t<s.fuse+.55){if(d<6)h=Math.max(h,1);else if(d<15)c+=(15-d)*3;}continue;}
        if(t>s.life+.05)continue;const d=Math.hypot(x-p.x-s.vel.x*t,y-p.y-s.vel.y*t,zz-p.z-s.vel.z*t);const lim=s.r+3.1;if(d<lim)h=Math.max(h,1);else if(d<lim+2)c+=5;}
      for(const e of las){const q=e.las;if(!q.k&&t<q.t-.05)continue;if(q.k&&t>q.t+.1)continue;const rx=x-q.a.x,ry=y-q.a.y,rz=zz-q.a.z,al=rx*q.d.x+ry*q.d.y+rz*q.d.z;if(al<0)continue;const d=Math.sqrt(Math.max(0,rx*rx+ry*ry+rz*rz-al*al));if(d<4)h=Math.max(h,1);else if(d<9)c+=(9-d)*4;}
      if(NK.on&&!NK.me&&y<NKY+1&&t>.8)c+=6;
      if(h){hit+=h*W*(1.35-t/H*.7);if(h>=1&&W===1)break;}
      c+=(Math.abs(x-G.x)*.07+Math.abs(y-G.y)*.12)*G.w*(t>.8?1:.4);
      const lim=cw(zz)-3,off=Math.abs(x-cx(zz));if(off>lim)c+=(off-lim)*2;}
    c+=hit*900+(ax===null?0:Math.abs(ax-RP.ix)*1.5)+(ax===null?0:1)+(ay===null?0:1);
    if(!best||c<best.c)best={c,ax,ay};}
  RP.risk=best.c;
  const gx=cl((G.x-P.pos.x-P.vx*.12)/5,-1,1),gy=cl((G.y-P.pos.y-P.vy*.1)/3.5,-1,1);
  RP.ix=best.ax===null?gx:best.ax;RP.iy=best.ay===null?gy:best.ay;}
window.__bot=()=>{RP.n++;
  if(state==='over'){keys.f=false;touch.x=touch.y=0;if($('overP').classList.contains('show')&&canCont()&&performance.now()-overAt>3500&&!RP.end){$('contB').click();RP.conts=(RP.conts||0)+1;}return;}
  if(state!=='play'){touch.x=touch.y=0;keys.f=false;return;}
  if(P.land){keys.f=false;touch.x=touch.y=0;const L=P.land;if(L.ph==='park'&&L.ready){L.w0=L.w0||performance.now();const w=(performance.now()-L.w0)/1000;
      if(w>1.6&&w>(L.nb||0)){const o=[['shield'],['guns'],['ship'],['wing'],['bay']];let done=1;for(const[k]of o){const i=SHOP.findIndex(u=>u.k===k),b=$('shop').querySelector(`[data-i="${i}"]`);if(b&&!b.disabled&&!(k==='ship'&&P.lives>=4)){b.click();L.nb=w+.9;done=0;break;}}
        if(done&&w>(desc(L.next).b!==undefined?4.5:3)&&!window.__hold)$('toB').click();}}return;}
  const dt=1/30;for(const e of enemies){let v=RP.vel.get(e);if(!v){v={x:0,y:0,z:0,px:e.pos.x,py:e.pos.y,pz:e.pos.z,n:0};RP.vel.set(e,v);continue;}const k=.25;v.x+=((e.pos.x-v.px)/dt-v.x)*k;v.y+=((e.pos.y-v.py)/dt-v.y)*k;v.z+=((e.pos.z-v.pz)/dt-v.z)*k;v.px=e.pos.x;v.py=e.pos.y;v.pz=e.pos.z;}
  if(RP.vel.size>400)for(const e of[...RP.vel.keys()])if(e.dead||!enemies.includes(e))RP.vel.delete(e);
  if(boss&&!boss.dead){const g=boss.g.position;RP.bv=RP.bp&&RP.bb===boss?{x:(g.x-RP.bp.x)/dt,z:(g.z-RP.bp.z)/dt}:{x:0,z:0};RP.bp={x:g.x,z:g.z};RP.bb=boss;}
  if(P.turn||P.home){touch.x=touch.y=0;keys.f=false;return;}
  const D=DIRf();if(RP.n%2===0)plan(D);
  RP.ox+=(RP.ix-RP.ox)*.5;RP.oy+=(RP.iy-RP.oy)*.5;touch.x=RP.ox*D*D;touch.y=RP.oy;
  touch.x=cl(RP.ox*D,-1,1);   // inputs are screen-relative on the way back
  const ws=wSec(),cb=isCbt(ws)||P.amb>0;
  keys.f=cb&&enemies.some(e=>{if(e.dead||!(e.air||e.type==='pjet'))return false;if(e.crit)return false;const d=(P.pos.z-e.pos.z)*D;return d>4&&d<(e.part?80:140)&&Math.abs(e.pos.x-P.pos.x)<e.r+2.5;});
  if(isCbt(ws)&&P.bmb+(P.clus||0)>0&&ret.visible&&P.bmbCd<=0){
    const y=P.pos.y,r=ret.position;const crit=enemies.filter(e=>e.crit&&!e.dead&&vuln(e,D,'b'));
    const ft=(-2+Math.sqrt(4+80*Math.max(0,y-r.y)))/40;let go=false;
    for(const e of crit){const v=RP.vel.get(e)||{x:0,z:0};if(Math.hypot(e.pos.x+v.x*ft-r.x,e.pos.z+v.z*ft-r.z)<5)go=true;}
    const keep=crit.length&&boss&&Math.abs(boss.z-P.pos.z)<140?3:0;
    if(!go&&P.bmb>keep){for(const e of enemies){if(e.dead||e.air||(e.type==='sub'&&e.pos.y<-1.6))continue;const v=RP.vel.get(e)||{x:0,z:0};if(Math.hypot(e.pos.x+v.x*ft-r.x,e.pos.z+v.z*ft-r.z)<e.r+4&&!(e.aimed>clock-1.0)){e.aimed=clock;go=true;break;}}
      for(const o of obstacles)if(o.weak&&!o.broken&&Math.abs(r.z-o.z)<5&&!(o.aimed>clock-1)&&o.kps.some(k=>Math.abs(r.x-k.x)<4.2)){o.aimed=clock;go=true;}}
    if(go)press.b=true;}
  if(isCbt(ws)&&P.nuke&&!NK.on&&!P.cr){const n=enemies.filter(e=>!e.dead&&!e.crit&&!e.part&&(P.pos.z-e.pos.z)*D>20&&(P.pos.z-e.pos.z)*D<230).length;if(n>=(curSec==='boss'?9:8)&&P.pos.y>9)press.n=true;}
};}
