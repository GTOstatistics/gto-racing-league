const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = fs.readFileSync(require.resolve('../app.js'), 'utf8');
global.window = {};
require('../data.js');
const { seasons, pointsSystem } = window.GTO_DATA;
const runtime = Function('pointsSystem', `
  ${src.slice(src.indexOf('  const championshipPointDrops'), src.indexOf('  function getDroppedChampionshipIndexes'))}
  ${src.slice(src.indexOf('  function leaderboardNumber'), src.indexOf('  function leaderboardDriverItems'))}
  const number = new Intl.NumberFormat('en-US');
  const enhResultHasFinish = e => Number(e.position) > 0;
  const enhResultHasQualifying = e => Number(e.qualifyingPosition) > 0;
  const getRoundLaps = () => 0;
  return { standingsRacePointComponents, raceChampionshipPoints, leaderboardDriverRaceValue };
`)(pointsSystem);
let count = 0;
for (const season of seasons) for (const driver of season.drivers) {
  for (const [roundIndex, recorded] of driver.results.entries()) {
    const entry = {...recorded, season, race: season.races[roundIndex], roundIndex};
    entry.championshipPoints = runtime.raceChampionshipPoints(entry, season);
    const items = runtime.standingsRacePointComponents(entry, season);
    assert.equal(items.reduce((sum, [, n]) => sum + n, 0), entry.championshipPoints);
    if (entry.position > 0) {
      count++;
      assert.match(runtime.leaderboardDriverRaceValue('points', entry, 'standings'), new RegExp('P'+entry.position+' finish = '));
    }
  }
}
const s5 = seasons.find(s => s.id === '5');
const example = { season: s5, race: s5.races[0], roundIndex: 0, position: 5, pole: true, fastestLap: true, championshipPoints: 13 };
assert.equal(runtime.leaderboardDriverRaceValue('points', example, 'standings'), '13 points · P5 finish = 11, Pole = 1, Fastest lap = 1');
assert.deepEqual(runtime.standingsRacePointComponents({...example, position: 1, invertedField: true, lapsLed: 14}, s5), [['P1 finish',25],['Pole',1],['Fastest lap',1],['Most laps led',3],['Field inversion',4]]);
for (const [place, points] of [[1,25],[2,19],[3,16]]) {
  assert.deepEqual(runtime.standingsRacePointComponents({position: place, roundIndex: 0}, s5), [['P' + place + ' finish', points]]);
}
assert.equal(runtime.leaderboardDriverRaceValue('points', {points: 15, position: 1}, 'cars'), '15 points');
console.log('Points components reconcile across ' + count + ' classified results; requested example and combined bonuses verified.');
