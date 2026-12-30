const assert=require('node:assert/strict');
global.window={};require('../data.js');
const seasons=window.GTO_DATA.seasons;
const get=(id,round,name)=>seasons.find(s=>s.id===String(id)).drivers.find(d=>d.name===name).results[round-1];
for (const [id,r,name,p,q,l] of [[1,1,'CJ Howell',3,1,0],[1,8,'Dom Canthold',9,14,0],[1,9,'Dom Canthold',9,3,2],[3,11,'Issac Newton',6,5,0],[3,12,'Issac Newton',12,13,0],[4,5,'Alex Reji',8,8,0],[4,8,'Deacon Raben',13,12,0],[4,9,'Ricky69',12,13,0],[4,9,'Jonaferrari',15,14,0],[4,10,'Mr.Smith',10,15,0],[4,11,'Drifting Derpy',8,12,0],[4,13,'Jspeed01',10,10,0]]) {
 const a=get(id,r,name); assert.deepEqual([a.position,a.qualifyingPosition,a.lapsLed,a.points,a.pole],[p,q,l,80-5*p,q===1]);
}
for(const [id,r,name,q] of [[1,9,'Matt Puleo',14],[4,9,'Peter Braxton',12],[4,11,'Jack Mckevitt',9],[4,11,'Gavyn Morrison',null]]) assert.equal(get(id,r,name).qualifyingPosition,q);
for (const [name,starts] of [['CJ Howell',11],['Alex Reji',3]]) assert.equal(seasons.reduce((sum,s)=>sum+s.drivers.filter(d=>d.name===name).reduce((n,d)=>n+d.results.filter(r=>r.position>0).length,0),0),starts);
for(const s of seasons) { assert.equal(new Set(s.drivers.map(d=>d.name)).size,s.drivers.length); for(let i=0;i<s.races.length;i++){const rs=s.drivers.map(d=>d.results[i]);const ps=rs.map(r=>r?.position).filter(p=>p>0).sort((a,b)=>a-b);if(ps.length) assert.deepEqual(ps,Array.from({length:ps.length},(_,j)=>j+1),s.id+':'+(i+1));const qs=rs.map(r=>r?.qualifyingPosition).filter(q=>q>0);assert.equal(new Set(qs).size,qs.length,s.id+':'+(i+1));}}
console.log('All 12 missing finishes, confirmed qualifying corrections, aliases and contiguous results verified.');

assert.equal(get(1,10,'Javin Tucker').lapsLed,12);
assert.equal(get(1,10,'Colin Mckevitt').lapsLed,12);
assert.equal(seasons.find(s=>s.id==='1').drivers.reduce((n,d)=>n+(d.results[9]?.lapsLed||0),0),50);

for(const [id,round,name,laps] of [[1,8,'Matt Puleo',1],[1,8,'Dante Quarato',12],[1,9,'Matt Puleo',0],[3,11,'Austin',12]])assert.equal(get(id,round,name).lapsLed,laps);
for(const s of seasons.filter(s=>!s.historical))for(let i=0;i<s.races.length;i++){
 const rs=s.drivers.map(d=>d.results[i]).filter(r=>r?.position>0);
 if(!rs.length)continue;
 const laps=Number(s.races[i].label?.match(/\((\d+)\s+Laps\)/i)?.[1]);
 assert.equal(rs.reduce((n,r)=>n+(r.lapsLed||0),0),laps,s.id+':'+(i+1));
}
