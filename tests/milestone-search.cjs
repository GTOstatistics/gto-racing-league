const assert=require('node:assert/strict'),fs=require('fs');
const ask=require('../questions.js');global.window={};require('../data.js');
const rows=[];let order=0;
for(const s of window.GTO_DATA.seasons)for(let i=0;i<s.races.length;i++){
 const race=s.races[i];
 for(const d of s.drivers){const r=d.results[i];if(!r?.position)continue;
 rows.push({driver:d.name,season:s.name,seasonId:s.id,year:+s.id||0,era:s.era,series:s.series,round:i+1,order,f:r.position,q:r.qualifyingPosition,pole:+!!r.pole,fl:+!!r.fastestLap,led:r.lapsLed||0,pts:r.points||0,bonus:+!!r.pole+ +!!r.fastestLap,mll:0,laps:20,category:'Gr.3',car:'Gr.3',track:'Test Track',race:s.name+' R'+(i+1)});
 }order++;
}
function expected(n,metric,filter=()=>true){
 const output=[];
 for(const name of new Set(rows.map(r=>r.driver))){
 const all=rows.filter(r=>r.driver===name&&filter(r));let total=0,idx=all.findIndex(r=>(total+=metric(r))>=n);
 if(idx>=0)output.push([name,idx+1,total]);
 }
 return output.sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0]));
}
function check(query,n,metric,filter){
 const a=ask(rows,query);
 assert.equal(a.milestone,true,query+' : '+JSON.stringify({key:a.key,title:a.title}));
 assert.deepEqual(a.list.map(r=>[r.name,r.score,r.achieved]),expected(n,metric,filter),query);
 a.list.forEach((r,i)=>{assert.equal(r.score,r.rows.length);assert.equal(r.rows.at(-1).milestoneTotal,r.achieved);assert.equal(r.rank,i&&r.score===a.list[i-1].score?a.list[i-1].rank:i+1);});
 return a;
}
for(const q of ['Quickest to reach 10 wins','Fastest to ten victories','Fewest races to earn 10 dubs','Who was first to hit their 10th win','Who got to 10 wins the fastest','Fastest to win ten races','How many races did it take to accumulate ten victories','Quickest 10 wins'])check(q,10,r=>+(r.f===1));
for(const q of ['fastest to twenty podiums','fewest starts to record 20 top three finishes','quickest to collect twenty rostrums'])check(q,20,r=>+(r.f<=3));
check('fastest to achieve five pole positions',5,r=>r.pole);
check('fastest to secure five qualifying victories',5,r=>r.pole);
check('quickest to achieve 3 fastest laps',3,r=>r.fl);
check('fastest to lead one hundred laps',100,r=>r.led);
check('least races to reach 100 laps led',100,r=>r.led);
check('quickest to 1,000 points',1000,r=>r.pts);
check('fastest to 20 starts',20,()=>1);
check('fastest to 5 P2 finishes',5,r=>+(r.f===2));
check('quickest to five top five starts',5,r=>+(r.q!=null&&r.q<=5));
check('quickest to earn 3 wins in season 4',3,r=>+(r.f===1),r=>r.seasonId==='4');
check('fewest starts to hit 5 victories in Stone age',5,r=>+(r.f===1),r=>r.era==='stone');
check('quickest to reach 999 wins',999,r=>+(r.f===1));
assert(!ask(rows,'most wins').milestone);assert(!ask(rows,'most fastest laps').milestone);
console.log('Verified milestone synonyms, cumulative counts, ties, chronology, historical scopes, thresholds and empty results.');

for(const [q,n,metric] of [
 ['Longest to reach 10 wins',10,r=>+(r.f===1)],['Slowest to hit ten victories',10,r=>+(r.f===1)],['Most races to earn 10 dubs',10,r=>+(r.f===1)],['Who needed the most starts to reach 20 podiums',20,r=>+(r.f<=3)],['Who reached 100 laps led slowest',100,r=>r.led]
]){
 const a=ask(rows,q);assert(a.milestone,q);assert.equal(a.asc,false,q);assert.match(a.title,/^Longest to/);
 const e=expected(n,metric).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 assert.deepEqual(a.list.map(r=>[r.name,r.score,r.achieved]),e,q);
}
assert(!ask(rows,'Longest winning streak').milestone);
assert(!ask(rows,'Most starts').milestone);
console.log('Longest milestones and inverse order verified; ordinary streaks unchanged.');
