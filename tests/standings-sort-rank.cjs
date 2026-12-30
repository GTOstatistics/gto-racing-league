const assert=require('node:assert/strict'),fs=require('fs');
const src=fs.readFileSync('app.js','utf8');
const start=src.indexOf("  function renderStandings(standings) {\n    if(getSeason().eventType");
const end=src.indexOf("  // Centralized roster data",start);
const sort=src.slice(src.indexOf('  function sortStandings(standings)'),src.indexOf('  function renderTabs()'));
const render=Function('key','direction','type','drivers',`const state={sortKey:key,sortDirection:direction};
const elements={standingsHeaders:{innerHTML:''},standings:{innerHTML:'',closest(){return {}}}};
const season={id:'5',eventType:type},getSeason=()=>season,scopedSeasons=()=>[season],enhStandingsHeader=(label,key)=>'<th>'+label+'</th>',number=new Intl.NumberFormat('en-US'),driverLink=n=>n,average=n=>String(n),enhChange=n=>String(n);
function wireLeaderboardStats(){} function renderSortControls(){} function enhRenderProgression(){}
${sort}\n${src.slice(start,end)}\nrenderStandings(drivers);
return elements.standings.innerHTML;`);
const sample={points:75,totalBonusPoints:0,invertPoints:0,avgFinish:1,avgQualifying:1,lapsLed:10,wins:1,podiums:1,poles:1,fastestLaps:0,lapsLedPercentage:5,positionsGained:1,positionsLost:0,netPositions:1,results:[]};
const drivers=[{...sample,championshipPosition:1,name:'First',completed:[{}],wins:1},{...sample,championshipPosition:2,name:'Second',completed:[{},{}],wins:2},{...sample,championshipPosition:3,name:'Third',completed:[{},{},{}],wins:0}];
const parse=html=>[...html.matchAll(/<tr><td[^>]*>(\d+)<\/td><td[^>]*>([^<]+)<\/td>/g)].map(m=>[Number(m[1]),m[2]]);
for(const type of ['race','time-trial']){
 assert.deepEqual(parse(render('completed','desc',type,drivers)),[[1,'Third'],[2,'Second'],[3,'First']]);
 assert.deepEqual(parse(render('completed','asc',type,drivers)),[[1,'First'],[2,'Second'],[3,'Third']]);
 assert.deepEqual(parse(render('wins','desc',type,drivers)),[[1,'Second'],[2,'First'],[3,'Third']]);
 assert.deepEqual(parse(render('championshipPosition','asc',type,drivers)),[[1,'First'],[2,'Second'],[3,'Third']]);
}
assert.deepEqual(drivers.map(d=>d.championshipPosition),[1,2,3]);
console.log('Sorted positions reflect displayed rank; championship ranks remain unchanged.');
