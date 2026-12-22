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
