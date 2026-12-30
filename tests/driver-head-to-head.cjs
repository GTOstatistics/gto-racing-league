const assert=require('node:assert/strict');
const fs=require('node:fs');
global.window={};require('../data.js');;window.GTO_DATA.seasons=window.GTO_DATA.seasons.filter(s=>!s.historical);
const seasons=window.GTO_DATA.seasons;
const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
const build=Function(source.slice(source.indexOf('  function buildDriverH2H('),source.indexOf('  // Full-field driver matrix.'))+'return buildDriverH2H;')();
const getRounds=s=>s.races.map((race,index)=>({race,index}));
const valid=v=>Number.isInteger(Number(v))&&Number(v)>0;
const label=name=>name==='GT4'?'Dmitri Franco':name;
for(const scope of ['all',...seasons.map(s=>String(s.id))])for(const kind of ['race','qualifying']){
 const selected=seasons.filter(s=>scope==='all'||String(s.id)===scope);
 const field=kind==='race'?'position':'qualifyingPosition';
 const model=build(seasons,getRounds,scope,kind,label);
 const expected=new Map();
 for(const s of selected)for(const d of s.drivers){
   let starts=0,matched=false;
   for(const r of d.results){if(valid(r?.position))starts++;if(valid(r?.[field]))matched=true;}
   if(starts||matched)expected.set(d.name,(expected.get(d.name)||0)+starts);
 }
 assert.deepEqual(model.drivers.map(d=>[d.name,d.starts]),[...expected].sort((a,b)=>b[1]-a[1]||label(a[0]).localeCompare(label(b[0]))));
 for(const a of model.drivers)for(const b of model.drivers){
   if(a.name===b.name){assert.equal(model.match(a.name,b.name),null);continue;}
   let wins=0,losses=0,ties=0,total=0;
   for(const s of selected)for(let i=0;i<s.races.length;i++){
     const x=s.drivers.find(d=>d.name===a.name)?.results[i]?.[field];
     const y=s.drivers.find(d=>d.name===b.name)?.results[i]?.[field];
     if(!valid(x)||!valid(y))continue;
     total++;if(+x<+y)wins++;else if(+x>+y)losses++;else ties++;
   }
   const m=model.match(a.name,b.name);
   if(!total){assert.equal(m,null);continue;}
   assert.deepEqual([m.wins,m.losses,m.ties,m.meetings],[wins,losses,ties,total]);
   assert.equal(m.rounds.length,total);
   const reverse=model.match(b.name,a.name);assert.equal(reverse.wins,m.losses);assert.equal(reverse.losses,m.wins);
 }
}
const model=build(seasons,getRounds,'all','race',label);
assert.equal(model.drivers.length,30);
assert.deepEqual([model.drivers[0].name,model.drivers[0].starts],['Javin Tucker',51]);
assert(model.drivers.some(d=>d.label==='Dmitri Franco'));
const jackColin=model.match('Jack Mckevitt','Colin Mckevitt');
assert(jackColin.meetings>0);
assert(source.includes("['driver-head-to-head','Head to Head']"));
console.log('30-driver full-field matrix verified for all career/season scopes and both metrics. Jack vs Colin:',{wins:jackColin.wins,losses:jackColin.losses,ties:jackColin.ties,meetings:jackColin.meetings});
