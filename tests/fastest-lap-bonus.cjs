const fs=require('node:fs'),assert=require('node:assert/strict');
global.window={};require('../data.js');
const {seasons,pointsSystem}=window.GTO_DATA;
const app=fs.readFileSync(require.resolve('../app.js'),'utf8');
const s=seasons.find(s=>s.id==='1'),stone=seasons.find(s=>s.id==='strictly-stock-1');
const scoring=Function('pointsSystem',app.slice(app.indexOf('  const championshipPointDrops'),app.indexOf('  function getDroppedChampionshipIndexes'))+'return {getChampionshipBonus,raceChampionshipPoints};')(pointsSystem);
assert(s.races.slice(0,3).every(r=>r.fastestLapBonusEligible===false));
assert.equal(s.races[3].name,'High Speed Ring (Gr.3)');
assert.equal(s.races[3].fastestLapBonusEligible,undefined);
for(const [i,name,bonus] of [[1,'Ike Klockman',0],[2,'Javin Tucker',0],[3,'Nicholas Collier',1]]){
 const d=s.drivers.find(d=>d.name===name),r=d.results[i],entry={...r,roundIndex:i};
 assert.equal(r.fastestLap,true);
 assert.equal(scoring.getChampionshipBonus(entry,s).fastestLapPoints,bonus);
 assert.equal(scoring.raceChampionshipPoints(entry,s),r.points+(r.pole?1:0)+bonus);
}
assert.equal(s.drivers.flatMap(d=>d.results).filter(r=>r.fastestLap===true).length,9);
assert.equal(stone.drivers.flatMap(d=>d.results).filter(r=>r.fastestLap===true).length,10);
for(const [i,race] of s.races.entries())for(const d of s.drivers){
 const r=d.results[i];
 assert.equal(scoring.getChampionshipBonus({...r,race,roundIndex:i},s).fastestLapPoints,r.fastestLap&&i>=3?1:0);
}
assert(app.includes('Fastest laps count in records and stats, but not for bonus points'));
console.log('All fastest laps retained; Golden Era bonus starts at S1 R4; early bonus points removed only.');
