const assert = require('node:assert/strict');
const fs = require('node:fs');
const app = fs.readFileSync(__dirname + '/../app.js', 'utf8');
global.window = {};
require('../data.js');
const { raceReplayIds, renderRaceReplayLinks } = Function(app.slice(app.indexOf('  const raceReplayIds'), app.indexOf('  function renderInlineTrackRounds')) + '; return {raceReplayIds, renderRaceReplayLinks};')();
const allIds = new Set();
for (const [key, ids] of Object.entries(raceReplayIds)) {
  const [seasonId, round] = key.split(':');
  const season = window.GTO_DATA.seasons.find(s => s.id === seasonId);
  const index = Number(round) - 1;
  assert.ok(season.races[index] && season.drivers.some(d => d.results[index]?.position > 0), key + ' must be a completed round');
  for (const id of ids) {
    assert.match(id, /^[A-Za-z0-9_-]{11}$/);
    assert.ok(!allIds.has(id), id + ' linked to multiple races');
    allIds.add(id);
  }
}
assert.equal(allIds.size, 112);
const completedKeys = window.GTO_DATA.seasons.flatMap(season => season.races.flatMap((race, i) =>
  season.drivers.some(driver => driver.results[i]?.position > 0) ? [season.id + ':' + (i + 1)] : []));
assert.equal(completedKeys.length, 112);
assert.deepEqual(Object.keys(raceReplayIds).sort(), completedKeys.filter(key=>!['weekly-1:2','weekly-1:3'].includes(key)).sort());
assert.match(renderRaceReplayLinks({id:'1'}, 5), /watch\?v=yH_s_LVu18k/);
assert.match(renderRaceReplayLinks({id:'1'}, 6), /watch\?v=5aulHtzf8es/);
assert.match(renderRaceReplayLinks({id:'1'}, 7), /watch\?v=UHGFMNsi3lU/);
assert.match(renderRaceReplayLinks({id:'3'}, 5), /_vQxoQyZrsg.*Part 1.*BQtdVciUo5Y.*Part 2/);
assert.match(renderRaceReplayLinks({id:'5'}, 0), /youtube\.com\/watch\?v=AsoKlmX-WS8/);
assert.match(renderRaceReplayLinks({id:'4'}, 0), /youtube\.com\/watch\?v=H1KqYlEyfkA/);
assert.match(renderRaceReplayLinks({id:'4'}, 5), /Part 1.*Part 2/);
assert.equal(renderRaceReplayLinks({id:'5'}, 1), '');
assert.equal(renderRaceReplayLinks({id:'1'}, 10), '');
console.log('110 completed events matched, 112 distinct official videos; two Instagram-only races, and no placeholder links.');
