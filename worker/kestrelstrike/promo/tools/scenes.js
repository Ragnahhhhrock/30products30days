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
