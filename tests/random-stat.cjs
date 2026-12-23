const assert=require('node:assert/strict')
const fs=require('node:fs')
const ask=require('../questions.js')
global.window={}
require('../data.js')
const source=fs.readFileSync(__dirname+'/../app.js','utf8')
function section(a,b){return source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length))}
const index=section('const carClassOrder','function getScheduleRounds')+section('function enhTrackName','const enhCrownJewelRaces')
const {getCarClass,enhTrackName,getArchiveRounds}=Function(index+';return {getCarClass,enhTrackName,getArchiveRounds}')()
const rows=[]
let order=0
for(const s of window.GTO_DATA.seasons)for(const {index:i,race} of getArchiveRounds(s)){
 const category=getCarClass(race),track=enhTrackName(race),car=category==='One-off'?(race.name.match(/\(([^)]+)\)/)?.[1]||category):category
 for(const d of s.drivers){
 const r=d.results[i]
 if(r?.position)rows.push({driver:d.name,car,category,track,year:+s.id,round:i+1,season:s.name,f:r.position,q:r.qualifyingPosition,pole:+!!r.pole,fl:+!!r.fastestLap,led:r.lapsLed||0,order,pts:r.points||0,power:50,bonus:+!!r.pole+ +!!r.fastestLap,invert:+!!r.inverted,mll:+!!r.mostLapsLed,laps:20,last:s.drivers.filter(d=>d.results[i]?.position).length,move:r.qualifyingPosition?r.qualifyingPosition-r.position:null})
 }
 order++
}

let seed=1285;function rng(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
let history=[],queries=new Set(),types=new Set();
for(let i=0;i<120;i++){
 const r=ask.randomLeaderboard(rows,history,rng);
 assert(r,'random result '+i);
 const {query,answer}=r;
 assert(!history.includes(query),'repeated query');
 assert(!answer.fallback,query);
 assert.deepEqual(ask(rows,query),answer,query);
 const list=answer.list||answer.pairs||answer.runs;
 assert(list.length>=5,query);
 if(answer.pairs)assert(answer.pairs.filter(p=>p.total>0).length>=5,query);
 if(answer.distinctRuns)assert(answer.runs.filter(p=>p.score>=2).length>=5,query);
 types.add(answer.key||answer.award||'pairs');queries.add(query);
 history=[query,...history].slice(0,15);
 if(i<35)console.log(query,'=>',answer.title,answer.filters,'ranked',list.length);
}
assert(queries.size>75);assert(types.size>=10);
assert.equal(ask.randomLeaderboard([],[],rng),null);
const partial=rows.filter(d=>d.driver==='Gavyn Morrison'&&d.order===0);
assert.equal(ask.randomLeaderboard(partial,[],rng),null);
console.log('Validated',queries.size,'unique questions across',types.size,'stat types, all with five or more results.');
