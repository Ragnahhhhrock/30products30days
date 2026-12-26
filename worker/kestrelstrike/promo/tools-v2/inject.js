// runs before the page's own scripts: virtual clock, seeded random, recorded audio
(()=>{let vt=1000;const q=[];let tid=1;let tm=[];
let s=12345;const R=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
Math.random=R;window.__rng={get:()=>s,set:v=>{s=v}};
performance.now=()=>vt;const D0=1797929000000;Date.now=()=>D0+vt;
window.requestAnimationFrame=cb=>{q.push(cb);return tid++};window.cancelAnimationFrame=()=>{};
window.setTimeout=(f,ms,...a)=>{const id=tid++;tm.push({id,t:vt+(+ms||0),f,a});return id};
window.clearTimeout=id=>{tm=tm.filter(x=>x.id!==id)};window.setInterval=()=>0;
window.__vt=()=>vt;
window.__step=(ms,anim)=>{vt+=ms;
 for(let g=0;g<500;g++){let b=-1;for(let i=0;i<tm.length;i++)if(tm[i].t<=vt&&(b<0||tm[i].t<tm[b].t||(tm[i].t===tm[b].t&&tm[i].id<tm[b].id)))b=i;if(b<0)break;const x=tm.splice(b,1)[0];x.f(...x.a);}
 if(window.__pre)window.__pre();
 const c=q.splice(0);for(const f of c)f(vt);
 if(anim)for(const a of document.getAnimations()){if(!a.__v){a.__v=1;a.pause();a.currentTime=0;continue;}
  if(a.playState==='finished')continue;const e=a.effect.getComputedTiming().endTime,n=(a.currentTime||0)+ms;if(isFinite(e)&&n>=e)a.finish();else a.currentTime=n;}
};
// recorded Web Audio: every node and parameter change is logged with its time and rendered offline afterwards
const A=window.__audio=[];let nid=1;const ct=()=>vt/1000;
class Par{constructor(id,n){this.id=id;this.n=n;this._v=0}
 get value(){return this._v}set value(v){this._v=v;A.push(['p',this.id,this.n,'setValueAtTime',v,ct()])}}
for(const m of['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime'])Par.prototype[m]=function(v,t){this._v=v;A.push(['p',this.id,this.n,m,v,t]);return this};
Par.prototype.setTargetAtTime=function(v,t,c){this._v=v;A.push(['p',this.id,this.n,'setTargetAtTime',v,t,c]);return this};
Par.prototype.cancelScheduledValues=function(t){A.push(['p',this.id,this.n,'cancelScheduledValues',t]);return this};
class Node_{constructor(k,ps){this.id=nid++;this.k=k;A.push(['n',this.id,k,ct()]);for(const p of ps)this[p]=new Par(this.id,p);}
 set type(v){this._t=v;A.push(['t',this.id,v])}get type(){return this._t}
 set buffer(b){this._b=b;A.push(['b',this.id,b.name])}get buffer(){return this._b}
 set loop(v){A.push(['l',this.id,v])}
 connect(o){A.push(['c',this.id,o instanceof Par?[o.id,o.n]:o.id]);return o}disconnect(){}
 start(t){A.push(['s',this.id,Math.max(t||0,ct())])}stop(t){A.push(['e',this.id,t||ct()])}}
const st=t=>({suspend(){t.state='suspended';A.push(['x',0,ct()]);return Promise.resolve()},resume(){if(t.state!=='running')A.push(['x',1,ct()]);t.state='running';return Promise.resolve()}});
window.AudioContext=window.webkitAudioContext=class{constructor(){this.sampleRate=44100;this.state='running';this.destination={id:0};Object.assign(this,st(this))}
 get currentTime(){return ct()}
 createGain(){return new Node_('Gain',['gain'])}createOscillator(){return new Node_('Oscillator',['frequency','detune'])}
 createBiquadFilter(){return new Node_('BiquadFilter',['frequency','Q','gain'])}createBufferSource(){return new Node_('BufferSource',['playbackRate'])}
 createBuffer(c,l,r){return{name:l>2?'noise':'blank',length:l,getChannelData:()=>new Float32Array(l)}}
 decodeAudioData(b,ok){const n=b.byteLength,o={name:n>1e6?'soundtrack':n>12000?'warning':'gameover'};(window.__dec=window.__dec||[]).push(o.name);if(ok)ok(o);return Promise.resolve(o)}};
})();
