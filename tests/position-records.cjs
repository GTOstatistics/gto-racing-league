const assert = require('node:assert/strict');
const fs = require('node:fs');
const app = fs.readFileSync(require.resolve('../app.js'), 'utf8');
global.window={};
require('../data.js');;window.GTO_DATA.seasons=window.GTO_DATA.seasons.filter(s=>!s.historical);
const {seasons} = window.GTO_DATA;
const begin = app.indexOf('  function positionRecordItems');
const end = app.indexOf('  function renderPositionMatrix', begin);
const records = Function(`
  const number = new Intl.NumberFormat('en-US');
  const seasons=window.GTO_DATA.seasons;
  const getScheduleRounds = season => season.races.map((race,index) => ({race,index}));
  const trackHistoryName = race => race.name;
  const enhResultHasFinish = entry => Number(entry.position) > 0;
  const enhResultHasQualifying = entry => Number(entry.qualifyingPosition) > 0;
  const getRoundLaps = race => race.laps || 0;
  ${app.slice(app.indexOf('  function leaderboardRaceItem'),app.indexOf('  function leaderboardDriverItems'))}
  ${app.slice(begin,end)}
  return positionRecordItems;
`)();
const entries = name => seasons.flatMap(season => {
  const driver = season.drivers.find(d => d.name === name);
  return driver ? driver.results.flatMap((e, roundIndex) => e && season.races[roundIndex]
    ? [{...e, season, race:season.races[roundIndex],roundIndex}] : []) : [];
});
const javin = entries('Javin Tucker');
const wins = javin.filter(e => e.position === 1);
assert.equal(records(wins,'total','position').length,15);
assert.equal(records(wins,'wins','position').length,15);
assert.ok(records(wins,'poles','position').every(r=>r.value==='Pole'));
assert.equal(records(wins,'poles','position').length,wins.filter(e=>e.pole).length);
for(const key of ['position','qualifyingPosition']) for(let p=1;p<=15;p++) {
  const selected=javin.filter(e=>e[key]===p);
  assert.equal(records(selected,'total',key).length,selected.length);
  assert.equal(records(selected,'podiums',key).length,selected.filter(e=>e.position>=1&&e.position<=3).length);
  assert.equal(records(selected,'fastestLaps',key).length,selected.filter(e=>e.fastestLap).length);
  assert.equal(records(selected,'lapsLed',key).reduce((sum,r)=>sum+Number(r.value.split(' ')[0]),0),selected.reduce((sum,e)=>sum+(e.lapsLed||0),0));
  assert.ok(records(selected,'total',key).every(r=>/\?season=[1-5]&round=\d+#results$/.test(r.href)));
}
console.log('Position totals, wins, poles, podiums, fastest laps, race lap counts, and archive links verified.');
