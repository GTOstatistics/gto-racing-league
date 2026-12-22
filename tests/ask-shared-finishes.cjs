const assert = require('node:assert/strict');
const ask = require('../questions.js');
global.window = {};
require('../data.js');
const records = [];
let order = 0;
for (const season of window.GTO_DATA.seasons) {
  for (const [i, race] of season.races.entries()) {
    for (const d of season.drivers) {
      const r = d.results[i];
      if (r?.position > 0) records.push({driver:d.name, order, year:+season.id, round:i+1, season:'Season '+season.id, race:race.name, track:race.name, car:'Gr.1', category:'Gr.1', f:+r.position, q:+r.qualifyingPosition||null, led:+r.lapsLed||0, pts:+r.points||0, pole:+r.pole});
    }
    order++;
  }
}
const expected = [];
for (const race of new Set(records.map(r=>r.order))) {
  const podium = records.filter(r=>r.order===race && r.f<=2);
  if (podium.some(r=>r.driver==='Jack Mckevitt') && podium.some(r=>r.driver==='Colin Mckevitt')) expected.push(race);
}
assert.equal(expected.length,1);
for (const query of [
  'jack and colin finishing first and second',
  'colin and jack finishing p2 and p1',
  'how many times did jack and colin finish in first and second place',
  'jack and colin finishing 1st and 2nd place',
  'jack and colin 1-2 finish',
  'jack and colin finishing p1/p2',
  'jack and colin finishing first and second in the same race'
]) {
  const result=ask(records,query);
  assert(result.shared,query);
  assert.deepEqual(result.matches.map(r=>r[0].order),expected,query);
  assert(result.matches.every(r=>r.length===2 && r[0].f===1 && r[1].f===2));
}
assert.equal(ask(records,'jack and colin finishing first and second season 3').matches.length,0);
assert.equal(ask(records,'jack and colin finishing first and second season 5').matches.length,1);
assert.equal(ask(records,'jack and colin finishing 12th and 15th').matches.length,0);
assert(!ask(records,'most laps led starting in P6').shared);
assert(!ask(records,'jack and colin finishing first').shared);
const sample = [
 {order:0,driver:'Jack Mckevitt',f:1}, {order:0,driver:'Colin Mckevitt',f:2},
 {order:1,driver:'Jack Mckevitt',f:2}, {order:1,driver:'Colin Mckevitt',f:1},
 {order:2,driver:'Jack Mckevitt',f:1}, {order:2,driver:'Colin Mckevitt',f:3},
 {order:3,driver:'Jack Mckevitt',f:4}, {order:3,driver:'Colin Mckevitt',f:2},
 {order:4,driver:'Jack Mckevitt',f:1}
].map(r=>({...r,year:1,round:r.order+1,track:'Spa',car:'Gr.3'}));
assert.deepEqual(ask(sample,'Jack and Colin finishing first and second').matches.map(r=>r[0].order),[0,1]);
assert.deepEqual(ask(sample,'Colin and Jack finishing second and first at Spa').matches.map(r=>r[0].order),[0,1]);
assert.equal(ask(sample,'Jack and Colin finishing first and fourth').matches.length,0);
console.log('Shared finish queries verified for both driver orders, exact race matches, season filters and zero results; Jack/Colin: '+expected.length+' matching archive race.');

// Independently aggregate all adjacent slots using each archived finishing order.
const allAdjacent=new Map();
for (const order of new Set(records.map(r=>r.order))) {
  const classified=records.filter(r=>r.order===order).sort((a,b)=>a.f-b.f);
  for(let i=1;i<classified.length;i++){
    const a=classified[i-1],b=classified[i];
    if(b.f-a.f!==1)continue;
    const names=[a.driver,b.driver].sort((x,y)=>x.localeCompare(y)),id=names.join('|');
    if(!allAdjacent.has(id))allAdjacent.set(id,{names,total:0,ahead:[0,0],orders:[]});
    const p=allAdjacent.get(id);
    p.total++;p.ahead[names.indexOf(a.driver)]++;p.orders.push(order);
  }
}
const target=allAdjacent.get('Colin Mckevitt|Jack Mckevitt');
for(const query of [
  'colin and jack finishing beside each other','jack and colin finished next to each other',
  'Colin and Jack finishing side by side','Colin and Jack finished one position apart',
  'how many times did Colin and Jack finish alongside each other'
]){
  const {pairs}=ask(records,query);
  assert.equal(pairs.length,1,query);
  assert.deepEqual(pairs[0].names,target.names,query);
  assert.equal(pairs[0].total,target.total,query);
  assert.deepEqual(pairs[0].ahead,target.ahead,query);
  assert.deepEqual(pairs[0].matches.map(rows=>rows[0].order),target.orders,query);
}
for(const query of ['Most times finishing beside each other','most time two drivers finished beside each other','most times two drivers finished next to each other','most driver pairs finishing adjacent to each other']){
  const {pairs}=ask(records,query);
  assert.equal(pairs.length,allAdjacent.size,query);
  for(const [i,p] of pairs.entries()){
    const expected=allAdjacent.get(p.names.join('|'));
    assert.equal(p.total,expected.total,query);
    assert.deepEqual(p.ahead,expected.ahead,query);
    assert.deepEqual(p.matches.map(rows=>rows[0].order),expected.orders,query);
    assert.equal(p.ahead[0]+p.ahead[1],p.total);
    if(i)assert(pairs[i-1].total>=p.total);
  }
}
const pairSpecific=ask(records,'Jack and Colin finishing first and second').pairs[0];
assert.deepEqual(pairSpecific.ahead,[0,1]);
const onlyColin=ask(records,'who finished beside Colin most often').pairs;
assert(onlyColin.length>1&&onlyColin.every(p=>p.names.includes('Colin Mckevitt')));
const bySeason=ask(records,'Jack and Colin finishing beside each other season 5').pairs[0];
assert.equal(bySeason.total,1);
assert.deepEqual(bySeason.ahead,[0,1]);
assert.equal(ask(sample,'Jack and Colin finishing beside each other').pairs[0].total,2);
assert.equal(ask(sample,'Jack and Colin finishing beside each other').pairs[0].leader,null);
assert.deepEqual(ask(sample,'Jack and Colin finishing first and fourth').pairs[0].ahead,[0,0]);
assert(ask(records,'most times two drivers finished first and second').pairs.length>1);
const ranked=ask(records,'most time two drivers finished beside each other').pairs;
console.log('Colin/Jack:',target,'Top 5:',ranked.slice(0,5).map(p=>({names:p.names,total:p.total,ahead:p.ahead,leader:p.leader})));

// Position-specific filtering must recalculate the count, rank and H2H,
// including the named-pair query, never merely hide unrelated race links.
const query='most time two drivers finished beside each other';
for(const positions of [[],[1],[1,2],[2,3,4],[2,5],[14,15],Array.from({length:15},(_,i)=>i+1)]){
 for(const mode of ['including','only']){
   const result=ask(records,query,{pairPositions:positions,pairPositionMode:mode});
   const expected=new Map();
   const selected=new Set(positions),effective=positions.length>1?mode:'including';
   for(const order of new Set(records.map(r=>r.order))){
     const rows=records.filter(r=>r.order===order);
     for(const a of rows)for(const b of rows){
       if(b.f!==a.f+1)continue;
       if(selected.size&&(effective==='only'?!(selected.has(a.f)&&selected.has(b.f)):!(selected.has(a.f)||selected.has(b.f))))continue;
       const names=[a.driver,b.driver].sort((x,y)=>x.localeCompare(y)),id=names.join('|');
       const p=expected.get(id)||{total:0,ahead:[0,0],orders:[]};
       p.total++;p.ahead[names.indexOf(a.driver)]++;p.orders.push(order);expected.set(id,p);
     }
   }
   assert.equal(result.pairs.length,expected.size,JSON.stringify([positions,mode]));
   assert.equal(result.pairPositionMode,effective);
   result.pairs.forEach((p,i)=>{
     const e=expected.get(p.names.join('|'));
     assert.equal(p.total,e.total);
     assert.deepEqual(p.ahead,e.ahead);
     assert.deepEqual(p.matches.map(r=>r[0].order),e.orders);
     if(i)assert(p.total<=result.pairs[i-1].total);
   });
   const pair=ask(records,'Colin and Jack finishing beside each other',{pairPositions:positions,pairPositionMode:mode}).pairs[0];
   const e=expected.get('Colin Mckevitt|Jack Mckevitt');
   assert.equal(pair.total,e?.total||0);
   assert.deepEqual(pair.ahead,e?.ahead||[0,0]);
 }
}
const p12=ask(records,query,{pairPositions:[1,2],pairPositionMode:'only'});
assert.equal(p12.pairs.find(p=>p.names.join('|')==='Colin Mckevitt|Jack Mckevitt').total,1);
for(const p of p12.pairs)assert(p.matches.every(r=>r[0].f===1&&r[1].f===2));
assert.equal(ask(records,query,{pairPositions:[2,5],pairPositionMode:'only'}).pairs.length,0);
console.log('Verified position filters for both modes, one/multiple positions, zero matches, and all positions on every archive race.');
