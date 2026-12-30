const fs=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path');
// Run from the snippets directory prior to integration or the site's tests directory after integration.
const integrated=fs.existsSync(path.join(__dirname,'../app.js'));
const appFile=path.join(__dirname,integrated?'../app.js':'record-watch.js');
const src=fs.readFileSync(appFile,'utf8');
const start=src.indexOf('  function buildRecordWatch('),end=src.indexOf('  function renderRecordWatch(',start);
assert(start>=0&&end>start);
const build=new Function(src.slice(start,end)+'\nreturn buildRecordWatch;')();
global.window={};
require(integrated?'../data.js':'../gto-random-preview/.sites-checko../data.js');
const seasons=window.GTO_DATA.seasons.filter(s=>!s.historical),archive=s=>s.races.map((race,index)=>({race,index})),schedule=archive;
const label=n=>n==='GT4'?'Dmitri Franco':n;
const report=build(seasons,archive,schedule,label);
assert.equal(report.next.seasonId,'5');assert.equal(report.next.round,2);assert.match(report.next.race,/Barcelona Rallycross/);
assert(report.items.length>=5&&report.items.length<=6);
assert(report.items.some(i=>i.name==='Javin Tucker'&&i.metric==='streak'&&i.current===5&&i.target===6&&i.type==='Record extension'));
assert(report.items.some(i=>i.type==='Record chase'&&i.name==='David Pinkston'&&i.metric==='fastest'&&i.current===11&&i.target===13));
for(const i of report.items){assert(i.target>i.current);assert.equal(i.gap,i.target-i.current);assert(i.title.includes(i.driver));}
const all=build(seasons,archive,schedule,label,100);
assert(all.items.some(i=>i.name==='Rashad Metze'&&i.metric==='poles'&&i.current===5&&i.target===6&&i.place===3));
assert(all.items.some(i=>i.name==='Jack Mckevitt'&&i.metric==='wins'&&i.current===4&&i.target===5&&i.place===4));
const clone=structuredClone(seasons);
const latest=clone.at(-1);latest.drivers.find(d=>d.name==='Javin Tucker').results[1]={position:2,qualifyingPosition:4,pole:false,fastestLap:false,lapsLed:0};
const after=build(clone,archive,schedule,label,100);
assert.equal(after.next.round,3);
assert(after.items.some(i=>i.name==='Javin Tucker'&&i.metric==='streak'&&i.current===6&&i.target===7));
assert(!build([],archive,schedule,label).items.length);
console.log(report.next,report.items.map(i=>i.title+' ('+i.current+'/'+i.target+')'));
