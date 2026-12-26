// highlight log: what is on screen each frame
{const bm=boom;boom=function(p,s=1,snd){const v=p.clone().project(camera);if(Math.abs(v.x)<.95&&Math.abs(v.y)<.95)HL.b+=s;return bm(p,s,snd);};
const kl=kill;kill=function(e,k){HL.k.push(e.type);return kl(e,k);};
const co=collapse;collapse=function(...a){HL.k.push('BRIDGE');return co(...a);};const ln=launchNuke;launchNuke=function(){HL.k.push('NUKE');return ln();};const dc=dropCluster;dropCluster=function(){HL.k.push('CLUSTER');return dc();};const st=startTurn;startTurn=function(q){HL.k.push('TURN');return st(q);};const cl=collect;collect=function(t){HL.k.push('PU-'+t);return cl(t);};}
window.HL={b:0,k:[]};window.HLL=[];
window.hl=()=>{const o=__e(`(()=>{const v=P.pos.clone().project(camera);const on=e=>{const q=e.pos.clone().project(camera);return Math.abs(q.x)<.95&&Math.abs(q.y)<.95};const E=state==='title'?[]:enemies.filter(e=>!e.dead&&on(e));
return [__f,state[0]+state[1],P.lvl,P.land?'land':P.home?'home':P.turn?'turn':curSec,+HL.b.toFixed(1),HL.k.join(','),E.filter(e=>!e.crit&&!e.part).length,eShots.length,E.filter(e=>e.type==='emsl').length,enemies.filter(e=>e.las&&e.las.k).length,+v.x.toFixed(2),+v.y.toFixed(2),boss&&!boss.dead&&on({pos:boss.g.position})?1:0,Math.round(P.speed)]})()`);HL.b=0;HL.k=[];HLL.push(o);};
