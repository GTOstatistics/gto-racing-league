const assert=require('node:assert/strict');
const fs=require('node:fs');
const app=fs.readFileSync(require.resolve('../app.js'),'utf8');
global.window={};
require('../data.js');
const seasons=window.GTO_DATA.seasons;
const state={archiveScope:'5'}; // Real default: only one completed Season 5 race.
const seasonMatchesScope=(s,scope)=>scope==='all'||s.id===scope;
const enhAllRounds=(scope=state.archiveScope)=>seasons.filter(s=>seasonMatchesScope(s,scope)).flatMap(season=>season.races.map((race,roundIndex)=>({season,race,roundIndex})));
const rounds=enhAllRounds('all').filter(({season,roundIndex})=>season.drivers.some(d=>Number(d.results[roundIndex]?.position)>0));
const getSeason=()=>seasons.find(s=>s.id==='5');
const getScheduleRounds=s=>s.races.map((race,index)=>({race,index}));
const events={}, nodes={}, storage=new Map();
const localStorage={getItem:key=>storage.get(key)??null,setItem:(key,val)=>storage.set(key,val)};
const document={visibilityState:'visible',addEventListener:(event, cb)=>events[event]=cb,getElementById:id=>nodes[id]??=({addEventListener:(event,cb)=>events[id]=cb})};
const calls=[];
const page={GTO_LEAGUE:{openArchiveSection:(...args)=>calls.push(args)},addEventListener:(event, cb)=>events[event]=cb};
const keys=app.slice(app.indexOf('  const raceReplayIds'),app.indexOf('  function renderInlineTrackRounds'));
const snippet=app.slice(app.indexOf('  function randomRaceCandidate'),app.indexOf('  function previewShow'));
const fn=Function('window','document','location','seasons','enhAllRounds','getSeason','getScheduleRounds','enhResultHasFinish','localStorage','state','seasonMatchesScope',keys+snippet+';return {setupRandomRacePicker,randomRaceCandidate,raceReplayIds};');
const api=fn(page,document,{href:'https://example.com/?season=5&round=1#results'},seasons,enhAllRounds,getSeason,getScheduleRounds,e=>Number(e?.position)>0,localStorage,state,seasonMatchesScope);
assert.equal(rounds.length,112);
const eligible=rounds.filter(r=>api.raceReplayIds[r.season.id+':'+(r.roundIndex+1)]?.length);
assert.equal(eligible.length,110);
assert.equal(api.randomRaceCandidate([],null,()=>0),null);
assert.equal(api.randomRaceCandidate([1],1,()=>0),1);
assert.equal(api.randomRaceCandidate([1,2],1,()=>0),2);
const orig=Math.random; Math.random=()=>0;
try {
  api.setupRandomRacePicker();
  const replay=nodes['random-race-replay'];
  const initial=replay.href;
  assert.notEqual(initial,'https://www.youtube.com/watch?v=AsoKlmX-WS8');
  events['random-race-replay']();
  assert.equal(replay.href,initial,'first tap follows the prepared direct link');
  events['random-race-replay']();
  const second=replay.href;
  assert.notEqual(second,initial,'second tap picks a different race');
  // Reload and resume exclude the most recently opened replay.
  api.setupRandomRacePicker();
  assert.notEqual(replay.href,second);
  const loaded=replay.href;
  events.pageshow({persisted:true});
  assert.notEqual(replay.href,loaded);
  assert.notEqual(replay.href,second);
  const resumed=replay.href;
  events.visibilitychange();
  assert.equal(replay.href,resumed);
  const valid=new Set(eligible.map(r=>'https://www.youtube.com/watch?v='+api.raceReplayIds[r.season.id+':'+(r.roundIndex+1)][0]));
  // Sample the full range using deterministic values, even with Season 5 selected.
  const drawn=new Set();
  for(let k=0;k<400;k++){
    Math.random=()=>((k*0.61803398875)%1);
    events['random-race-replay']();
    assert(valid.has(replay.href));
    drawn.add(replay.href);
  }
  assert.equal(drawn.size,110);
  Math.random=()=>0;
  events['random-race-results']();
  const firstResult=calls.at(-1);
  assert.notEqual(firstResult[1].season,'5');
  events['random-race-results']();
  assert.notDeepEqual(calls.at(-1),firstResult);
  assert.equal(state.archiveScope,'5','replay does not change archive filter');
} finally {Math.random=orig}
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
assert.match(html,/<a id="random-race-replay" rel="noreferrer">Random Replay<\/a>/);
assert.ok(!snippet.includes('window.open'), 'replay must be a normal link, not a popup');
console.log('All 110 linked races reachable with Season 5 selected; direct YouTube anchor, repeated taps, reload, page restore, and all-time random results verified.');
