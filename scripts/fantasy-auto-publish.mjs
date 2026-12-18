import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { pathToFileURL } from 'node:url';

const base = 'https://vgyovudlmcpdimvpesuq.supabase.co';
const seasonId = '5';
const int = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
export function buildPayloads(source, revision) {
  const context = { window: {} };
  runInNewContext(source, context, { timeout: 2000, codeGeneration: { strings: false, wasm: false } });
  const season = structuredClone(context.window.GTO_DATA)?.seasons.find(s => s.id === seasonId);
  if (!season?.scoring || !season.races?.length) throw new Error('Official Season 5 data not found.');
  const cfg = season.scoring;
  return season.races.flatMap((race, i) => {
    if (!i || !Object.hasOwn(race, 'fantasyFinalized')) return [];
    const tag = race.fantasyFinalized;
    const fail = msg => { throw new Error('Round ' + (i + 1) + ': ' + msg); };
    if (!tag || !int(tag.classified, 1, 15) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(tag.lineupCutoffUtc)
      || !Number.isFinite(Date.parse(tag.lineupCutoffUtc)) || Date.parse(tag.lineupCutoffUtc) >= Date.now()) {
      fail('approved finisher count and pre-race deadline required.');
    }
    const entries = season.drivers.flatMap(d => d.results?.[i]?.position != null ? [{ name: d.name, ...d.results[i] }] : []);
    if (entries.length !== tag.classified) fail('published finishers do not match the approved count.');
    const names = new Set(); const qualifying = new Set();
    entries.sort((a,b) => a.position-b.position);
    for (const [index, row] of entries.entries()) {
      const name = row.name?.trim().toLowerCase();
      if (!name || names.has(name) || row.position !== index + 1
        || (row.qualifyingPosition != null && (!int(row.qualifyingPosition, 1, 15) || qualifying.has(row.qualifyingPosition)))
        || (row.lapsLed != null && !int(row.lapsLed, 0, 9999))
        || typeof row.pole !== 'boolean' || typeof row.fastestLap !== 'boolean') fail('invalid or duplicate result.');
      names.add(name); if(row.qualifyingPosition != null) qualifying.add(row.qualifyingPosition);
    }
    if (entries.filter(r=>r.pole).length > 1 || entries.filter(r=>r.fastestLap).length > 1) fail('duplicate bonus flags.');
    const allLaps = season.drivers.map(d => d.results?.[i]?.lapsLed ?? 0);
    if (!allLaps.every(n=>int(n,0,9999))) fail('invalid laps led.');
    const totalLaps = Number((race.label || '').match(/\((\d+)\s*laps?\)/i)?.[1]);
    if (Number.isFinite(totalLaps) && allLaps.reduce((s,n)=>s+n,0) > totalLaps) fail('laps led exceed official race length.');
    const most = Math.max(...allLaps);
    const official_results = entries.map(row=>{
      const lapLead = row.lapsLed??0;
      const points = cfg.baseMax + 1 - row.position + (cfg.podium[row.position] || 0)
        + (row.pole ? cfg.pole : 0) + (row.fastestLap ? cfg.fastestLap : 0)
        + (row.pole && (row.invertedField === true || race.invertedField === true) ? cfg.invert : 0)
        + (lapLead > 0 && lapLead === most ? cfg.mostLapsLed : 0);
      if (!int(points,0,999)) fail('official points could not be verified.');
      return { driver_name:row.name, finishing_position:row.position, official_race_points:points,
        qualifying_position:row.qualifyingPosition??null, laps_led:lapLead, pole:row.pole, fastest_lap:row.fastestLap };
    });
    return [{ requested_season:seasonId, requested_index:i, official_race_name:race.name, lineup_cutoff:tag.lineupCutoffUtc,
      expected_results:tag.classified, official_results, source_revision:revision }];
  });
}

export async function main({dryRun,revision,fetchFn=fetch,env=process.env}={}) {
  const payloads=buildPayloads(readFileSync(new URL('../data.js',import.meta.url),'utf8'),revision);
  if(dryRun){for(const p of payloads) console.log('Validated Round '+(p.requested_index+1)+' ('+p.expected_results+' classified finishers).');return;}
  if(!/^[a-f0-9]{40}$/.test(revision||'')) throw new Error('Expected a Git commit revision.');
  if(!/^[a-f0-9]{64}$/.test(env.GTO_FANTASY_AUTOMATION_TOKEN||'') || !env.GTO_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('Fantasy publication credentials are not configured.');
  }
  const submit=p=>fetchFn(base+'/rest/v1/rpc/fantasy_auto_finalize_race',{
    method:'POST', redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{apikey:env.GTO_SUPABASE_PUBLISHABLE_KEY,'content-type':'application/json'},
    body:JSON.stringify({...p,automation_token:env.GTO_FANTASY_AUTOMATION_TOKEN})
  });
  // Season 0 and round -1 are always rejected before any race is read or changed.
  // An authenticated exclusion confirms the GitHub credential and database agree.
  const probe=await submit({requested_season:'0',requested_index:-1,official_race_name:'',
    lineup_cutoff:null,expected_results:null,official_results:[],source_revision:revision});
  const probeResult=await probe.json().catch(()=>null);
  if(probe.status!==400 || probeResult?.message!=='Round excluded from automatic publication.'){
    throw new Error('Fantasy credential or exclusion check failed (HTTP '+probe.status+'). No results submitted.');
  }
  console.log('Fantasy connection verified; the excluded-round check changed no data.');
  if(!payloads.length) { console.log('No new Season 5 rounds marked final for Fantasy; Daytona is excluded.'); return; }
  const statusOk = new Set(['scored','already_scored','canceled']);
  let needsReview=false;
  for(const p of payloads) {
    const response=await submit(p);
    if(!response.ok){console.error('Round '+(p.requested_index+1)+': publication endpoint returned HTTP '+response.status+'.');needsReview=true;continue;}
    const {status}=await response.json();
    console.log('Round '+(p.requested_index+1)+': '+status);
    if(!statusOk.has(status)) needsReview=true;
  }
  if(needsReview) throw new Error('A Fantasy round needs review. See status above.');
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  main({dryRun:process.argv.includes('--dry-run'),revision:process.env.GITHUB_SHA}).catch(e=>{console.error(e.message);process.exitCode=1;});
}
