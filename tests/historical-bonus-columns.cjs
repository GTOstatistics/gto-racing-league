const assert=require('node:assert/strict'),fs=require('fs');
global.window={};require('../data.js');
const seasons=window.GTO_DATA.seasons;
let j=seasons.flatMap(s=>s.drivers.find(d=>d.name==='Javin Tucker')?.results||[]).filter(r=>r.position>0);
const sum=a=>a.reduce((n,r)=>n+(r.lapsLed||0),0);
assert.equal(sum(j.filter(r=>r.position===1)),238);assert.equal(sum(j.filter(r=>r.position>1)),318);assert.equal(sum(j),556);
const src=fs.readFileSync('app.js','utf8');
const start=src.indexOf("  function renderStandings(standings) {\n    if(getSeason().eventType");
const end=src.indexOf("  // Centralized roster data",start);assert(start>=0&&end>start);
const sample={name:'Javin Tucker',championshipPosition:1,points:75,totalBonusPoints:0,invertPoints:0,avgFinish:1,avgQualifying:1,lapsLed:10,wins:1,podiums:1,poles:1,fastestLaps:0,completed:[{}],lapsLedPercentage:5,positionsGained:1,positionsLost:0,netPositions:1,results:[]};
function test(season,scoped,bonus,invert){
 const output=Function('season','scoped','sample',`const state={sortKey:'totalBonusPoints',sortDirection:'desc'};
 const elements={standingsHeaders:{innerHTML:''},standings:{innerHTML:'',closest(){return {}}}};
 const getSeason=()=>season,scopedSeasons=()=>scoped,enhStandingsHeader=(label,key)=>'<th>'+label+'</th>',sortStandings=a=>a,number=new Intl.NumberFormat('en-US'),driverLink=n=>n,average=n=>String(n),enhChange=n=>String(n);
 function wireLeaderboardStats(){} function renderSortControls(){} function enhRenderProgression(){}
 ${src.slice(start,end)}
 renderStandings([sample]);return {header:elements.standingsHeaders.innerHTML,body:elements.standings.innerHTML,sort:state.sortKey};`)(season,scoped,sample);
 assert.equal(output.header.includes('Total bonus points'),bonus,season.id);
 assert.equal(output.header.includes('Invert points'),invert,season.id);
 assert.equal((output.header.match(/<th>/g)||[]).length,(output.body.match(/<td(?:\s|>)/g)||[]).length,season.id);
 if(!bonus)assert.equal(output.sort,'championshipPosition');
}
for(const season of seasons) test(season,[season],!season.noBonus,Number(season.id)>=4);
for(const scope of ['stone','weekly','touring','strictly-stock','golden']){
 const scoped=seasons.filter(s=>s.era===scope||s.series===scope);
 test({id:'scope-'+scope,aggregate:true,noBonus:true},scoped,scope==='golden',scope==='golden');
}
console.log('Javin laps led total 556 (238 in wins, 318 without winning); bonus and invert header/cell parity verified in every scope.');
