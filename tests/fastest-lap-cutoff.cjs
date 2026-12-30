const fs=require('node:fs'),assert=require('node:assert/strict');
global.window={};require('../data.js');
const {seasons}=window.GTO_DATA;
const s=seasons.find(s=>s.id==='1'),stone=seasons.find(s=>s.id==='strictly-stock-1');
assert.equal(s.races[3].name,'High Speed Ring (Gr.3)');
assert(s.races.slice(0,3).every(r=>r.fastestLapKnown===false));
assert(s.drivers.every(d=>d.results.slice(0,3).every(r=>r.fastestLap===null)));
assert.equal(s.drivers.find(d=>d.results[3].fastestLap).name,'Nicholas Collier');
assert.equal(s.drivers.flatMap(d=>d.results).filter(r=>r.fastestLap===true).length,7);
assert.equal(stone.drivers.flatMap(d=>d.results).filter(r=>r.fastestLap===true).length,10);
const app=fs.readFileSync(require.resolve('../app.js'),'utf8');
const between=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+1));
const {getRacePowerRankings}=Function(
 between('  const carClassOrder','  function getArchiveRounds')+
 between('  function enhResultHasFinish','  function enhChange')+
 between('  const powerMetricDirections','  function getPowerScheduledRaceCount')+
 between('  function getRacePowerRankings','  function powerScore')+
 'return {getRacePowerRankings};')();
for(let i=0;i<3;i++){
 const rows=getRacePowerRankings(s,{race:s.races[i],index:i});
 assert(rows.length>0&&rows.every(r=>r.metrics.fastestLaps===null&&Number.isFinite(r.overall)));
}
assert.equal(getRacePowerRankings(s,{race:s.races[3],index:3}).find(r=>r.name==='Nicholas Collier').metrics.fastestLaps,100);
const {predictionWithFastestLap,predictionAvailableRate}=Function(between('  function predictionWithFastestLap','  function predictionComposite')+between('  function predictionAvailableRate','  function predictionContextMetric')+'return {predictionWithFastestLap,predictionAvailableRate};')();
assert.equal(predictionWithFastestLap(.9,null,.1),1);
assert.equal(predictionAvailableRate([[null,.6],[.5,.4]]),.5);
assert.equal(predictionAvailableRate([[null,1]]),null);
assert.equal(predictionAvailableRate([[0,1],[null,5]]),0);
assert(app.includes('Fastest lap: Not tracked'));
console.log('S1 R1–3 untracked; High Speed Ring remains first Golden Era award; prior Stone Age data preserved; no false power ranking penalty.');
