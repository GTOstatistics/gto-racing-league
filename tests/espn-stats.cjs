const assert=require('node:assert/strict');
const api=require('../espn-stats.js');
global.window={};require('../data.js');;window.GTO_DATA.seasons=window.GTO_DATA.seasons.filter(s=>!s.historical);require('../track-leaderboards.js');
const track=r=>window.GTO_TRACK_STATS.trackName(r.historyTrack?{name:r.historyTrack}:r);
const car=r=>/\(drafting\)/i.test(r.name)?'Drafting':'Other';
const boards=api.build(window.GTO_DATA.seasons,track,car);
const expected=[
 ['even-gains','Rashad Metze',26,18],
 ['bounce-back','Bard Wurton',11,16],
 ['return-improvement','Landon Beech',3.8,5],
 ['fastest-back','Bard Wurton',2,9],
 ['led-no-win','Colin Mckevitt',91,19],
 ['drafting-gains','Javin Tucker',33,13],
 ['three-gains','Dante Quarato',5,19],
 ['nonpodium-gains','Dante Quarato',39,22],
 ['even-bounceback','David Pinkston',24/7,16],
 ['repeat-led','Colin Mckevitt',88,16],
 ['led-after-bottom-half','Bard Wurton',44,17],
 ['led-from-outside-top5','Dante Quarato',10,17],
 ['missed-race-return','Dante Quarato',10/3,12],
 ['qualify-after-bottom-half','Colin Mckevitt',11,15],
 ['odd-laps-no-podium','Bard Wurton',40,19],
 ['consecutive-improvement','Colin Mckevitt',9,17],
 ['first-visit-top5','Dante Quarato',9,16],
 ['fastest-no-podium','David Pinkston',4,13],
 ['top5-after-p8','Colin Mckevitt',8,15],
 ['three-place-bounce-no-win','Bard Wurton',11,17]
];
assert.equal(boards.length,20);
for(const [i,b] of boards.entries()){
 const [id,name,score,count]=expected[i];
 assert.equal(b.id,id);
 assert.equal(b.rows.length,count);
 assert.equal(b.rows[0].name,name);
 assert.equal(b.rows[0].score,score);
 assert(b.rows.length>=5);
 for(const [j,r] of b.rows.entries()){
  const raw=r.matches.reduce((n,m)=>n+m.value,0);
  assert.equal(r.score,b.mean?raw/r.count:raw);
  assert(r.matches.every(m=>m.race.f>0&&m.race.round>0));
  assert(r.count>=(b.min||1));
  assert(r.score>0);
  if(j){let last=b.rows[j-1];assert(b.asc?last.score<=r.score:last.score>=r.score);assert.equal(r.rank,last.score===r.score?last.rank:j+1);}
 }
}
const board=id=>boards.find(b=>b.id===id);
assert.deepEqual(board('fastest-back').rows.filter(r=>r.rank===1).map(r=>r.name),['Bard Wurton','David Pinkston','Gavyn Morrison','Nicholas Collier']);
assert.equal(board('drafting-gains').rows.find(r=>r.name==='Peter Braxton').score,16);
assert.equal(board('nonpodium-gains').rows.find(r=>r.name==='Zay Smitty').score,24);
assert.equal(board('three-gains').rows.find(r=>r.name==='Bard Wurton').rank,2);
assert.equal(board('led-from-outside-top5').rows.find(r=>r.name==='Ike Klockman').rank,2);
assert.equal(board('missed-race-return').rows.find(r=>r.name==='Cross Alberti').score,4.5);
assert.equal(board('missed-race-return').rows.find(r=>r.name==='Cross Alberti').rank,2);
assert.equal(board('consecutive-improvement').rows.find(r=>r.name==='Jack Mckevitt').rank,1);
assert.equal(board('fastest-no-podium').rows.find(r=>r.name==='Nicholas Collier').rank,3);
assert.equal(board('top5-after-p8').rows.find(r=>r.name==='Cross Alberti').rank,3);
assert.equal(board('three-place-bounce-no-win').rows.find(r=>r.name==='Colin Mckevitt').rank,1);
for(const r of board('missed-race-return').rows)for(const {race:x} of r.matches)assert(x.order>x.prev.order+1);
for(const r of board('consecutive-improvement').rows)for(const {race:x} of r.matches)assert(x.prev2.f>x.prev.f&&x.prev.f>x.f);
for(const id of ['led-after-bottom-half','qualify-after-bottom-half'])for(const r of board(id).rows)for(const {race:x} of r.matches)assert(x.prev.f>Math.ceil(x.prev.field/2));
const synthetic=[{id:'1',name:'S1',races:[{name:'A'},{name:'B'},{name:'A'},{name:'B'},{name:'A'}],drivers:[{name:'A',results:[{position:12,qualifyingPosition:null,lapsLed:3},{position:7,qualifyingPosition:10},{position:4,qualifyingPosition:9,lapsLed:2},{position:null,qualifyingPosition:12,lapsLed:100},{position:1,qualifyingPosition:2,lapsLed:4}]}]}];
const syn=api.build(synthetic,r=>r.name,()=> 'Drafting');const sb=id=>syn.find(b=>b.id===id);
assert.equal(sb('even-gains').rows[0].score,3);
assert.equal(sb('bounce-back').rows[0].score,1);
assert.equal(sb('repeat-led').rows[0].score,5);
assert.equal(sb('return-improvement').rows.length,0);
assert.equal(sb('led-no-win').rows[0].score,5);
assert.equal(sb('fastest-back').rows.length,0);
console.log('All twenty career boards independently checked against known results, ranks, raw contributions, ties and missing positions.');
