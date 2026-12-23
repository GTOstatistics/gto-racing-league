const assert = require('node:assert/strict');
global.window = {};
require('../data.js');
const seasons = window.GTO_DATA.seasons;
for (const [season, round, driver, position, points, qualifyingPosition, lapsLed] of [
  ['2', 8, 'Zay Smitty', 11, 25, 11, 0],
  ['3', 3, 'Trevor Levine', 14, 10, 11, 3],
  ['3', 6, 'Dante Quarato', 10, 30, 3, 0]
]) {
  const s = seasons.find(s=>s.id===season);
  const race = s.drivers.map(d=>d.results[round-1]).filter(r=>r?.position>0);
  assert.deepEqual(race.map(r=>r.position).sort((a,b)=>a-b), Array.from({length:position},(_,i)=>i+1));
  const r = s.drivers.find(d=>d.name===driver).results[round-1];
  assert.equal(r.position, position);
  assert.equal(r.points, points);
  assert.equal(r.qualifyingPosition, qualifyingPosition);
  assert.equal(r.lapsLed, lapsLed);
}
const missing = seasons.flatMap(s=>s.drivers.flatMap(d=>d.results.filter(r=>r.qualifyingPosition>0&&!(r.position>0))));
assert.equal(missing.length,0);
console.log('All three corrected races have contiguous finishing orders, original qualifying/laps led and correct historical points; zero missing classified finishes.');
