const assert=require('node:assert/strict');
const ask=require('../questions.js');
global.window={};require('../data.js');;window.GTO_DATA.seasons=window.GTO_DATA.seasons.filter(s=>!s.historical);
let order=0;
const rows=[];
for(const s of window.GTO_DATA.seasons)for(const [i,race] of s.races.entries()){
  const entered=s.drivers.filter(d=>Number(d.results[i]?.position)>0);
  if(!entered.length)continue;
  for(const d of entered){const r=d.results[i];rows.push({driver:d.name==='GT4'?'Dmitri Franco':d.name,year:+s.id,round:i+1,order,track:race.name,car:'Gr.3',f:Number(r.position),pole:+!!r.pole});}
  order++;
}
assert.equal(order,51);
function exhaustive(data,award){
  const sequence=[...new Set(data.map(d=>d.order))].sort((a,b)=>a-b).map(o=>{
    const matches=data.filter(d=>d.order===o&&(award==='pole'?d.pole===1:d.f===1));
    return matches.length===1?matches[0]:null;
  });
  const all=[];
  for(let a=0;a<sequence.length;a++){
    let end=a;const seen=new Set();
    for(;end<sequence.length;end++){
      const row=sequence[end];if(!row||seen.has(row.driver))break;
      seen.add(row.driver);
    }
    if(end>a)all.push(sequence.slice(a,end));
  }
  // Retain only windows not strictly contained in another.
  return all.filter(a=>!all.some(b=>b.length>a.length&&b[0].order<=a[0].order&&b.at(-1).order>=a.at(-1).order)).sort((a,b)=>b.length-a.length||a[0].order-b[0].order);
}
for(const [award,queries] of [
 ['wins',['longest streak of different winners','longest run of unique winners','most consecutive distinct winners','different winners']],
 ['pole',['longest streak of different poles','different poles','longest streak of different pole sitters','longest sequence of unique qualifying winners','most consecutive distinct poles']]
]){
 const expected=exhaustive(rows,award);
 for(const query of queries){
  const result=ask(rows,query);
  assert(result.distinctRuns,query);assert.equal(result.award,award);
  assert.deepEqual(result.runs.map(r=>r.rows.map(d=>d.order)),expected.map(r=>r.map(d=>d.order)),query);
  assert(result.runs.every(r=>new Set(r.rows.map(d=>d.driver)).size===r.score),query);
  assert.equal(result.runs[0].rank,1);
 }
 const scoped=ask(rows,queries[0]+' season 4');
 assert.deepEqual(scoped.runs.map(r=>r.rows.map(d=>d.order)),exhaustive(rows.filter(r=>r.year===4),award).map(r=>r.map(d=>d.order)));
 console.log(award,expected.filter(r=>r.length===expected[0].length).map(r=>({length:r.length,from:'S'+r[0].year+'R'+r[0].round,to:'S'+r.at(-1).year+'R'+r.at(-1).round,names:r.map(d=>d.driver)})));
}
const sample=['A','B','C','B','D',null,'E','F','G','H'].flatMap((driver,order)=>[{driver:driver||'Other',order,year:1,round:order+1,car:'Gr.3',track:'Spa',f:1,pole:driver?1:0}]);
const pole=ask(sample,'different poles');
assert.deepEqual(pole.runs.map(r=>r.score),[4,3,3]);assert.deepEqual(pole.runs.map(r=>r.rows.map(d=>d.driver)),[['E','F','G','H'],['A','B','C'],['C','B','D']]);
assert(!ask(rows,'longest winning streak').distinctRuns);
assert(!ask(rows,'most poles').distinctRuns);
console.log('Verified maximal nonrepeating streaks, overlapping runs, missing awards, season scope and normal queries.');
