const assert=require('node:assert/strict');
const fs=require('node:fs');
global.window={};require('../data.js');;window.GTO_DATA.seasons=window.GTO_DATA.seasons.filter(s=>!s.historical);
const seasons=window.GTO_DATA.seasons;
const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
const build=Function(source.slice(source.indexOf('  function buildDriverForm('),source.indexOf('  const driverFormHost='))+'return buildDriverForm;')();
const getRounds=s=>s.races.map((race,index)=>({race,index}));
const all=[];
for(const s of seasons)for(let i=0;i<s.races.length;i++){
 const results=s.drivers.flatMap(d=>+d.results[i]?.position>0?[{name:d.name,...d.results[i]}]:[]);
 if(results.length)all.push({season:s.name,round:i+1,results});
}
assert.equal(all.length,51);
for(const span of [3,5,10]){
 const model=build(seasons,getRounds,span,n=>n==='GT4'?'Dmitri Franco':n);
 const recent=all.slice(-span),before=all.slice(0,-span),names=new Set(recent.flatMap(r=>r.results.map(x=>x.name)));
 const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
 assert.equal(model.rows.length,names.size);
 for(const row of model.rows){
  const hits=recent.flatMap(r=>r.results.filter(x=>x.name===row.name));
  const prev=before.flatMap(r=>r.results.filter(x=>x.name===row.name));
  assert.equal(row.starts,hits.length);
  assert.equal(row.priorStarts,prev.length);
  assert.equal(row.avgFinish,avg(hits.map(x=>+x.position)));
  assert.equal(row.prior,prev.length?avg(prev.map(x=>+x.position)):null);
  assert.equal(row.change,prev.length?row.prior-row.avgFinish:null);
  assert.equal(row.wins,hits.filter(x=>+x.position===1).length);
  assert.equal(row.podiums,hits.filter(x=>+x.position<=3).length);
  assert.equal(row.recent.length,hits.length);
  assert.deepEqual(row.recent.map(x=>x.finish),hits.map(x=>+x.position));
 }
 assert.deepEqual(model.recent.map(x=>[x.season,x.round]),recent.map(x=>[x.season,x.round]));
 assert(model.rows.every((r,i)=>i===0||r.avgFinish>=model.rows[i-1].avgFinish));
 const d=model.rows.find(r=>r.label==='Dmitri Franco');assert(d&&d.starts===1&&d.prior===null);
 console.log('Last',span,'rounds:',model.recent[0],model.recent.at(-1),'Top:',model.rows.slice(0,3).map(r=>[r.label,r.starts,r.avgFinish.toFixed(2),r.change?.toFixed(2)]));
}
assert(source.includes("['driver-form','Driver Form']"));
console.log('Driver form verified against independent 51-race archive; all recent windows, historical baselines, aliases, and missing starts.');
for(const span of [3,5,10]){
 const model=build(seasons,getRounds,span,n=>n==='GT4'?'Dmitri Franco':n,'qualifying');
 const raw=seasons.flatMap(s=>s.races.map((race,index)=>({s,index}))).filter(({s,index})=>s.drivers.some(d=>+d.results[index]?.position>0));
 const getQual=(name,list)=>list.flatMap(({s,index})=>{const r=s.drivers.find(d=>d.name===name)?.results[index];return Number.isInteger(+r?.qualifyingPosition)&&+r.qualifyingPosition>0?[+r.qualifyingPosition]:[];});
 for(const r of model.rows){
  const recent=getQual(r.name,raw.slice(-span)),prior=getQual(r.name,raw.slice(0,-span));
  const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
  assert.equal(r.starts,recent.length);assert.equal(r.avgQualifying,avg(recent));
  assert.equal(r.priorStarts,prior.length);assert.equal(r.prior,prior.length?avg(prior):null);
  assert.equal(r.change,prior.length?avg(prior)-avg(recent):null);
  assert.equal(r.poles,recent.filter(x=>x===1).length);
  assert.equal(r.top3,recent.filter(x=>x<=3).length);
  assert.deepEqual(r.recent.map(x=>x.qualifying).filter(x=>x!==null),recent);
 }
 assert(model.rows.every((r,i)=>i===0||r.avgQualifying>=model.rows[i-1].avgQualifying));
 console.log('Qualifying last',span,'rounds:',model.rows.slice(0,3).map(r=>[r.label,r.starts,r.avgQualifying.toFixed(2),r.change?.toFixed(2)]));
}
const synthetic=[{id:'1',name:'Season 1',races:[{name:'A'},{name:'B'},{name:'C'}],drivers:[
 {name:'A',results:[{position:2,qualifyingPosition:4},{position:1,qualifyingPosition:null},{position:2,qualifyingPosition:1}]},
 {name:'B',results:[{position:1,qualifyingPosition:1},{position:2,qualifyingPosition:2},{position:null,qualifyingPosition:3}]}
]}];
const qual=build(synthetic,getRounds,2,n=>n,'qualifying');
const qa=qual.rows.find(r=>r.name==='A'),qb=qual.rows.find(r=>r.name==='B');
assert.equal(qa.starts,1);assert.equal(qa.avgQualifying,1);assert.equal(qa.change,3);assert.equal(qa.recent[0].qualifying,null);
assert.equal(qb.starts,2);assert.equal(qb.avgQualifying,2.5);assert.equal(qb.change,-1.5);
assert.equal(qb.recent[1].finish,null);assert.equal(qb.avgFinish,2);
assert(source.includes('data-form-detail-key'));assert(!source.includes('>Recent finishes</th>'));
console.log('Qualifying form independently verified for all windows, missing positions and qualifying-only entries.');
