const until=async(S,cond,max=200)=>S.ff(max,cond);
const crit='enemies.filter(e=>e.crit&&!e.dead).length';
async function bossEnd(S){ // record final pass, kill, replay, collapse
  await until(S,`curSec==='boss'&&boss&&${crit}<=1&&!!P.turn`);
  await S.ff(0.5);
  await S.rec(16,`state==='play'&&(!boss||boss.dead)&&(window.__k=(window.__k||0)+1)>75`);
}
module.exports={
 async s1run(S){await S.play(4);await S.rec(5);await S.ff(17);await S.rec(7);},
 async s1combat(S){await S.play(4);await until(S,`curSec==='combat'`);await S.ff(4);await S.rec(13);},
 async s1boss(S){await S.play(4);await until(S,`curSec==='boss'`);await S.ff(1);await S.rec(6);await bossEnd(S);},
 async s1land(S){await S.play(4);await until(S,`!!P.land`,300);await S.rec(11);await S.ff(2);await S.E('takeOff()');await S.rec(6);},
 async s2sea(S){await S.play(5);await until(S,`curSec==='combat'`);await S.ff(3);await S.rec(11);},
 async s2boss(S){await S.play(5);await until(S,`curSec==='boss'`);await S.ff(1);await S.rec(5);await bossEnd(S);},
 async s5run(S){await S.play(8);await S.ff(14);await S.rec(6);await until(S,`curSec==='combat'`);await S.ff(6);await S.rec(9);},
 async s5boss(S){await S.play(8);await until(S,`curSec==='boss'`);await S.ff(1);await S.rec(6);await bossEnd(S);},
};
const SP=`window.spawnPU=(t,dz)=>{const D=DIRf();const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:PUT[t],transparent:true,depthWrite:false}));sp.position.set(P.pos.x,P.pos.y,P.pos.z-dz*D);sp.scale.setScalar(7);scene.add(sp);pickups.push({t,m:sp,ph:0});P.pu.mag=999;}`;
Object.assign(module.exports,{
 async pu(S){await S.play(6);await S.ff(200,`curSec==='combat'`);await S.ff(3);await S.E(SP);
   await S.E(`spawnPU('wing',60)`);await S.rec(5);await S.E(`spawnPU('shield',60)`);await S.rec(4);await S.E(`spawnPU('spread',60)`);await S.rec(4);},
 async shop(S){await S.play(4);await S.ff(300,`!!P.land&&P.land.ph==='park'`);await S.E(`P.wal=60000;shopDraw()`);await S.rec(1.5);
   for(const i of [0,1,0,2,3,1,0]){await S.E(`(()=>{const b=$('shop').querySelector('[data-i="${i}"]');if(b&&!b.disabled)b.click();})()`);await S.rec(.6);}},
});
