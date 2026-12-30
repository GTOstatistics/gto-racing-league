const assert=require('node:assert/strict'),fs=require('fs');
global.window={};require('../data.js');const seasons=window.GTO_DATA.seasons;
const src=fs.readFileSync('app.js','utf8'),css=fs.readFileSync('preview.css','utf8');
const defs=src.slice(src.indexOf('  const archiveGroups'),src.indexOf('  function selectPreviewSeason'));
const api=Function('seasons','const state={seasonIndex:getDefaultSeasonIndex()};const escapeHtml=s=>s;const getArchiveRounds=s=>s.races.map((race,index)=>({race,index}));const getChampionshipBonus=()=>({totalBonusPoints:0});const raceFinishPoints=r=>r.points;'+defs+'return {state,scopeOptions,scopeIsAggregate,aggregateSeason,scopedSeasons,getDefaultSeasonIndex};')(seasons);
assert.equal(api.state.archiveScope,'5');
assert.match(api.scopeOptions(api.state.archiveScope),/value="5" selected>Season 5</);
assert(!api.scopeIsAggregate());
for(const [scope,rounds,starts] of [['all',112,1034],['stone',50,331],['golden',62,703],['weekly',20,126],['touring',20,123]]){
 api.state.archiveScope=scope;assert(api.scopeIsAggregate());const agg=api.aggregateSeason(scope);assert.equal(agg.races.length,rounds);assert.equal(agg.drivers.flatMap(d=>d.results).filter(r=>r.position>0).length,starts);
}
assert(src.includes("url.searchParams.set('scope',state.archiveScope)"));
assert(src.includes("requestedScope==='all'"));
assert(css.includes('left: var(--standings-pos-width'));
assert(src.includes("first.offsetWidth+'px'"));
console.log('Season 5 default, full aggregate scopes, URL persistence, sticky offset.');
