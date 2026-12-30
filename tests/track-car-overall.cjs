const assert = require('node:assert/strict');
const fs = require('node:fs');
global.window = {};
require('../data.js');;window.GTO_DATA.seasons=window.GTO_DATA.seasons.filter(s=>!s.historical);
require('../track-leaderboards.js');
const app = fs.readFileSync(require.resolve('../app.js'), 'utf8');
const between = (a,b) => app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+1));
const {getRacePowerRankings, getParticipationFactor, getRoundLaps, getCarClass} = Function(
  between('  const carClassOrder','  function getArchiveRounds') +
  between('  function enhResultHasFinish','  function enhChange') +
  between('  const powerMetricDirections','  function getPowerScheduledRaceCount') +
  between('  function getRacePowerRankings','  function powerScore') +
  'return {getRacePowerRankings,getParticipationFactor,getRoundLaps,getCarClass};'
)();
const {seasons} = window.GTO_DATA;
const {build, withOverall, rankOverall} = window.GTO_TRACK_STATS;
const archive = withOverall(build(seasons,getRoundLaps),getRacePowerRankings,getParticipationFactor);
const cards = new Map();
let raceCount = 0;
for (const track of archive.trackRows) {
  assert.deepEqual(track.overallLeaders, track.overallStandings.slice(0,5));
  assert.equal(track.overall, track.overallStandings[0].score);
  const expected = new Map();
  for (const round of track.rounds) {
    raceCount++;
    const car = getCarClass(round.race);
    if (!cards.has(car)) cards.set(car, []);
    cards.get(car).push(round);
    for (const row of getRacePowerRankings(round.season,{race:round.race,index:round.roundIndex},{includeFastestLap:!track.fastestLapExcluded})) {
      if (!(row.metrics.finish > 0) || !Number.isFinite(row.overall)) continue;
      if (!expected.has(row.name)) expected.set(row.name, []);
      expected.get(row.name).push(row.overall);
    }
  }
  assert.equal(track.overallStandings.length, expected.size);
  for (const row of track.overallStandings) {
    const scores = expected.get(row.name);
    assert.deepEqual(row.ratings.map(r => r.rating), scores);
    assert.equal(row.score, scores.reduce((sum,n)=>sum+n,0)/scores.length*getParticipationFactor(scores.length,track.races));
  }
}
assert.equal(archive.trackRows.find(t=>t.name==='Abu Dhabi').overallStandings.length,10);
assert.equal(raceCount,51);
for (const [car,rounds] of cards) {
  const rows = rankOverall(rounds,getRacePowerRankings,getParticipationFactor);
  const counts = new Map();
  for(const {season,roundIndex} of rounds) for (const driver of season.drivers)
    if(driver.results[roundIndex]?.position > 0) counts.set(driver.name,(counts.get(driver.name)||0)+1);
  assert.equal(rows.length,counts.size,car);
  rows.forEach((row,i) => {
    assert.equal(row.starts,counts.get(row.name),car);
    assert(row.score >= 0 && row.score <= 100.0000001,car);
    if (i) assert(rows[i-1].score >= row.score,car);
  });
}
console.log('All '+archive.trackRows.length+' track tables match the circuit leaderboard; every classified driver is rated in '+cards.size+' car classes.');
