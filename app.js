(() => {
  const { seasons, pointsSystem } = window.GTO_DATA;
  const state = { seasonIndex: getDefaultSeasonIndex(), explicitSeason: false, roundIndex: 0, sortKey: 'championshipPosition', sortDirection: 'asc', selectedDriver: null, profileSummarySortKey: 'seasonIndex', profileSummarySortDirection: 'desc', profileH2HSortKey: 'raceMeetings', profileH2HSortDirection: 'desc', profileCarSortKey: 'avgFinish', profileCarSortDirection: 'asc', profileLogSortKey: 'seasonIndex', profileLogSortDirection: 'desc', recordType: 'race', recordPosition: '1', carClass: null, carSortKey: 'overall', carSortDirection: 'desc', leadPeriod: 'overall', leadSortKey: 'percentage', leadSortDirection: 'desc', trackSortKey: 'overall', trackSortDirection: 'desc' };
  const archiveGroups = [
    {id:'stone',label:'Stone age',test:s=>s.era==='stone'},
    {id:'golden',label:'Golden era',test:s=>s.era==='golden'},
    {id:'weekly',label:'Weekly Series',test:s=>s.series==='weekly'},
    {id:'touring',label:'Touring Series',test:s=>s.series==='touring'},
    {id:'strictly-stock',label:'Strictly Stock',test:s=>s.series==='strictly-stock'},
    {id:'time-trials',label:'Time Trials',test:s=>s.series==='time-trials'}
  ];
  state.archiveScope=seasons[state.seasonIndex].id;
  const scopeLabel=id=>archiveGroups.find(g=>g.id===id)?.label||seasons.find(s=>s.id===id)?.name||'All seasons';
  function seasonMatchesScope(season,scope='all') {
    if(scope===null||scope===undefined||scope==='all'||scope==='overall')return true;
    if(typeof scope==='number')return seasons[scope]===season;
    const group=archiveGroups.find(g=>g.id===scope);
    return group?group.test(season):season.id===scope;
  }
  function scopedSeasons(scope=state.archiveScope){return seasons.filter(s=>seasonMatchesScope(s,scope));}
  function scopeOptions(selected='all',includeAll=true){
    const opt=(id,label)=>'<option value="'+escapeHtml(id)+'"'+(selected===id?' selected':'')+'>'+escapeHtml(label)+'</option>';
    return (includeAll?opt('all','All seasons'):'')+'<optgroup label="Eras and series">'+archiveGroups.filter(g=>g.id!=='time-trials').map(g=>opt(g.id,g.label)).join('')+opt('time-trials','Time Trials')+'</optgroup><optgroup label="Individual seasons">'+seasons.filter(s=>s.id!=='time-trials').map(s=>opt(s.id,s.name)).join('')+'</optgroup>';
  }
  const aggregateCache=new Map();
  function aggregateSeason(scope){
    if(aggregateCache.has(scope))return aggregateCache.get(scope);
    const sources=scopedSeasons(scope),rounds=sources.flatMap(s=>getArchiveRounds(s).filter(({index})=>s.drivers.some(d=>d.results[index]?.position>0)).map(({race,index})=>({season:s,race,index})));
    const names=[...new Set(sources.flatMap(s=>s.drivers.map(d=>d.name)))];
    const agg={id:'scope-'+scope,name:scopeLabel(scope),aggregate:true,noBonus:true,
      races:rounds.map(({season,race,index})=>({...race,originalSeasonId:season.id,originalRoundIndex:index,label:season.name+' · R'+(index+1)+' · '+(race.label||''),name:race.name})),
      drivers:names.map(name=>({name,results:rounds.map(({season,index})=>{const r=season.drivers.find(d=>d.name===name)?.results[index];return r?{...r,points:raceFinishPoints({...r,roundIndex:index},season),sourceBonus:getChampionshipBonus({...r,roundIndex:index},season)}:{position:null,qualifyingPosition:null,points:0,lapsLed:null,pole:false,fastestLap:null};})}))};
    aggregateCache.set(scope,agg);return agg;
  }
  function scopeIsAggregate(){return !seasons.some(s=>s.id===state.archiveScope);}
  // A schedule alone does not mean Season 5 has started.
  function getDefaultSeasonIndex() {
    const season5 = seasons.findIndex((season) => season.id === '5');
    if (season5 >= 0 && seasons[season5].drivers.some((driver) => driver.results.some((result) => Number(result?.position) > 0))) return season5;
    return Math.max(0, seasons.findIndex((season) => season.id === '4'));
  }
  function selectPreviewSeason(index) {
    state.seasonIndex = index;
    state.archiveScope = seasons[index].id;
    state.explicitSeason = true;
    state.standingsMode = seasonHasPointDrops(getSeason()) ? 'drops' : 'full';
  }
  const elements = {
    tabs: document.querySelector('#season-tabs'), summary: document.querySelector('#season-summary'), statCards: document.querySelector('#stat-cards'),
    standingsHeaders: document.querySelector('#standings-headers'), standings: document.querySelector('#standings-body'), standingsSortStatus: document.querySelector('#standings-sort-status'), standingsViewControls: document.querySelector('#standings-view-controls'), constructorsContent: document.querySelector('#constructors-content'),
    raceCards: document.querySelector('#race-cards'), roundSelect: document.querySelector('#round-select'), roundResults: document.querySelector('#round-results'),
    driverSelect: document.querySelector('#driver-select'), driverProfile: document.querySelector('#driver-profile-content'),
    carClassTabs: document.querySelector('#car-class-tabs'), carClassContent: document.querySelector('#car-class-content'),
    recordTypeTabs: document.querySelector('#record-type-tabs'), recordPositionTabs: document.querySelector('#record-position-tabs'), records: document.querySelector('#records-content'),
    leadPeriodTabs: document.querySelector('#lead-period-tabs'),
    pointsSystem: document.querySelector('#points-system'),
  };
  const number = new Intl.NumberFormat('en-US');
  const sortDefaults = { championshipPosition: 'asc', name: 'asc', overall: 'desc', points: 'desc', totalBonusPoints: 'desc', invertPoints: 'desc', wins: 'desc', podiums: 'desc', poles: 'desc', fastestLaps: 'desc', completed: 'desc', avgFinish: 'asc', avgQualifying: 'asc', lapsLed: 'desc', lapsLedPercentage: 'desc' };
  const sortLabels = { championshipPosition: 'championship position', name: 'driver', points: 'points', totalBonusPoints: 'total bonus points', invertPoints: 'invert points', wins: 'wins', podiums: 'podiums', poles: 'pole positions', fastestLaps: 'fastest laps', completed: 'starts', avgFinish: 'average finish', avgQualifying: 'average qualifying position', lapsLed: 'laps led', lapsLedPercentage: 'laps led percentage' };
  const escapeHtml = (value) => String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));
  const position = (value) => value === null || value === undefined ? '—' : `P${value}`;
  const average = (value) => value === null || value === undefined ? '—' : value.toFixed(1);
  const getSeason = () => scopeIsAggregate()?aggregateSeason(state.archiveScope):seasons[state.seasonIndex];
  const carClassOrder = ['Gr.1', 'Gr.2', 'Gr.3', 'Gr.4', 'Dirt', 'Karts', 'Formula', 'Drafting', 'Short Track', 'Silvia', 'One-off'];
  const carClassNames = { 'gr.1': 'Gr.1', 'gr.2': 'Gr.2', 'gr.3': 'Gr.3', 'gr.4': 'Gr.4', dirt: 'Dirt', karts: 'Karts', formula: 'Formula', drafting: 'Drafting' };
  function getCarClass(race) {
    if(race.eventType==='time-trial')return null;
    if(race.carClass)return race.carClass;
    const match = (race.name || '').match(/\(([^)]+)\)/);
    const raw = match ? match[1].trim().toLowerCase().replace(/\s+/g, '') : '';
    const label = ['superformula', 'f3500'].includes(raw) ? 'formula' : raw;
    return carClassNames[label] || 'One-off';
  }
  function getRoundLaps(race) {
    const match = (race.label || '').match(/\((\d+)\s*laps?\)/i);
    return match ? Number(match[1]) : null;
  }
  function getArchiveRounds(season) {
    if (season.scheduleOnly) return season.races.map((race, index) => ({ race, index })).filter(({ index }) => season.drivers.some((driver) => driver.results[index]?.position !== null && driver.results[index]?.position !== undefined));
    return season.races.map((race, index) => ({ race, index })).filter(({ index }) => season.id !== '1' || season.drivers.some((driver) => driver.results[index]?.position !== null && driver.results[index]?.position !== undefined));
  }
  function getScheduleRounds(season) {
    return season.scheduleOnly ? season.races.map((race, index) => ({ race, index })) : getArchiveRounds(season);
  }
  function getParticipationLapStats(entries) {
    const eligible = entries.filter((entry) => entry.position !== null && entry.position !== undefined && entry.race.lapDataKnown!==false && getRoundLaps(entry.race));
    const eligibleLaps = eligible.reduce((total, entry) => total + getRoundLaps(entry.race), 0);
    const lapsLed = eligible.reduce((total, entry) => total + (entry.lapsLed || 0), 0);
    return { eligibleLaps, lapsLedPercentage: eligibleLaps ? lapsLed / eligibleLaps * 100 : null };
  }

  function getStats(results) {
    const completed = results.filter((result) => result.position !== null && result.position !== undefined);
    const qualifying = results.filter((result) => result.qualifyingPosition !== null && result.qualifyingPosition !== undefined);
    const positionCounts = Object.fromEntries(Array.from({ length: 15 }, (_, index) => [index + 1, 0]));
    const qualifyingCounts = Object.fromEntries(Array.from({ length: 15 }, (_, index) => [index + 1, 0]));
    completed.forEach((result) => { if (result.position <= 15) positionCounts[result.position] += 1; });
    qualifying.forEach((result) => { if (result.qualifyingPosition <= 15) qualifyingCounts[result.qualifyingPosition] += 1; });
    return {
      completed, qualifying, positionCounts, qualifyingCounts,
      points: results.reduce((total, result) => total + (result.points || 0), 0),
      wins: positionCounts[1], podiums: completed.filter((result) => result.position <= 3).length,
      poles: results.filter((result) => result.pole).length, fastestLaps: results.filter((result) => result.fastestLap).length,
      lapsLed: results.reduce((total, result) => total + (result.lapsLed || 0), 0),
      avgFinish: completed.length ? completed.reduce((total, result) => total + result.position, 0) / completed.length : null,
      avgQualifying: qualifying.length ? qualifying.reduce((total, result) => total + result.qualifyingPosition, 0) / qualifying.length : null,
    };
  }

  const championshipPointDrops = { '3': 2, '4': 3 };
  const championshipInvertBonus = 4;
  const championshipInvertRounds = { '4': new Set([8, 9, 10, 11, 12]) };
  function seasonHasPointDrops(season) { return Boolean(championshipPointDrops[season.id]); }
  function finishingPoints(season, position) {
    const place = Number(position);
    if (!Number.isInteger(place) || place < 1 || place > (season.scoring?.baseMax || 15)) return 0;
    return season.scoring ? season.scoring.baseMax + 1 - place + (season.scoring.podium[place] || 0) : (pointsSystem[place] || 0);
  }
  function hasInversion(entry, season) {
    return Boolean(entry.pole && (championshipInvertRounds[season.id]?.has(entry.roundIndex) ||
      (season.scoring && (entry.invertedField === true || season.races[entry.roundIndex]?.invertedField === true))));
  }
  const mostLapsLedBySeason = new WeakMap();
  function mostLapsLed(season, index) {
    if (!mostLapsLedBySeason.has(season)) mostLapsLedBySeason.set(season, new Map());
    const rounds = mostLapsLedBySeason.get(season);
    if (!rounds.has(index)) rounds.set(index, season.drivers.reduce((max, driver) => Math.max(max, Number(driver.results[index]?.lapsLed) || 0), 0));
    return rounds.get(index);
  }
  function raceFinishPoints(entry, season) { return season.scoring ? finishingPoints(season, entry.position) : (entry.points || 0); }
  function raceChampionshipPoints(entry, season) { return raceFinishPoints(entry, season) + getChampionshipBonus(entry, season).totalBonusPoints; }
  function getChampionshipBonus(entry, season) {
    if(season.aggregate&&entry.sourceBonus)return entry.sourceBonus;
    if(season.noBonus)return {fastestLapPoints:0,polePoints:0,invertPoints:0,lapsLedPoints:0,totalBonusPoints:0};
    const fastestLapPoints = entry.fastestLap ? (season.scoring?.fastestLap ?? 1) : 0;
    const polePoints = entry.pole ? (season.scoring?.pole ?? 1) : 0;
    const invertPoints = hasInversion(entry, season) ? (season.scoring?.invert ?? championshipInvertBonus) : 0;
    const lapsLedPoints = season.scoring && Number(entry.lapsLed) > 0 && Number(entry.lapsLed) === mostLapsLed(season, entry.roundIndex) ? season.scoring.mostLapsLed : 0;
    return { fastestLapPoints, polePoints, invertPoints, lapsLedPoints, totalBonusPoints: fastestLapPoints + polePoints + invertPoints + lapsLedPoints };
  }
  function getDroppedChampionshipIndexes(entries, dropCount) {
    if (!dropCount) return new Set();
    return new Set(entries.map((entry, index) => ({ entry, index })).sort((a, b) => {
      const aMissed = a.entry.position === null || a.entry.position === undefined;
      const bMissed = b.entry.position === null || b.entry.position === undefined;
      if (aMissed !== bMissed) return aMissed ? -1 : 1;
      return (b.entry.position || 0) - (a.entry.position || 0) || (a.entry.championshipPoints || 0) - (b.entry.championshipPoints || 0) || a.index - b.index;
    }).slice(0, dropCount).map(({ index }) => index));
  }
  function calculateStandings(season, { applyChampionshipPointDrops = false, applyChampionshipBonusPoints = false, rounds = getArchiveRounds(season), dropRoundsByDriver, pointDropCount = championshipPointDrops[season.id] || 0 } = {}) {
    return season.drivers.map((driver) => {
      const entries = rounds.map(({ race, index }) => {
        const result = { ...driver.results[index], race, roundIndex: index };
        const bonuses = applyChampionshipBonusPoints ? getChampionshipBonus(result, season) : { fastestLapPoints: 0, polePoints: 0, invertPoints: 0, totalBonusPoints: 0 };
        const points = raceFinishPoints(result, season);
        return { ...result, ...(season.scoring ? { points } : {}), ...bonuses, championshipPoints: points + bonuses.totalBonusPoints };
      });
      const stats = getStats(entries);
      const droppedRoundIds = applyChampionshipPointDrops
        ? dropRoundsByDriver?.get(driver.name) ?? new Set([...getDroppedChampionshipIndexes(entries, pointDropCount)].map((index) => entries[index].roundIndex))
        : new Set();
      const credited = entries.filter((entry) => !droppedRoundIds.has(entry.roundIndex));
      const pointTotals = credited.reduce((totals, entry) => ({
        basePoints: totals.basePoints + (entry.points || 0),
        fastestLapPoints: totals.fastestLapPoints + entry.fastestLapPoints,
        polePoints: totals.polePoints + entry.polePoints,
        invertPoints: totals.invertPoints + entry.invertPoints,
        totalBonusPoints: totals.totalBonusPoints + entry.totalBonusPoints,
        points: totals.points + entry.championshipPoints
      }), { basePoints: 0, fastestLapPoints: 0, polePoints: 0, invertPoints: 0, totalBonusPoints: 0, points: 0 });
      return { ...driver, ...stats, ...pointTotals, droppedRoundIds, bonusRounds: credited.filter(entry => entry.totalBonusPoints > 0), ...getParticipationLapStats(entries) };
    }).filter((driver) => driver.completed.length)
      .sort((a, b) => (season.eventType==='time-trial'?0:b.points - a.points) || b.wins - a.wins || (season.eventType==='time-trial'?b.podiums-a.podiums:0) || a.avgFinish - b.avgFinish || a.name.localeCompare(b.name))
      .map((driver, index) => ({ ...driver, championshipPosition: index + 1 }));
  }
  const championshipStandingsCache = new Map();
  function getChampionshipFinishingStandings(season) {
    if (!season) return [];
    if (!championshipStandingsCache.has(season.id)) {
      championshipStandingsCache.set(season.id, calculateStandings(season, { applyChampionshipPointDrops: true, applyChampionshipBonusPoints: true }));
    }
    return championshipStandingsCache.get(season.id);
  }

  const normalizeDriverName = (value) => String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  let careerDriversCache = null;
  let careerDriverLookup = null;
  function getCareerDrivers() {
    if (careerDriversCache) return careerDriversCache;
    const map = new Map();
    seasons.forEach((season, seasonIndex) => season.drivers.forEach((driver) => {
      if (!map.has(driver.name)) map.set(driver.name, { name: driver.name, entries: [], seasons: [] });
      const career = map.get(driver.name);
      const entries = getArchiveRounds(season).map(({ race, index: roundIndex }) => ({ ...driver.results[roundIndex], season, seasonIndex, race, roundIndex }));
      career.entries.push(...entries);
      if (entries.some((result) => result.position !== null || result.qualifyingPosition !== null)) career.seasons.push({ season, seasonIndex, entries });
    }));
    careerDriversCache = [...map.values()]
      .map((driver) => ({ ...driver, ...getStats(driver.entries), ...getParticipationLapStats(driver.entries) }))
      .sort((a, b) => a.name.localeCompare(b.name));
    careerDriverLookup = new Map(careerDriversCache.map((driver) => [normalizeDriverName(driver.name), driver]));
    return careerDriversCache;
  }

  function getScopedCareerDrivers(scope=state.archiveScope){
    if(scope==='all')return getCareerDrivers();
    return getCareerDrivers().map(d=>{
      const entries=d.entries.filter(e=>seasonMatchesScope(e.season,scope));
      return {...d,entries,seasons:d.seasons.filter(x=>seasonMatchesScope(x.season,scope)),...getStats(entries),...getParticipationLapStats(entries)};
    }).filter(d=>d.completed.length||d.qualifying.length);
  }
  const getCareerDriver = (name) => {
    const normalizedName = normalizeDriverName(name)==='nick collier'?'nicholas collier':normalizeDriverName(name);
    if (!normalizedName) return null;
    getCareerDrivers();
    return careerDriverLookup?.get(normalizedName) || null;
  };
  // Public driver label only; keep the result and Fantasy identity unchanged.
  const displayDriverName = (name) => normalizeDriverName(name) === 'gt4' ? 'Dmitri Franco' : name;
  const driverLabel = (name) => escapeHtml(displayDriverName(name));
  const driverLink = (name, className = 'driver-link') => `<button class="${className}" type="button" data-driver-name="${escapeHtml(name)}">${driverLabel(name)}</button>`;
  function roundResultRows(season, roundIndex) {
    const round = getArchiveRounds(season)[roundIndex]; if (!round) return [];
    return season.drivers.map((driver) => ({ ...driver, result: driver.results[round.index] }))
      .filter((driver) => driver.result.position !== null || driver.result.qualifyingPosition !== null)
      .sort((a, b) => (a.result.position ?? 999) - (b.result.position ?? 999) || (a.result.qualifyingPosition ?? 999) - (b.result.qualifyingPosition ?? 999));
  }

  function renderSortControls() {
    elements.standingsHeaders.querySelectorAll('[data-sort-key]').forEach((button) => {
      const active = button.dataset.sortKey === state.sortKey;
      button.setAttribute('aria-pressed', String(active));
      button.querySelector('.sort-icon').textContent = active ? (state.sortDirection === 'asc' ? '↑' : '↓') : '↕︎';
    });
    const ordering = state.sortKey === 'name' ? (state.sortDirection === 'asc' ? 'A to Z' : 'Z to A') : (state.sortDirection === sortDefaults[state.sortKey] ? 'best to worst' : 'worst to best');
    elements.standingsSortStatus.textContent = `Standings sorted by ${sortLabels[state.sortKey]}, ${ordering}.`;
  }
  function sortStandings(standings) {
    return [...standings].sort((a, b) => {
      const aValue = state.sortKey === 'completed' ? a.completed.length : a[state.sortKey];
      const bValue = state.sortKey === 'completed' ? b.completed.length : b[state.sortKey];
      if (aValue === null || aValue === undefined) return bValue === null || bValue === undefined ? a.championshipPosition - b.championshipPosition : 1;
      if (bValue === null || bValue === undefined) return -1;
      const comparison = typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue;
      return comparison * (state.sortDirection === 'asc' ? 1 : -1) || a.championshipPosition - b.championshipPosition;
    });
  }

  function renderTabs() {
    const selector=document.getElementById('archive-scope');if(selector)selector.innerHTML=scopeOptions(state.archiveScope);
    elements.tabs.innerHTML = seasons.map((season, index) => `<button class="season-tab" role="tab" type="button" aria-selected="${!scopeIsAggregate() && index === state.seasonIndex}" aria-controls="standings" data-season-index="${index}">${escapeHtml(season.name)}<span>${getScheduleRounds(season).length} rounds</span></button>`).join('');
  }
  function getStandingsUsePointDrops(season) { return seasonHasPointDrops(season) && state.standingsMode !== 'full'; }
  function renderStandingsViewControls() {
    const season = getSeason();
    if (!elements.standingsViewControls) return;
    if (!seasonHasPointDrops(season)) { elements.standingsViewControls.hidden = true; elements.standingsViewControls.innerHTML = ''; return; }
    const drops = championshipPointDrops[season.id]; const applyingDrops = getStandingsUsePointDrops(season);
    elements.standingsViewControls.hidden = false;
    elements.standingsViewControls.innerHTML = '<div class="segmented-controls" aria-label="Championship standings view">' +
      '<button type="button" data-standings-mode="full" aria-pressed="' + (!applyingDrops) + '">Full standings</button>' +
      '<button type="button" data-standings-mode="drops" aria-pressed="' + applyingDrops + '">Standings with points drops</button>' +
      '</div><p class="standings-view-note">' + escapeHtml(season.name) + ' uses ' + drops + ' point drop' + (drops === 1 ? '' : 's') + ': each driver\'s ' + (drops === 1 ? 'lowest-scoring round is' : drops + ' lowest-scoring rounds are') + ' excluded from championship points. A missed race counts as a lowest-scoring round. The dropped round\'s finish, pole, fastest lap, and laps-led statistics still remain in the archive.</p>' +
      '<p class="standings-bonus-note">Championship bonus points: +1 for a recorded fastest lap, +1 for pole position, and +4 more when the pole winner elects to invert the field (+5 total for pole and inversion). Invert points began in Season 4 and apply only when that option is chosen.</p>';
  }
  function renderOverview(standings) {
    const sourceSeason = getSeason(); const season = { ...sourceSeason, races: getScheduleRounds(sourceSeason).map(({ race }) => race) }; const leader = standings[0];
    const completedRounds = season.races.filter((_, index) => roundResultRows(season, index).length).length;
    const totalStarts = standings.reduce((total, driver) => total + driver.completed.length, 0);
    const pointsTotal = standings.reduce((total, driver) => total + driver.points, 0);
    elements.summary.textContent = `${season.races.length} ${season.aggregate||season.eventType==='time-trial'?'recorded events':'scheduled rounds'} · ${standings.length} drivers with a start`;
    elements.statCards.innerHTML = `<article class="stat-card highlight"><p>${season.aggregate?'Combined points leader':season.eventType==='time-trial'?'Time Trial leader':'Championship leader'}</p><strong>${leader ? driverLabel(leader.name) : '—'}</strong><div class="meta">${leader ? `${number.format(leader.points)} pts · ${leader.wins} win${leader.wins === 1 ? '' : 's'} · ${leader.podiums} podium${leader.podiums === 1 ? '' : 's'}` : 'No recorded results'}</div></article><article class="stat-card"><p>Completed rounds</p><strong>${completedRounds}<span class="zero">/${season.races.length}</span></strong><div class="meta">Season calendar</div></article><article class="stat-card"><p>Drivers listed</p><strong>${standings.length}</strong><div class="meta">Drivers with a recorded start</div></article><article class="stat-card"><p>Recorded starts</p><strong>${totalStarts}</strong><div class="meta">${number.format(pointsTotal)} points awarded</div></article>`;
  }
  function getCareerCarClasses() {
    return [...new Set(scopedSeasons().flatMap((season) => getArchiveRounds(season).map(({ race }) => getCarClass(race))).filter(Boolean))].sort((a, b) => carClassOrder.indexOf(a) - carClassOrder.indexOf(b));
  }
  function renderCarClassStats() {
    const classes = getCareerCarClasses();
    if(!classes.length){elements.carClassTabs.innerHTML='';elements.carClassContent.innerHTML='<p>No car information is included for Time Trials.</p>';return;}
    if (!classes.includes(state.carClass)) state.carClass = classes[0] || 'One-off';
    elements.carClassTabs.innerHTML = classes.map((carClass) => `<button class="car-class-tab" type="button" role="tab" data-car-class="${escapeHtml(carClass)}" aria-selected="${carClass === state.carClass}">${escapeHtml(carClass)}</button>`).join('');
    const roundIndexes = scopedSeasons().flatMap((season) => getArchiveRounds(season).filter(({ race }) => getCarClass(race) === state.carClass).map(({ race, index }) => ({ season, race, index })));
    const standings = getScopedCareerDrivers().map((driver) => {
      const entries = driver.entries.filter((entry) => getCarClass(entry.race) === state.carClass);
      return { ...driver, ...getStats(entries), ...getParticipationLapStats(entries) };
    }).filter((driver) => driver.completed.length)
      .sort((a, b) => b.points - a.points || b.wins - a.wins || a.avgFinish - b.avgFinish || a.name.localeCompare(b.name));
    const leader = standings[0]; const eventList = roundIndexes.map(({ race, index }) => `R${index + 1} · ${escapeHtml(race.name || 'TBC')}`).join(' <span aria-hidden="true">/</span> ');
    elements.carClassContent.innerHTML = `<div class="car-class-header"><div><p class="eyebrow">${escapeHtml(state.carClass)} programme</p><h3>${roundIndexes.length} round${roundIndexes.length === 1 ? '' : 's'} in ${escapeHtml(state.carClass)}</h3><p>${eventList}</p></div><div class="car-class-leader"><span>Class leader</span><strong>${leader ? driverLink(leader.name, 'record-driver-link') : '—'}</strong><small>${leader ? `${number.format(leader.points)} pts · ${leader.wins} win${leader.wins === 1 ? '' : 's'}` : 'No classified starts'}</small></div></div><div class="table-shell car-class-table-shell"><table class="car-class-table"><thead><tr><th>Rank</th><th>Driver</th><th>Points</th><th>Wins</th><th>Podiums</th><th>Poles</th><th>Fastest laps</th><th>Starts</th><th>Avg. finish</th><th>Avg. qualifying</th><th>Laps led</th></tr></thead><tbody>${standings.map((driver, index) => `<tr><td class="standing-rank ${index < 3 ? 'top-three' : ''}">${String(index + 1).padStart(2, '0')}</td><td>${driverLink(driver.name, 'record-driver-link')}</td><td class="record-total">${number.format(driver.points)}</td><td>${driver.wins || '—'}</td><td>${driver.podiums || '—'}</td><td>${driver.poles || '—'}</td><td>${driver.fastestLaps || '—'}</td><td>${driver.completed.length}</td><td>${average(driver.avgFinish)}</td><td>${average(driver.avgQualifying)}</td><td>${driver.lapsLed || '—'}</td></tr>`).join('') || '<tr><td colspan="11">No classified results in this car class.</td></tr>'}</tbody></table></div>`;
  }
  function getCarSortValue(driver, key) {
    return key === 'completed' ? driver.completed.length : driver[key];
  }
  function sortCarStandings(standings) {
    return [...standings].sort((a, b) => {
      const aValue = getCarSortValue(a, state.carSortKey); const bValue = getCarSortValue(b, state.carSortKey);
      if (aValue === null || aValue === undefined) return bValue === null || bValue === undefined ? a.name.localeCompare(b.name) : 1;
      if (bValue === null || bValue === undefined) return -1;
      const comparison = typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue;
      return comparison * (state.carSortDirection === 'asc' ? 1 : -1) || (state.carSortKey === 'overall' ? b.completed.length - a.completed.length : 0) || a.name.localeCompare(b.name);
    });
  }
  function carSortHeader(label, key) {
    return `<th><button class="sort-button car-sort-button" type="button" data-car-sort-key="${key}" aria-pressed="${key === state.carSortKey}">${label} <span class="sort-icon" aria-hidden="true">${key === state.carSortKey ? (state.carSortDirection === 'asc' ? '↑' : '↓') : '↕︎'}</span></button></th>`;
  }
  function renderCarClassStats() {
    const classes = getCareerCarClasses();
    if(!classes.length){elements.carClassTabs.innerHTML='';elements.carClassContent.innerHTML='<p>No car information is included for Time Trials.</p>';return;}
    if (!classes.includes(state.carClass)) state.carClass = classes[0] || 'One-off';
    elements.carClassTabs.innerHTML = classes.map((carClass) => `<button class="car-class-tab" type="button" role="tab" data-car-class="${escapeHtml(carClass)}" aria-selected="${carClass === state.carClass}">${escapeHtml(carClass)}</button>`).join('');
    const rounds = scopedSeasons().flatMap((season) => getArchiveRounds(season).filter(({ race }) => getCarClass(race) === state.carClass).map(({ race, index }) => ({ season, race, index })));
    const overall = window.GTO_TRACK_STATS.rankOverall(
      rounds.filter(({season, index}) => season.drivers.some(driver => driver.results[index]?.position > 0))
        .map(({season, race, index}) => ({season, race, roundIndex:index})),
      getRacePowerRankings, getParticipationFactor);
    const byName = new Map(overall.map(row => [row.name, row]));
    const standings = getScopedCareerDrivers().map((driver) => {
      const entries = driver.entries.filter((entry) => getCarClass(entry.race) === state.carClass);
      return { ...driver, ...getStats(entries), ...getParticipationLapStats(entries), overall:byName.get(driver.name)?.score ?? null };
    }).filter((driver) => driver.completed.length).sort((a, b) => b.points - a.points || b.wins - a.wins || a.avgFinish - b.avgFinish || a.name.localeCompare(b.name));
    const leader = overall[0]; const sorted = sortCarStandings(standings);
    const eventList = rounds.map(({ season, race, index }) => `${escapeHtml(season.name)} R${index + 1} - ${enhCrownJewelName(race)}`).join(' <span aria-hidden="true">/</span> ');
    elements.carClassContent.innerHTML = `<div class="car-class-header"><div><p class="eyebrow">${escapeHtml(state.carClass)} all-time programme</p><h3>${rounds.length} round${rounds.length === 1 ? '' : 's'} in ${escapeHtml(state.carClass)}</h3><p>${eventList}</p></div><div class="car-class-leader"><span>Class leader</span><strong>${leader ? driverLink(leader.name, 'record-driver-link') : '—'}</strong><small>${leader ? `${powerScore(leader.score)} Overall` : 'No classified starts'}</small></div></div><p class="profile-filter-note">Overall averages race ratings in this class, adjusted for participation. The highest Overall is the class leader.</p><div class="table-shell car-class-table-shell"><table class="car-class-table"><thead><tr><th>Order</th>${carSortHeader('Driver', 'name')}${carSortHeader('Overall', 'overall')}${carSortHeader('Points', 'points')}${carSortHeader('Wins', 'wins')}${carSortHeader('Podiums', 'podiums')}${carSortHeader('Poles', 'poles')}${carSortHeader('Fastest laps', 'fastestLaps')}${carSortHeader('Starts', 'completed')}${carSortHeader('Avg. finish', 'avgFinish')}${carSortHeader('Avg. qualifying', 'avgQualifying')}${carSortHeader('Laps led', 'lapsLed')}${carSortHeader('Laps led %', 'lapsLedPercentage')}</tr></thead><tbody>${sorted.map((driver, index) => `<tr><td class="standing-rank ${index < 3 ? 'top-three' : ''}">${String(index + 1).padStart(2, '0')}</td><td>${driverLink(driver.name, 'record-driver-link')}</td><td>${powerScore(driver.overall)}</td><td class="record-total">${number.format(driver.points)}</td><td>${driver.wins || '—'}</td><td>${driver.podiums || '—'}</td><td>${driver.poles || '—'}</td><td>${driver.fastestLaps || '—'}</td><td>${driver.completed.length}</td><td>${average(driver.avgFinish)}</td><td>${average(driver.avgQualifying)}</td><td>${driver.lapsLed || '—'}</td><td class="lap-led-percent">${driver.lapsLedPercentage === null ? '—' : `${driver.lapsLedPercentage.toFixed(1)}%`}</td></tr>`).join('') || '<tr><td colspan="13">No classified results in this car class.</td></tr>'}</tbody></table></div>`;
    wireLeaderboardStats(elements.carClassContent.querySelector('table'), 'cars', state.carClass, sorted, 'data-car-sort-key',
      (driver,key) => key === 'overall' ? overallLeaderboardItems(byName.get(driver.name), 'Car Overall') : leaderboardDriverItems(driver.entries.filter(entry => getCarClass(entry.race) === state.carClass),key,'cars'));
  }
  function renderStandings(standings) {
    const sorted = sortStandings(standings); const leaderPoints = standings[0]?.points || 1;
    elements.standings.innerHTML = sorted.map((driver) => `<tr><td class="lap-led-percent">${driver.lapsLedPercentage === null ? '—' : `${driver.lapsLedPercentage.toFixed(1)}%`}</td><td class="standing-rank ${driver.championshipPosition <= 3 ? 'top-three' : ''}">${String(driver.championshipPosition).padStart(2, '0')}</td><td class="driver-name">${driverLink(driver.name)}</td><td><div class="points-value">${number.format(driver.points)} <span class="points-track" aria-hidden="true"><span class="points-fill" style="width:${driver.points / leaderPoints * 100}%"></span></span></div></td><td>${driver.wins || '<span class="zero">—</span>'}</td><td>${driver.podiums || '<span class="zero">—</span>'}</td><td>${driver.poles || '<span class="zero">—</span>'}</td><td>${driver.fastestLaps || '<span class="zero">—</span>'}</td><td>${driver.completed.length || '<span class="zero">—</span>'}</td><td>${average(driver.avgFinish)}</td><td>${average(driver.avgQualifying)}</td><td>${driver.lapsLed || '<span class="zero">—</span>'}</td></tr>`).join('');
    renderSortControls();
  }
  function renderSchedule() {
    const sourceSeason = getSeason(); const season = { ...sourceSeason, races: getScheduleRounds(sourceSeason).map(({ race }) => race) };
    elements.raceCards.innerHTML = season.races.map((race, index) => {
      const winner = roundResultRows(season, index).find((entry) => entry.result.position === 1);
      return `<article class="race-card"><div class="race-number">Round ${String(index + 1).padStart(2, '0')}<span>${winner ? 'Final' : 'No result'}</span></div><h3>${enhCrownJewelName(race)}</h3><p>${escapeHtml(race.label || 'Round details unavailable')}</p><p class="winner">${winner ? `Winner · ${driverLink(winner.name, 'inline-driver-link')}` : 'No classified finish recorded'}</p></article>`;
    }).join('');
  }
  function renderRoundPicker() {
    const sourceSeason = getSeason(); const season = { ...sourceSeason, races: getScheduleRounds(sourceSeason).map(({ race }) => race) }; if (state.roundIndex >= season.races.length) state.roundIndex = 0;
    elements.roundSelect.innerHTML = season.races.map((race, index) => `<option value="${index}" ${index === state.roundIndex ? 'selected' : ''}>Round ${index + 1} · ${escapeHtml(race.name || 'TBC')}</option>`).join('');
  }
  function renderRoundResults() {
    const sourceSeason = getSeason(); const season = { ...sourceSeason, races: getArchiveRounds(sourceSeason).map(({ race }) => race) }; const race = season.races[state.roundIndex]; const results = roundResultRows(season, state.roundIndex);
    const rows = results.map((entry) => `<div class="result-row"><span class="result-position">${position(entry.result.position)}</span><span class="result-name">${driverLink(entry.name, 'result-driver-link')}</span><span class="result-qualifying">Q${entry.result.qualifyingPosition ?? '—'}<small>Qualifying</small></span><span class="result-points">${entry.result.points} pts<span>${entry.result.lapsLed ? `${entry.result.lapsLed} laps led` : '—'}</span></span></div>`).join('');
    elements.roundResults.innerHTML = `<div class="round-results-header"><div><p class="round-label">Round ${state.roundIndex + 1} · ${escapeHtml(race.label || 'Race details unavailable')}</p><h3>${escapeHtml(race.name || 'TBC')}</h3></div><p>${results.length ? `${results.length} driver record${results.length === 1 ? '' : 's'} · P = finish · Q = qualifying` : 'No classified result recorded'}</p></div>${results.length ? `<div class="results-list">${rows}</div>` : '<p class="no-results">This round does not have a recorded classified result in the supplied score sheet.</p>'}`;
  }

  const careerHeadToHeadCache = new Map();
  function getHeadToHead(targetName) {
    const key=state.archiveScope+'|'+targetName;
    if (careerHeadToHeadCache.has(key)) return careerHeadToHeadCache.get(key);
    const rows = getScopedCareerDrivers().filter((driver) => driver.name !== targetName).map((opponent) => {
      let raceWins = 0; let raceLosses = 0; let raceTies = 0; let qualWins = 0; let qualLosses = 0; let qualTies = 0;
      scopedSeasons().forEach((season) => {
        const target = season.drivers.find((driver) => driver.name === targetName); const rival = season.drivers.find((driver) => driver.name === opponent.name);
        if (!target || !rival) return;
        getArchiveRounds(season).forEach(({ index: roundIndex }) => {
          const a = target.results[roundIndex]; const b = rival.results[roundIndex];
          if (a.position !== null && b.position !== null) { if (a.position < b.position) raceWins += 1; else if (a.position > b.position) raceLosses += 1; else raceTies += 1; }
          if (a.qualifyingPosition !== null && b.qualifyingPosition !== null) { if (a.qualifyingPosition < b.qualifyingPosition) qualWins += 1; else if (a.qualifyingPosition > b.qualifyingPosition) qualLosses += 1; else qualTies += 1; }
        });
      });
      return { opponent, raceWins, raceLosses, raceTies, raceMeetings: raceWins + raceLosses + raceTies, qualWins, qualLosses, qualTies, qualMeetings: qualWins + qualLosses + qualTies };
    }).filter((row) => row.raceMeetings || row.qualMeetings).sort((a, b) => b.raceMeetings - a.raceMeetings || b.raceWins - a.raceWins || a.opponent.name.localeCompare(b.opponent.name));
    careerHeadToHeadCache.set(key, rows);
    return rows;
  }
  function recordString(wins, losses, ties) { return `${wins}-${losses}${ties ? `-${ties}` : ''}`; }
  function legacyRenderProfileSelector() {
    const drivers = getCareerDrivers();
    const selectedDriver = getCareerDriver(state.selectedDriver);
    state.selectedDriver = selectedDriver?.name || drivers[0]?.name || null;
    elements.driverSelect.innerHTML = drivers.map((driver) => `<option value="${escapeHtml(driver.name)}" ${driver.name === state.selectedDriver ? 'selected' : ''}>${driverLabel(driver.name)}</option>`).join('');
    elements.driverSelect.value = state.selectedDriver || '';
  }
  function legacyRenderDriverProfileV1() {
    const driver = getCareerDriver(state.selectedDriver); if (!driver) { elements.driverProfile.innerHTML = '<p class="no-profile">No driver history is available.</p>'; return; }
    const seasonRows = driver.seasons.slice().reverse().map(({ season, entries }) => { const stats = getStats(entries); const rank = calculateStandings(season).find((entry) => entry.name === driver.name); return `<tr><td>${escapeHtml(season.name)}</td><td>${rank ? `P${rank.championshipPosition}` : '—'}</td><td>${stats.completed.length}</td><td>${number.format(stats.points)}</td><td>${stats.wins || '—'}</td><td>${stats.podiums || '—'}</td><td>${stats.poles || '—'}</td><td>${average(stats.avgFinish)}</td></tr>`; }).join('');
    const raceRows = driver.entries.filter((entry) => entry.position !== null || entry.qualifyingPosition !== null).sort((a, b) => b.seasonIndex - a.seasonIndex || a.roundIndex - b.roundIndex).map((entry) => `<tr><td>${escapeHtml(entry.season.name)}</td><td>R${entry.roundIndex + 1}</td><td><strong>${escapeHtml(entry.race.name || 'TBC')}</strong><small>${escapeHtml(entry.race.label || 'Round details unavailable')}</small></td><td>${position(entry.position)}</td><td>${position(entry.qualifyingPosition)}</td><td>${entry.points || '—'}</td><td>${entry.lapsLed || '—'}</td><td class="race-log-notes">${entry.pole ? '<span>Pole</span>' : ''}${entry.fastestLap ? '<span>Fastest lap</span>' : ''}${!entry.pole && !entry.fastestLap ? '—' : ''}</td></tr>`).join('');
    const h2hRows = getHeadToHead(driver.name).map((entry) => `<tr><td>${driverLink(entry.opponent.name, 'record-driver-link')}</td><td>${entry.raceMeetings ? recordString(entry.raceWins, entry.raceLosses, entry.raceTies) : '—'}</td><td>${entry.raceMeetings || '—'}</td><td>${entry.qualMeetings ? recordString(entry.qualWins, entry.qualLosses, entry.qualTies) : '—'}</td><td>${entry.qualMeetings || '—'}</td></tr>`).join('');
    elements.driverProfile.innerHTML = `<article class="profile-hero"><div><p class="eyebrow">Career at a glance</p><h3>${driverLabel(driver.name)}</h3><p>${driver.seasons.length} season${driver.seasons.length === 1 ? '' : 's'} · ${driver.completed.length} race start${driver.completed.length === 1 ? '' : 's'} · ${number.format(driver.points)} career points</p></div><div class="profile-metrics"><div><strong>${driver.wins}</strong><span>Wins</span></div><div><strong>${driver.podiums}</strong><span>Podiums</span></div><div><strong>${driver.poles}</strong><span>Poles</span></div><div><strong>${driver.fastestLaps}</strong><span>Fastest laps</span></div><div><strong>${driver.lapsLed}</strong><span>Laps led</span></div></div></article><div class="profile-layout"><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Season by season</p><h3>Championship summary</h3></div><p>Finish position reflects the final table from recorded results.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr><th>Season</th><th>Finish</th><th>Starts</th><th>Points</th><th>Wins</th><th>Podiums</th><th>Poles</th><th>Avg. finish</th></tr></thead><tbody>${seasonRows}</tbody></table></div></section><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Against the field</p><h3>Head-to-head</h3></div><p>W-L-T only counts rounds where both drivers have a recorded result.</p></div><div class="mini-table-shell"><table class="profile-table h2h-table"><thead><tr><th>Opponent</th><th>Race W-L-T</th><th>Races</th><th>Qual. W-L-T</th><th>Qual.</th></tr></thead><tbody>${h2hRows || '<tr><td colspan="5">No shared results recorded.</td></tr>'}</tbody></table></div></section></div><section class="profile-panel race-log-panel"><div class="panel-title"><div><p class="eyebrow">Complete race log</p><h3>Every recorded round</h3></div><p>P = finish · Q = qualifying</p></div><div class="mini-table-shell"><table class="profile-table race-log"><thead><tr><th>Season</th><th>Round</th><th>Event</th><th>Finish</th><th>Qual.</th><th>Points</th><th>Led</th><th>Notes</th></tr></thead><tbody>${raceRows || '<tr><td colspan="8">No round-by-round results recorded.</td></tr>'}</tbody></table></div></section>`;
  }

  const profileLogSortDefaults = { seasonIndex: 'desc', roundIndex: 'asc', event: 'asc', position: 'asc', qualifyingPosition: 'asc', points: 'desc', lapsLed: 'desc', notes: 'desc' };
  function getProfileLogSortValue(entry, key) {
    if (key === 'event') return entry.race.name || '';
    if (key === 'notes') return Number(entry.pole) + Number(entry.fastestLap);
    return entry[key];
  }
  function sortProfileLogEntries(entries) {
    return [...entries].sort((a, b) => {
      const aValue = getProfileLogSortValue(a, state.profileLogSortKey); const bValue = getProfileLogSortValue(b, state.profileLogSortKey);
      if (aValue === null || aValue === undefined) return bValue === null || bValue === undefined ? b.seasonIndex - a.seasonIndex || a.roundIndex - b.roundIndex : 1;
      if (bValue === null || bValue === undefined) return -1;
      const comparison = typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue;
      return comparison * (state.profileLogSortDirection === 'asc' ? 1 : -1) || b.seasonIndex - a.seasonIndex || a.roundIndex - b.roundIndex;
    });
  }
  function profileLogHeader(label, key) {
    const active = state.profileLogSortKey === key;
    return `<th><button class="sort-button" type="button" data-profile-log-sort-key="${key}" aria-pressed="${active}">${label} <span class="sort-icon" aria-hidden="true">${active ? (state.profileLogSortDirection === 'asc' ? '↑' : '↓') : '↕︎'}</span></button></th>`;
  }
  function legacyRenderDriverProfileV2() {
    const driver = getCareerDriver(state.selectedDriver); if (!driver) { elements.driverProfile.innerHTML = '<p class="no-profile">No driver history is available.</p>'; return; }
    const seasonRows = driver.seasons.slice().reverse().map(({ season, entries }) => { const stats = getStats(entries); const rank = calculateStandings(season).find((entry) => entry.name === driver.name); return `<tr><td>${escapeHtml(season.name)}</td><td>${rank ? `P${rank.championshipPosition}` : '—'}</td><td>${stats.completed.length}</td><td>${number.format(stats.points)}</td><td>${stats.wins || '—'}</td><td>${stats.podiums || '—'}</td><td>${stats.poles || '—'}</td><td>${average(stats.avgFinish)}</td></tr>`; }).join('');
    const carAverageRows = getCareerCarClasses().map((carClass) => { const entries = driver.entries.filter((entry) => getCarClass(entry.race) === carClass); const stats = getStats(entries); return { carClass, stats }; }).filter(({ stats }) => stats.completed.length).map(({ carClass, stats }) => `<tr><td><strong>${escapeHtml(carClass)}</strong></td><td>${stats.completed.length}</td><td>${average(stats.avgFinish)}</td><td>${average(stats.avgQualifying)}</td><td>${stats.wins || '—'}</td><td>${stats.podiums || '—'}</td><td>${number.format(stats.points)}</td></tr>`).join('');
    const raceEntries = driver.entries.filter((entry) => entry.position !== null || entry.qualifyingPosition !== null);
    const raceRows = sortProfileLogEntries(raceEntries).map((entry) => `<tr><td>${escapeHtml(entry.season.name)}</td><td>R${entry.roundIndex + 1}</td><td><strong>${escapeHtml(entry.race.name || 'TBC')}</strong><small>${escapeHtml(entry.race.label || 'Round details unavailable')}</small></td><td>${position(entry.position)}</td><td>${position(entry.qualifyingPosition)}</td><td>${entry.points || '—'}</td><td>${entry.lapsLed || '—'}</td><td class="race-log-notes">${entry.pole ? '<span>Pole</span>' : ''}${entry.fastestLap ? '<span>Fastest lap</span>' : ''}${!entry.pole && !entry.fastestLap ? '—' : ''}</td></tr>`).join('');
    const h2hRows = getHeadToHead(driver.name).map((entry) => `<tr><td>${driverLink(entry.opponent.name, 'record-driver-link')}</td><td>${entry.raceMeetings ? recordString(entry.raceWins, entry.raceLosses, entry.raceTies) : '—'}</td><td>${entry.raceMeetings || '—'}</td><td>${entry.qualMeetings ? recordString(entry.qualWins, entry.qualLosses, entry.qualTies) : '—'}</td><td>${entry.qualMeetings || '—'}</td></tr>`).join('');
    elements.driverProfile.innerHTML = `<article class="profile-hero"><div><p class="eyebrow">Career at a glance</p><h3>${driverLabel(driver.name)}</h3><p>${driver.seasons.length} season${driver.seasons.length === 1 ? '' : 's'} - ${driver.completed.length} race start${driver.completed.length === 1 ? '' : 's'} - ${number.format(driver.points)} career points</p></div><div class="profile-metrics"><div><strong>${driver.wins}</strong><span>Wins</span></div><div><strong>${driver.podiums}</strong><span>Podiums</span></div><div><strong>${driver.poles}</strong><span>Poles</span></div><div><strong>${driver.fastestLaps}</strong><span>Fastest laps</span></div><div><strong>${driver.lapsLed}</strong><span>Laps led</span></div></div></article><div class="profile-layout"><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Season by season</p><h3>Championship summary</h3></div><p>Finish position reflects the final table from recorded results.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr><th>Season</th><th>Finish</th><th>Starts</th><th>Points</th><th>Wins</th><th>Podiums</th><th>Poles</th><th>Avg. finish</th></tr></thead><tbody>${seasonRows}</tbody></table></div></section><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Against the field</p><h3>Head-to-head</h3></div><p>W-L-T only counts rounds where both drivers have a recorded result.</p></div><div class="mini-table-shell"><table class="profile-table h2h-table"><thead><tr><th>Opponent</th><th>Race W-L-T</th><th>Races</th><th>Qual. W-L-T</th><th>Qual.</th></tr></thead><tbody>${h2hRows || '<tr><td colspan="5">No shared results recorded.</td></tr>'}</tbody></table></div></section></div><section class="profile-panel car-average-panel"><div class="panel-title"><div><p class="eyebrow">By car type</p><h3>Average finish by class</h3></div><p>Career results across every archived season.</p></div><div class="mini-table-shell"><table class="profile-table car-average-table"><thead><tr><th>Car class</th><th>Starts</th><th>Avg. finish</th><th>Avg. qualifying</th><th>Wins</th><th>Podiums</th><th>Points</th></tr></thead><tbody>${carAverageRows || '<tr><td colspan="7">No classified class results recorded.</td></tr>'}</tbody></table></div></section><section class="profile-panel race-log-panel"><div class="panel-title"><div><p class="eyebrow">Complete race log</p><h3>Every recorded round</h3></div><p>Click a column heading to sort. P = finish; Q = qualifying.</p></div><div class="mini-table-shell"><table class="profile-table race-log"><thead><tr>${profileLogHeader('Season', 'seasonIndex')}${profileLogHeader('Round', 'roundIndex')}${profileLogHeader('Event', 'event')}${profileLogHeader('Finish', 'position')}${profileLogHeader('Qual.', 'qualifyingPosition')}${profileLogHeader('Points', 'points')}${profileLogHeader('Led', 'lapsLed')}${profileLogHeader('Notes', 'notes')}</tr></thead><tbody>${raceRows || '<tr><td colspan="8">No round-by-round results recorded.</td></tr>'}</tbody></table></div></section>`;
  }
  const profileSectionSortDefaults = {
    summary: { seasonIndex: 'desc', championshipPosition: 'asc', starts: 'desc', points: 'desc', wins: 'desc', podiums: 'desc', poles: 'desc', avgFinish: 'asc' },
    h2h: { opponent: 'asc', raceWins: 'desc', raceMeetings: 'desc', qualWins: 'desc', qualMeetings: 'desc' },
    car: { carClass: 'asc', starts: 'desc', avgFinish: 'asc', avgQualifying: 'asc', wins: 'desc', podiums: 'desc', points: 'desc' },
  };
  const profileSectionStateKeys = { summary: ['profileSummarySortKey', 'profileSummarySortDirection'], h2h: ['profileH2HSortKey', 'profileH2HSortDirection'], car: ['profileCarSortKey', 'profileCarSortDirection'] };
  function getProfileSectionSort(section) { const [keyName, directionName] = profileSectionStateKeys[section]; return { key: state[keyName], direction: state[directionName] }; }
  function getProfileSectionValue(row, section, key) { return section === 'h2h' && key === 'opponent' ? row.opponent.name : row[key]; }
  function sortProfileSection(rows, section) {
    const { key, direction } = getProfileSectionSort(section);
    return [...rows].sort((a, b) => {
      const aValue = getProfileSectionValue(a, section, key); const bValue = getProfileSectionValue(b, section, key);
      if (aValue === null || aValue === undefined) return bValue === null || bValue === undefined ? 0 : 1;
      if (bValue === null || bValue === undefined) return -1;
      const comparison = typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue;
      return comparison * (direction === 'asc' ? 1 : -1);
    });
  }
  function profileSectionHeader(label, section, key) {
    const sort = getProfileSectionSort(section); const active = sort.key === key;
    return `<th><button class="sort-button" type="button" data-profile-sort-section="${section}" data-profile-sort-key="${key}" aria-pressed="${active}">${label} <span class="sort-icon" aria-hidden="true">${active ? (sort.direction === 'asc' ? '↑' : '↓') : '↕︎'}</span></button></th>`;
  }
  function legacyRenderDriverProfileV3() {
    const driver = getCareerDriver(state.selectedDriver); if (!driver) { elements.driverProfile.innerHTML = '<p class="no-profile">No driver history is available.</p>'; return; }
    const summaryRows = sortProfileSection(driver.seasons.map(({ season, seasonIndex, entries }) => { const stats = getStats(entries); const standing = calculateStandings(season).find((entry) => entry.name === driver.name); return { season, seasonIndex, championshipPosition: season.eventType==='time-trial'?null:standing?.championshipPosition ?? null, starts: stats.completed.length, points: stats.points, wins: stats.wins, podiums: stats.podiums, poles: stats.poles, avgFinish: stats.avgFinish }; }), 'summary').map((row) => `<tr><td>${escapeHtml(row.season.name)}</td><td>${row.championshipPosition ? `P${row.championshipPosition}` : '—'}</td><td>${row.starts}</td><td>${number.format(row.points)}</td><td>${row.wins || '—'}</td><td>${row.podiums || '—'}</td><td>${row.poles || '—'}</td><td>${average(row.avgFinish)}</td></tr>`).join('');
    const carRows = sortProfileSection(getCareerCarClasses().map((carClass) => { const entries = driver.entries.filter((entry) => getCarClass(entry.race) === carClass); const stats = getStats(entries); return { carClass, starts: stats.completed.length, avgFinish: stats.avgFinish, avgQualifying: stats.avgQualifying, wins: stats.wins, podiums: stats.podiums, points: stats.points }; }).filter((row) => row.starts), 'car').map((row) => `<tr><td><strong>${escapeHtml(row.carClass)}</strong></td><td>${row.starts}</td><td>${average(row.avgFinish)}</td><td>${average(row.avgQualifying)}</td><td>${row.wins || '—'}</td><td>${row.podiums || '—'}</td><td>${number.format(row.points)}</td></tr>`).join('');
    const raceRows = sortProfileLogEntries(driver.entries.filter((entry) => entry.position !== null || entry.qualifyingPosition !== null)).map((entry) => `<tr><td>${escapeHtml(entry.season.name)}</td><td>R${entry.roundIndex + 1}</td><td><strong>${escapeHtml(entry.race.name || 'TBC')}</strong><small>${escapeHtml(entry.race.label || 'Round details unavailable')}</small></td><td>${position(entry.position)}</td><td>${position(entry.qualifyingPosition)}</td><td>${entry.points || '—'}</td><td>${entry.lapsLed || '—'}</td><td class="race-log-notes">${entry.pole ? '<span>Pole</span>' : ''}${entry.fastestLap ? '<span>Fastest lap</span>' : ''}${!entry.pole && !entry.fastestLap ? '—' : ''}</td></tr>`).join('');
    const h2hRows = sortProfileSection(getHeadToHead(driver.name), 'h2h').map((entry) => `<tr><td>${driverLink(entry.opponent.name, 'record-driver-link')}</td><td>${entry.raceMeetings ? recordString(entry.raceWins, entry.raceLosses, entry.raceTies) : '—'}</td><td>${entry.raceMeetings || '—'}</td><td>${entry.qualMeetings ? recordString(entry.qualWins, entry.qualLosses, entry.qualTies) : '—'}</td><td>${entry.qualMeetings || '—'}</td></tr>`).join('');
    elements.driverProfile.innerHTML = `<article class="profile-hero"><div><p class="eyebrow">Career at a glance</p><h3>${driverLabel(driver.name)}</h3><p>${driver.seasons.length} season${driver.seasons.length === 1 ? '' : 's'} - ${driver.completed.length} race start${driver.completed.length === 1 ? '' : 's'} - ${number.format(driver.points)} career points</p></div><div class="profile-metrics"><div><strong>${driver.wins}</strong><span>Wins</span></div><div><strong>${driver.podiums}</strong><span>Podiums</span></div><div><strong>${driver.poles}</strong><span>Poles</span></div><div><strong>${driver.fastestLaps}</strong><span>Fastest laps</span></div><div><strong>${driver.lapsLed}</strong><span>Laps led</span></div></div></article><div class="profile-layout"><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Season by season</p><h3>Championship summary</h3></div><p>Click a column heading to sort each recorded championship finish.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>${profileSectionHeader('Season', 'summary', 'seasonIndex')}${profileSectionHeader('Finish', 'summary', 'championshipPosition')}${profileSectionHeader('Starts', 'summary', 'starts')}${profileSectionHeader('Points', 'summary', 'points')}${profileSectionHeader('Wins', 'summary', 'wins')}${profileSectionHeader('Podiums', 'summary', 'podiums')}${profileSectionHeader('Poles', 'summary', 'poles')}${profileSectionHeader('Avg. finish', 'summary', 'avgFinish')}</tr></thead><tbody>${summaryRows}</tbody></table></div></section><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Against the field</p><h3>Head-to-head</h3></div><p>W-L-T only counts rounds where both drivers have a recorded result.</p></div><div class="mini-table-shell"><table class="profile-table h2h-table"><thead><tr>${profileSectionHeader('Opponent', 'h2h', 'opponent')}${profileSectionHeader('Race W-L-T', 'h2h', 'raceWins')}${profileSectionHeader('Races', 'h2h', 'raceMeetings')}${profileSectionHeader('Qual. W-L-T', 'h2h', 'qualWins')}${profileSectionHeader('Qual.', 'h2h', 'qualMeetings')}</tr></thead><tbody>${h2hRows || '<tr><td colspan="5">No shared results recorded.</td></tr>'}</tbody></table></div></section></div><section class="profile-panel car-average-panel"><div class="panel-title"><div><p class="eyebrow">By car type</p><h3>Average finish by class</h3></div><p>Career results across every archived season.</p></div><div class="mini-table-shell"><table class="profile-table car-average-table"><thead><tr>${profileSectionHeader('Car class', 'car', 'carClass')}${profileSectionHeader('Starts', 'car', 'starts')}${profileSectionHeader('Avg. finish', 'car', 'avgFinish')}${profileSectionHeader('Avg. qualifying', 'car', 'avgQualifying')}${profileSectionHeader('Wins', 'car', 'wins')}${profileSectionHeader('Podiums', 'car', 'podiums')}${profileSectionHeader('Points', 'car', 'points')}</tr></thead><tbody>${carRows || '<tr><td colspan="7">No classified class results recorded.</td></tr>'}</tbody></table></div></section><section class="profile-panel race-log-panel"><div class="panel-title"><div><p class="eyebrow">Complete race log</p><h3>Every recorded round</h3></div><p>Click a column heading to sort. P = finish; Q = qualifying.</p></div><div class="mini-table-shell"><table class="profile-table race-log"><thead><tr>${profileLogHeader('Season', 'seasonIndex')}${profileLogHeader('Round', 'roundIndex')}${profileLogHeader('Event', 'event')}${profileLogHeader('Finish', 'position')}${profileLogHeader('Qual.', 'qualifyingPosition')}${profileLogHeader('Points', 'points')}${profileLogHeader('Led', 'lapsLed')}${profileLogHeader('Notes', 'notes')}</tr></thead><tbody>${raceRows || '<tr><td colspan="8">No round-by-round results recorded.</td></tr>'}</tbody></table></div></section>`;
  }
  function renderRecordTypeTabs() { elements.recordTypeTabs.querySelectorAll('[data-record-type]').forEach((button) => button.setAttribute('aria-selected', String(button.dataset.recordType === state.recordType))); }
  function renderRecordPositionTabs() {
    const showPositions = state.recordType === 'race' || state.recordType === 'qualifying'; elements.recordPositionTabs.hidden = !showPositions; if (!showPositions) return;
    if (!elements.recordPositionTabs.children.length) {
      const exact = Array.from({ length: 15 }, (_, index) => [String(index + 1), 'P' + (index + 1)]);
      const other = [['top3', 'Top 3'], ['top5', 'Top 5'], ['outside3', 'Outside Top 3'], ['outside5', 'Outside Top 5'], ['all', 'All']];
      const buttons = (choices) => choices.map(([value, label]) =>
        `<button class="position-tab" type="button" data-record-position="${value}" aria-pressed="false">${label}</button>`
      ).join('');
      elements.recordPositionTabs.innerHTML = `<div class="record-position-options" role="group" aria-label="Exact position">${buttons(exact)}</div><div class="record-position-options" role="group" aria-label="Position summaries">${buttons(other)}</div>`;
    }
    elements.recordPositionTabs.querySelectorAll('[data-record-position]').forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.recordPosition === state.recordPosition)));
  }
  function renderSpecialRecords(drivers) {
    const records = [{ label: 'Most fastest laps', value: (driver) => driver.fastestLaps, unit: 'fastest laps' }, { label: 'Most laps led', value: (driver) => driver.lapsLed, unit: 'laps led' }, { label: 'Most poles', value: (driver) => driver.poles, unit: 'poles' }, { label: 'Most race starts', value: (driver) => driver.completed.length, unit: 'starts' }];
    elements.records.innerHTML = `<div class="special-records">${records.map((record) => { const ranked = [...drivers].sort((a, b) => record.value(b) - record.value(a) || a.name.localeCompare(b.name)).slice(0, 8); return `<article class="special-record-card"><h3>${record.label}</h3><ol>${ranked.map((driver, index) => `<li><span>${index + 1}</span>${driverLink(driver.name, 'record-driver-link')}<strong>${record.value(driver)}</strong></li>`).join('')}</ol><p>${record.unit} across all archived seasons</p></article>`; }).join('')}</div>`;
  }
  function getEligibleLapRounds(season) {
    return season.races.map((race, index) => ({ index, laps: race.lapDataKnown===false?null:getRoundLaps(race) })).filter((round) => round.laps && season.drivers.some((driver) => driver.results[round.index]?.position !== null));
  }
  function renderLeadPeriodTabs() {
    const visible = state.recordType === 'lead-percentage'; elements.leadPeriodTabs.hidden = !visible; if (!visible) return;
    const periods = [{ id: 'overall', label: 'Overall' }, ...archiveGroups.map(g=>({id:g.id,label:g.label})), ...seasons.filter(s=>s.id!=='time-trials').map((season) => ({ id: season.id, label: season.name }))];
    if (!periods.some((period) => period.id === state.leadPeriod)) state.leadPeriod = 'overall';
    elements.leadPeriodTabs.innerHTML = periods.map((period) => `<button class="lead-period-tab" type="button" data-lead-period="${escapeHtml(period.id)}" aria-pressed="${period.id === state.leadPeriod}">${escapeHtml(period.label)}</button>`).join('');
  }
  function getLeadPercentageRows() {
    const selectedSeasons = scopedSeasons(state.leadPeriod==='overall'?state.archiveScope:state.leadPeriod);
    const eligibleRounds = selectedSeasons.flatMap((season) => getEligibleLapRounds(season).map((round) => ({ ...round, season })));
    const totalLaps = eligibleRounds.reduce((total, round) => total + round.laps, 0);
    const rows = getCareerDrivers().map((careerDriver) => {
      let lapsLed = 0; let starts = 0; let startedRaceLaps = 0;
      eligibleRounds.forEach(({ season, index, laps }) => {
        const driver = season.drivers.find((entry) => entry.name === careerDriver.name); const result = driver?.results[index];
        if (result?.position !== null && result?.position !== undefined) { starts += 1; lapsLed += result.lapsLed || 0; startedRaceLaps += laps; }
      });
      return { ...careerDriver, lapsLed, starts, startedRaceLaps, percentage: totalLaps ? lapsLed / totalLaps * 100 : 0, startedRacePercentage: startedRaceLaps ? lapsLed / startedRaceLaps * 100 : 0 };
    }).filter((driver) => driver.starts).sort((a, b) => b.percentage - a.percentage || b.lapsLed - a.lapsLed || a.name.localeCompare(b.name));
    return { rows, totalLaps, rounds: eligibleRounds.length };
  }
  function renderLeadPercentageRecords() {
    const { rows, totalLaps, rounds } = getLeadPercentageRows(); const period = state.leadPeriod === 'overall' ? scopeLabel(state.archiveScope) : scopeLabel(state.leadPeriod);
    elements.records.innerHTML = `<div class="records-header"><div><p class="eyebrow">Race control</p><h3>Laps led percentage</h3></div><p>${escapeHtml(period)} · ${rounds} round${rounds === 1 ? '' : 's'} with a stated lap count · ${number.format(totalLaps)} eligible laps.</p></div><div class="table-shell records-table-shell"><table class="records-table lead-percentage-table"><thead><tr><th>Rank</th><th>Driver</th><th>Laps led</th><th>Eligible race laps</th><th>% led</th><th>Starts</th></tr></thead><tbody>${rows.map((driver, index) => `<tr><td class="standing-rank ${index < 3 ? 'top-three' : ''}">${String(index + 1).padStart(2, '0')}</td><td>${driverLink(driver.name, 'record-driver-link')}</td><td>${driver.lapsLed}</td><td>${number.format(totalLaps)}</td><td class="record-total">${driver.percentage.toFixed(1)}%</td><td>${driver.starts}</td></tr>`).join('') || '<tr><td colspan="6">No rounds with stated lap counts and classified results are available.</td></tr>'}</tbody></table></div><p class="lead-percentage-note">The percentage is each driver’s laps led divided by the total scheduled laps in completed rounds whose calendar entry includes a lap count.</p>`;
  }
  function renderLeadPercentageRecords() {
    const { rows, totalLaps, rounds } = getLeadPercentageRows(); const period = state.leadPeriod === 'overall' ? scopeLabel(state.archiveScope) : scopeLabel(state.leadPeriod);
    elements.records.innerHTML = `<div class="records-header"><div><p class="eyebrow">Race control</p><h3>Laps led percentage</h3></div><p>${escapeHtml(period)} - ${rounds} round${rounds === 1 ? '' : 's'} with a stated lap count - ${number.format(totalLaps)} eligible laps.</p></div><div class="table-shell records-table-shell"><table class="records-table lead-percentage-table"><thead><tr><th>Rank</th><th>Driver</th><th>Laps led</th><th>All race laps</th><th>% of all laps</th><th>% of started laps</th><th>Starts</th></tr></thead><tbody>${rows.map((driver, index) => `<tr><td class="standing-rank ${index < 3 ? 'top-three' : ''}">${String(index + 1).padStart(2, '0')}</td><td>${driverLink(driver.name, 'record-driver-link')}</td><td>${driver.lapsLed}</td><td>${number.format(totalLaps)}</td><td class="record-total">${driver.percentage.toFixed(1)}%</td><td class="lap-led-percent">${driver.startedRacePercentage.toFixed(1)}%</td><td>${driver.starts}</td></tr>`).join('') || '<tr><td colspan="7">No rounds with stated lap counts and classified results are available.</td></tr>'}</tbody></table></div><p class="lead-percentage-note">% of all laps uses the total scheduled laps in completed rounds. % of started laps uses only the scheduled laps from rounds where that driver recorded a classified start.</p>`;
  }
  const leadSortDefaults = { name: 'asc', lapsLed: 'desc', totalLaps: 'desc', percentage: 'desc', startedRaceLaps: 'desc', startedRacePercentage: 'desc', starts: 'desc' };
  function getLeadSortValue(driver, key, totalLaps) { return key === 'totalLaps' ? totalLaps : driver[key]; }
  function sortLeadRows(rows, totalLaps) {
    return [...rows].sort((a, b) => {
      const aValue = getLeadSortValue(a, state.leadSortKey, totalLaps); const bValue = getLeadSortValue(b, state.leadSortKey, totalLaps);
      const comparison = typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue;
      return comparison * (state.leadSortDirection === 'asc' ? 1 : -1) || b.percentage - a.percentage || a.name.localeCompare(b.name);
    });
  }
  function leadSortHeader(label, key) {
    const active = state.leadSortKey === key;
    return `<th><button class="sort-button" type="button" data-lead-sort-key="${key}" aria-pressed="${active}">${label} <span class="sort-icon" aria-hidden="true">${active ? (state.leadSortDirection === 'asc' ? '↑' : '↓') : '↕︎'}</span></button></th>`;
  }
  function renderLeadPercentageRecords() {
    const { rows, totalLaps, rounds } = getLeadPercentageRows(); const period = state.leadPeriod === 'overall' ? scopeLabel(state.archiveScope) : scopeLabel(state.leadPeriod); const sorted = sortLeadRows(rows, totalLaps);
    elements.records.innerHTML = `<div class="records-header"><div><p class="eyebrow">Race control</p><h3>Laps led percentage</h3></div><p>${escapeHtml(period)} - ${rounds} round${rounds === 1 ? '' : 's'} with a stated lap count - ${number.format(totalLaps)} eligible laps.</p></div><div class="table-shell records-table-shell"><table class="records-table lead-percentage-table"><thead><tr><th>Order</th>${leadSortHeader('Driver', 'name')}${leadSortHeader('Laps led', 'lapsLed')}${leadSortHeader('All race laps', 'totalLaps')}${leadSortHeader('% of all laps', 'percentage')}${leadSortHeader('Laps in starts', 'startedRaceLaps')}${leadSortHeader('% of started laps', 'startedRacePercentage')}${leadSortHeader('Starts', 'starts')}</tr></thead><tbody>${sorted.map((driver, index) => `<tr><td class="standing-rank ${index < 3 ? 'top-three' : ''}">${String(index + 1).padStart(2, '0')}</td><td>${driverLink(driver.name, 'record-driver-link')}</td><td>${driver.lapsLed}</td><td>${number.format(totalLaps)}</td><td class="record-total">${driver.percentage.toFixed(1)}%</td><td>${number.format(driver.startedRaceLaps)}</td><td class="lap-led-percent">${driver.startedRacePercentage.toFixed(1)}%</td><td>${driver.starts}</td></tr>`).join('') || '<tr><td colspan="8">No rounds with stated lap counts and classified results are available.</td></tr>'}</tbody></table></div><p class="lead-percentage-note">Click a heading to sort. % of all laps uses the total scheduled laps in completed rounds. % of started laps and Laps in starts use only rounds where that driver recorded a classified start.</p>`;
  }
  function renderPointsSystem() {
    const season = getSeason(); const scoring = season.scoring;
    document.querySelector('#scoring-season-label').textContent = season.name + ' points system';
    if(season.aggregate||season.noBonus){
      document.querySelector('#scoring-description').textContent=season.aggregate?'Combined recorded points from each individual season; this is not a championship. No cross-season drops are applied.':season.eventType==='time-trial'?'Time Trials count for starts, wins and finishing positions. No championship points or qualifying.':'Finish points only: P1 earns 75, decreasing by 5 per position through P15. No bonus points.';
      elements.pointsSystem.innerHTML=season.aggregate||season.eventType==='time-trial'?'':Object.keys(pointsSystem).map(place=>`<div class="point-cell"><span>P${place}</span><strong>${pointsSystem[place]}</strong></div>`).join('');
      return;
    }
    document.querySelector('#scoring-description').textContent = scoring
      ? 'P1 earns 15 base points down to 1 for P15, regardless of field size. The table includes the +10, +5, and +3 podium bonuses. Pole, fastest lap, most laps led, and inversion are added separately.'
      : 'Championship points are awarded to the top 15 finishers. Pole position and fastest lap each earn one bonus point.' + (Number(season.id) >= 4 ? ' The pole winner earns four more points for inverting the field, for five total including pole.' : '');
    const finishPoints = Object.keys(pointsSystem).map((place) => `<div class="point-cell"><span>P${place}</span><strong>${finishingPoints(season, place)}</strong></div>`).join('');
    const bonusPoints = [
      ['Pole position', '+' + (scoring?.pole ?? 1), 'One point for earning pole.'],
      ['Fastest lap', '+' + (scoring?.fastestLap ?? 1), 'One point for setting fastest lap.'],
      ...(scoring ? [['Most laps led', '+' + scoring.mostLapsLed, 'Awarded for leading the most laps.']] : []),
      ...(Number(season.id) >= 4 ? [['Invert field', '+' + (scoring?.invert ?? championshipInvertBonus), 'Only the pole winner can earn it, for +5 total including pole.']] : [])
    ].map(([label, points, description]) => `<div class="point-cell point-cell-bonus"><span>${label}</span><strong>${points}</strong><small>${description}</small></div>`).join('');
    elements.pointsSystem.innerHTML = finishPoints + bonusPoints;
  }
  function renderBonusBreakdown(season = getSeason(), targetId = 'bonus-breakdown') {
    const target = document.getElementById(targetId);
    target.hidden = !season.scoring;
    if (target.hidden) return;
    const { pole, fastestLap, mostLapsLed, invert, baseMax } = season.scoring;
    const poleInvert = pole + invert;
    const columns = [
      ['Finish only', 0], ['Either pole or fastest lap', pole], ['Both pole and fastest lap', pole + fastestLap],
      ['Most laps led only', mostLapsLed], ['Most laps led + either', mostLapsLed + pole], ['Most laps led + both', mostLapsLed + pole + fastestLap]
    ];
    const inversion = [
      ['Pole + invert', poleInvert], ['Add fastest lap', poleInvert + fastestLap],
      ['Add most laps led', poleInvert + mostLapsLed], ['Add both', poleInvert + fastestLap + mostLapsLed]
    ];
    const table = (title, cols) => '<div><h4>' + title + '</h4><div class="gto-bonus-fit"><table aria-label="' + title + '"><thead><tr><th scope="col">Finish</th>' +
      cols.map(([label, points]) => '<th scope="col">' + label + '<small>' + (points ? '+' + points : 'No extra bonus') + '</small></th>').join('') +
      '</tr></thead><tbody>' + Array.from({ length: baseMax }, (_, i) => {
        const place = i + 1;
        return '<tr><th scope="row">P' + place + '</th>' + cols.map(([, bonus]) => '<td>' + (finishingPoints(season, place) + bonus) + '</td>').join('') + '</tr>';
      }).join('') + '</tbody></table></div></div>';
    target.querySelector('.gto-bonus-tables').innerHTML = table('Without inversion', columns) + table('With pole and inversion', inversion);
  }

  function renderSeason() { const standings = calculateStandings(getSeason()); renderTabs(); renderOverview(standings); renderCarClassStats(); renderStandings(standings); renderSchedule(); renderRoundPicker(); renderRoundResults(); }
  function legacyOpenDriverV1(name, scroll = true) { if (!getCareerDriver(name)) return; state.selectedDriver = name; renderProfileSelector(); renderDriverProfile(); if (scroll) previewGo('driver-profile'); }

  document.addEventListener('click', (event) => { const button = event.target.closest('[data-driver-name]'); if (button) openDriver(button.dataset.driverName); });
  elements.tabs.addEventListener('click', (event) => { const tab = event.target.closest('[data-season-index]'); if (tab) { selectPreviewSeason(Number(tab.dataset.seasonIndex)); state.roundIndex = 0; renderSeason(); elements.tabs.querySelector('[data-season-index="' + tab.dataset.seasonIndex + '"]')?.focus({preventScroll:true}); } });
  elements.roundSelect.addEventListener('change', (event) => { state.roundIndex = Number(event.target.value); renderRoundResults(); renderPowerRankings(); });
  elements.driverSelect.addEventListener('change', (event) => openDriver(event.target.value, false));
  elements.driverProfile.addEventListener('click', (event) => { const button = event.target.closest('[data-profile-sort-section]'); if (!button) return; const section = button.dataset.profileSortSection; const key = button.dataset.profileSortKey; const [keyName, directionName] = profileSectionStateKeys[section]; if (state[keyName] === key) state[directionName] = state[directionName] === 'asc' ? 'desc' : 'asc'; else { state[keyName] = key; state[directionName] = profileSectionSortDefaults[section][key]; } renderDriverProfile(); });
  elements.driverProfile.addEventListener('click', (event) => { const button = event.target.closest('[data-profile-log-sort-key]'); if (!button) return; const key = button.dataset.profileLogSortKey; if (state.profileLogSortKey === key) state.profileLogSortDirection = state.profileLogSortDirection === 'asc' ? 'desc' : 'asc'; else { state.profileLogSortKey = key; state.profileLogSortDirection = profileLogSortDefaults[key]; } renderDriverProfile(); });
  elements.carClassTabs.addEventListener('click', (event) => { const tab = event.target.closest('[data-car-class]'); if (tab) { state.carClass = tab.dataset.carClass; renderCarClassStats(); } });
  elements.carClassContent.addEventListener('click', (event) => { const button = event.target.closest('[data-car-sort-key]'); if (!button) return; const key = button.dataset.carSortKey; if (state.carSortKey === key) state.carSortDirection = state.carSortDirection === 'asc' ? 'desc' : 'asc'; else { state.carSortKey = key; state.carSortDirection = sortDefaults[key]; } renderCarClassStats(); });
  elements.standingsHeaders.addEventListener('click', (event) => { const button = event.target.closest('[data-sort-key]'); if (!button) return; const key = button.dataset.sortKey; if (state.sortKey === key) state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc'; else { state.sortKey = key; state.sortDirection = sortDefaults[key]; } const season = getSeason(); renderStandings(calculateStandings(season, { applyChampionshipPointDrops: getStandingsUsePointDrops(season), applyChampionshipBonusPoints: true })); });
  elements.standingsViewControls?.addEventListener('click', (event) => { const button = event.target.closest('[data-standings-mode]'); if (!button) return; state.standingsMode = button.dataset.standingsMode; renderSeason(); });
  elements.recordTypeTabs.addEventListener('click', (event) => { const tab = event.target.closest('[data-record-type]'); if (tab) { state.recordType = tab.dataset.recordType; renderRecords(); if(previewCurrent==='records')previewSave('records',true); } });
  elements.records.addEventListener('click', (event) => { const button = event.target.closest('[data-lead-sort-key]'); if (!button) return; const key = button.dataset.leadSortKey; if (state.leadSortKey === key) state.leadSortDirection = state.leadSortDirection === 'asc' ? 'desc' : 'asc'; else { state.leadSortKey = key; state.leadSortDirection = leadSortDefaults[key]; } renderRecords(); });
  elements.recordPositionTabs.addEventListener('click', (event) => { const tab = event.target.closest('[data-record-position]'); if (tab) { state.recordPosition = tab.dataset.recordPosition; renderRecords(); } });
  elements.leadPeriodTabs.addEventListener('click', (event) => { const tab = event.target.closest('[data-lead-period]'); if (tab) { state.leadPeriod = tab.dataset.leadPeriod; renderRecords(); } });
  /*
   * Archive expansion.  Everything below reads directly from window.GTO_DATA so
   * adding a season, a driver, or another completed race automatically flows
   * through the charts, records, comparison, and track pages.
   */
  const enhPalette = ['#2864ff', '#d93b19', '#0c8b5c', '#8a3ffc', '#d18b00', '#007b9e', '#c12677', '#4f6b00', '#9b3e00', '#255bdb', '#6d4c41', '#00695c', '#ad1457', '#455a64', '#7b1fa2', '#1565c0', '#ef6c00', '#2e7d32'];
  function enhResultHasFinish(result) { return result && result.position !== null && result.position !== undefined; }
  function enhResultHasQualifying(result) { return result && result.qualifyingPosition !== null && result.qualifyingPosition !== undefined; }
  function enhPositionChange(result) { return enhResultHasFinish(result) && enhResultHasQualifying(result) ? result.qualifyingPosition - result.position : null; }
  function enhOvertakeDefendScore(result, starterCount) {
    if (!enhResultHasFinish(result) || !enhResultHasQualifying(result) || starterCount < 2) return null;
    const qualifying = result.qualifyingPosition; const finish = result.position; const denominator = starterCount - 1;
    if (qualifying === 1 && finish === 1) return 100;
    const score = 100 * (0.65 * ((starterCount - finish) / denominator) ** 2 + 0.35 * (((starterCount - qualifying) / denominator) + ((qualifying - finish) / denominator)));
    return Math.max(0, Math.min(100, score));
  }
  function enhRacecraftScore(result, starterCount) {
    if (!enhResultHasFinish(result) || !enhResultHasQualifying(result) || starterCount < 2) return null;
    const start = Math.max(1, Math.min(starterCount, result.qualifyingPosition));
    const finish = Math.max(1, Math.min(starterCount, result.position));
    const denominator = starterCount - 1;
    const passValue = (positionReached) => 1 + (starterCount - positionReached) / denominator;
    const passValueTotal = (from, to) => {
      let total = 0;
      for (let positionReached = from - 1; positionReached >= to; positionReached -= 1) total += passValue(positionReached);
      return total;
    };
    const maximumPassValue = passValueTotal(start, 1);
    const gainedPassValue = finish < start ? passValueTotal(start, finish) : 0;
    const overtakingScore = maximumPassValue ? 100 * gainedPassValue / maximumPassValue : 0;
    const defenseScore = 100 * (1 - Math.max(0, finish - start) / (starterCount - start + 1));
    const overtakingWeight = (start - 1) / denominator;
    const racecraft = overtakingScore * overtakingWeight + defenseScore * (1 - overtakingWeight);
    return Math.max(0, Math.min(100, racecraft));
  }
  function enhChange(value) { return value === null || value === undefined ? '—' : (value > 0 ? '+' : '') + value; }
  function enhTrackName(race) {
    if (race.historyTrack) return race.historyTrack;
    const raw = String(race.name || 'TBC').replace(/\s*\([^)]+\)\s*$/, '').trim();
    const compact = raw.toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (compact === 'lemans' || compact === 'houratlemans' || compact === 'houroflemans') return 'Le Mans';
    if (compact === 'daytonarc' || compact === 'daytonaroadcourse') return 'Daytona Road Course';
    if (compact === 'bathurst' || compact === 'mountpanorama') return 'Mount Panorama';
    if (/n.rburgring/i.test(raw) || /^gr\.?\s*3\s+n/i.test(raw)) return 'Nurburgring';
    return raw || 'TBC';
  }
  const enhCrownJewelRaces = new Set(['daytona 50.0', 'hour at lemans', 'blue moon']);
  function enhIsCrownJewelRace(raceOrName) {
    if(raceOrName?.historical||raceOrName?.eventType==='time-trial')return false;
    const raw = typeof raceOrName === 'string' ? raceOrName : raceOrName?.name;
    const base = String(raw || '').replace(/\s*\([^)]+\)\s*$/, '').trim().toLowerCase();
    return enhCrownJewelRaces.has(base);
  }
  function enhCrownJewelName(raceOrName) {
    const raw = typeof raceOrName === 'string' ? raceOrName : raceOrName?.name;
    const label = escapeHtml(raw || 'TBC');
    return enhIsCrownJewelRace(raw) ? '<span class="crown-jewel-name" title="Crown Jewel race">' + label + '</span>' : label;
  }
  function enhCrownJewelWins(name) {
    return enhAllEntries().filter((entry) => entry.name === name && entry.result.position === 1 && enhIsCrownJewelRace(entry.race)).length;
  }
  function enhRoundLabel(entry) { return entry.season.name + ' R' + (entry.roundIndex + 1); }
  function enhColor(name) {
    let value = 0;
    for (let index = 0; index < name.length; index += 1) value = (value * 31 + name.charCodeAt(index)) >>> 0;
    return enhPalette[value % enhPalette.length];
  }
  function enhAllRounds(seasonFilter) {
    const selected = scopedSeasons(seasonFilter ?? state.archiveScope);
    return selected.flatMap((season) => getArchiveRounds(season).map(({ race, index }) => ({ season, seasonIndex: seasons.indexOf(season), race, roundIndex: index })));
  }
  function enhAllEntries(seasonFilter) {
    return enhAllRounds(seasonFilter).flatMap((round) => round.season.drivers.map((driver) => ({
      name: driver.name, driver, result: driver.results[round.roundIndex] || {}, season: round.season, seasonIndex: round.seasonIndex,
      race: round.race, roundIndex: round.roundIndex
    })));
  }
  function enhEntriesForDriver(name, seasonFilter) {
    return enhAllEntries(seasonFilter).filter((entry) => entry.name === name).map((entry) => ({ ...entry.result, ...entry, positionChange: enhPositionChange(entry.result) }));
  }
  function enhCareerNames() { return [...new Set(enhAllEntries().map((entry) => entry.name))].sort((a, b) => a.localeCompare(b)); }
  function enhEntriesWithResult(entries) { return entries.filter((entry) => enhResultHasFinish(entry) || enhResultHasQualifying(entry)); }
  function getStats(results) {
    const completed = results.filter((result) => enhResultHasFinish(result));
    const qualifying = results.filter((result) => enhResultHasQualifying(result));
    const positionCounts = Object.fromEntries(Array.from({ length: 15 }, (_, index) => [index + 1, 0]));
    const qualifyingCounts = Object.fromEntries(Array.from({ length: 15 }, (_, index) => [index + 1, 0]));
    completed.forEach((result) => { if (result.position <= 15) positionCounts[result.position] += 1; });
    qualifying.forEach((result) => { if (result.qualifyingPosition <= 15) qualifyingCounts[result.qualifyingPosition] += 1; });
    const changes = completed.filter((result) => enhResultHasQualifying(result)).map((result) => result.qualifyingPosition - result.position);
    const positionsGained = changes.filter((value) => value > 0).reduce((total, value) => total + value, 0);
    const positionsLost = changes.filter((value) => value < 0).reduce((total, value) => total + Math.abs(value), 0);
    return {
      completed, qualifying, positionCounts, qualifyingCounts,
      points: results.reduce((total, result) => total + (result.points || 0), 0),
      wins: positionCounts[1], podiums: completed.filter((result) => result.position <= 3).length,
      poles: results.filter((result) => result.pole).length, fastestLaps: results.filter((result) => result.fastestLap).length,
      lapsLed: results.reduce((total, result) => total + (result.lapsLed || 0), 0),
      avgFinish: completed.length ? completed.reduce((total, result) => total + result.position, 0) / completed.length : null,
      avgQualifying: qualifying.length ? qualifying.reduce((total, result) => total + result.qualifyingPosition, 0) / qualifying.length : null,
      positionsGained, positionsLost, netPositions: positionsGained - positionsLost
    };
  }
  function enhStreakLabel(streak) {
    return streak && streak.length ? streak.length + ' (' + enhRoundLabel(streak.start) + '–' + enhRoundLabel(streak.end) + ')' : '—';
  }
  function enhLongestDriverStreak(name, predicate, seasonFilter) {
    const rounds = enhAllRounds(seasonFilter); let current = null; let best = null;
    rounds.forEach((round) => {
      const driver = round.season.drivers.find((item) => item.name === name);
      const result = driver ? driver.results[round.roundIndex] : null;
      const entry = result ? { ...result, name, season: round.season, seasonIndex: round.seasonIndex, race: round.race, roundIndex: round.roundIndex } : null;
      if (entry && enhResultHasFinish(entry) && predicate(entry)) {
        if (!current) current = { length: 0, start: entry, end: entry };
        current.length += 1; current.end = entry;
        if (!best || current.length > best.length) best = { ...current };
      } else current = null;
    });
    return best || { length: 0, start: null, end: null };
  }
  function enhLongestSameFinish(name, seasonFilter) {
    const rounds = enhAllRounds(seasonFilter); let current = null; let best = null;
    rounds.forEach((round) => {
      const driver = round.season.drivers.find((item) => item.name === name);
      const result = driver ? driver.results[round.roundIndex] : null;
      const entry = result ? { ...result, name, season: round.season, seasonIndex: round.seasonIndex, race: round.race, roundIndex: round.roundIndex } : null;
      if (!entry || !enhResultHasFinish(entry)) { current = null; return; }
      if (current && current.position === entry.position) { current.length += 1; current.end = entry; }
      else current = { length: 1, position: entry.position, start: entry, end: entry };
      if (!best || current.length > best.length) best = { ...current };
    });
    return best || { length: 0, position: null, start: null, end: null };
  }
  function enhChampionships(name, seasonFilter) {
    return scopedSeasons(seasonFilter ?? state.archiveScope).filter(s=>s.eventType!=='time-trial')
      .filter((season) => getChampionshipFinishingStandings(season)[0]?.name === name).length;
  }
  function enhCareerBests(name) {
    const entries = enhEntriesForDriver(name).filter((entry) => enhResultHasFinish(entry) || enhResultHasQualifying(entry));
    const finishes = entries.filter((entry) => enhResultHasFinish(entry));
    const qualifying = entries.filter((entry) => enhResultHasQualifying(entry));
    const bestMove = entries.filter((entry) => entry.positionChange !== null).sort((a, b) => b.positionChange - a.positionChange)[0];
    const mostLed = entries.slice().sort((a, b) => (b.lapsLed || 0) - (a.lapsLed || 0))[0];
    return {
      bestFinish: finishes.length ? Math.min(...finishes.map((entry) => entry.position)) : null,
      bestQualifying: qualifying.length ? Math.min(...qualifying.map((entry) => entry.qualifyingPosition)) : null,
      bestMove, mostLed,
      winStreak: enhLongestDriverStreak(name, (entry) => entry.position === 1),
      podiumStreak: enhLongestDriverStreak(name, (entry) => entry.position <= 3)
    };
  }
  function enhSvgLine(points) {
    let path = ''; let active = false;
    points.forEach((point) => {
      if (!point) { active = false; return; }
      path += (active ? ' L' : 'M') + point.x.toFixed(1) + ' ' + point.y.toFixed(1); active = true;
    });
    return path;
  }
  function enhProgressionMetricControls(scope, active) {
    return '<div class="segmented-controls progression-metric" role="group" aria-label="' + (scope === 'driver' ? 'Driver' : 'Team') + ' graph metric">' +
      [['position', 'Championship Position'], ['points', 'Total Points']].map(([metric, label]) =>
        '<button type="button" data-' + scope + '-progression-metric="' + metric + '" aria-pressed="' + (metric === active) + '">' + label + '</button>'
      ).join('') + '</div>';
  }
  function enhStandingsChart(rounds, series, metric, scope, checkpoints) {
    const showingPoints = metric === 'points';
    const width = 1080; const height = 465; const margin = { top: checkpoints ? 38 : 24, right: 36, bottom: 61, left: 82 };
    const plotWidth = width - margin.left - margin.right; const plotHeight = height - margin.top - margin.bottom;
    const values = series.flatMap(({ values }) => values.filter(Number.isFinite));
    const maxPosition = Math.max(1, ...values);
    const low = Math.min(0, ...values); const high = Math.max(1, ...values);
    const rawStep = (high - low) / 5; const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const step = ([1, 2, 2.5, 5, 10].find((item) => item >= rawStep / magnitude) || 10) * magnitude;
    const minPoints = Math.floor(low / step) * step; const maxPoints = Math.ceil(high / step) * step;
    const ticks = showingPoints ? Array.from({ length: Math.round((maxPoints - minPoints) / step) + 1 }, (_, i) => minPoints + i * step)
      : Array.from({ length: maxPosition }, (_, i) => i + 1);
    const x = (index) => margin.left + (rounds.length === 1 ? plotWidth / 2 : index / (rounds.length - 1) * plotWidth);
    const y = (value) => margin.top + plotHeight * (showingPoints ? (maxPoints - value) / (maxPoints - minPoints) : (value - 1) / Math.max(maxPosition - 1, 1));
    const yLabel = showingPoints ? 'Total points' : 'Championship position';
    const format = (value) => showingPoints ? constructorsPoints(value) : 'P' + value;
    const grid = ticks.map((value) => '<line class="chart-grid" x1="' + margin.left + '" x2="' + (width - margin.right) + '" y1="' + y(value) + '" y2="' + y(value) + '"></line><text class="chart-axis" x="' + (margin.left - 11) + '" y="' + (y(value) + 5) + '" text-anchor="end">' + format(value) + '</text>').join('');
    const labels = rounds.map((round, i) => '<text class="chart-axis" x="' + x(i) + '" y="' + (height - 33) + '" text-anchor="middle">R' + (round.index + 1) + '</text>').join('');
    const checkpointMarkers = checkpoints ? rounds.map((round, index) => {
      const count = checkpoints.get(round.index + 1);
      if (!count) return '';
      return '<line class="chart-checkpoint-line" x1="' + x(index) + '" x2="' + x(index) + '" y1="' + (margin.top - 6) + '" y2="' + (height - margin.bottom) + '"></line>' +
        '<text class="chart-axis chart-checkpoint-label" x="' + x(index) + '" y="22" text-anchor="' + (index === rounds.length - 1 ? 'end' : 'middle') + '">' + count + ' drop' + (count === 1 ? '' : 's') + '</text>';
    }).join('') : '';
    const lines = series.filter((item) => item.visible).map(({ name, color, values, drops, notes }) => {
      const points = values.map((value, index) => Number.isFinite(value) ? { x: x(index), y: y(value), value, round: rounds[index].index + 1, dropped: drops?.[index], note: notes?.[index] } : null);
      return '<path class="progression-line" d="' + enhSvgLine(points) + '" stroke="' + color + '"><title>' + escapeHtml(name) + '</title></path>' +
        points.filter(Boolean).map((point) => '<circle cx="' + point.x + '" cy="' + point.y + '"' +
          (point.dropped ? ' class="progression-drop" r="5" fill="var(--card)" stroke="' + color + '" stroke-width="2"' : ' r="4" fill="' + color + '"') +
          '><title>' + escapeHtml(name + ' · Round ' + point.round + ': ' + format(point.value) + (showingPoints ? ' points' : '') + (point.note ? ' · ' + point.note : point.dropped ? ' (dropped round)' : '')) + '</title></circle>').join('');
    }).join('');
    return '<div class="chart-scroll championship-progression-chart"><svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + scope + ' ' + yLabel.toLowerCase() + ' after each completed race">' + grid + labels + checkpointMarkers + lines +
      '<text class="chart-axis" x="' + (margin.left + plotWidth / 2) + '" y="' + (height - 9) + '" text-anchor="middle">Race rounds</text><text class="chart-axis" transform="translate(17 ' + (margin.top + plotHeight / 2) + ') rotate(-90)" text-anchor="middle">' + yLabel + '</text></svg></div>';
  }
  const seasonFourDropCheckpoints = new Map([[5, 1], [10, 2], [14, 3]]);
  function enhProgressionData(season, finalStandings, applyingDrops, checkpoints) {
    const rounds = getArchiveRounds(season).filter(({ index }) => season.drivers.some((driver) => enhResultHasFinish(driver.results[index])));
    const names = season.drivers.map((driver) => driver.name);
    const series = Object.fromEntries(names.map((name) => [name, []]));
    const raceLabel = (index) => 'R' + (index + 1) + ' ' + season.races[index].name;
    const finalDrops = new Map(finalStandings.map((driver) => [driver.name, driver.droppedRoundIds]));
    let activeDrops = new Map();
    const inactiveCheckpointDrops = new Set();
    rounds.forEach((round, roundNumber) => {
      const count = checkpoints?.get(round.index + 1);
      const rows = calculateStandings(season, {
        applyChampionshipPointDrops: applyingDrops, applyChampionshipBonusPoints: true,
        rounds: rounds.slice(0, roundNumber + 1),
        pointDropCount: checkpoints ? (count || 0) : undefined,
        dropRoundsByDriver: checkpoints ? (count ? undefined : activeDrops) : finalDrops,
      });
      const standings = new Map(rows.map((driver) => [driver.name, driver]));
      names.forEach((name) => {
        const driver = standings.get(name);
        if (!driver) { series[name].push(null); return; }
        let dropped = !checkpoints && driver.droppedRoundIds.has(round.index);
        let note = '';
        if (count) {
          const previous = activeDrops.get(name) || inactiveCheckpointDrops;
          const excluded = [...driver.droppedRoundIds].filter((id) => !previous.has(id));
          const restored = [...previous].filter((id) => !driver.droppedRoundIds.has(id));
          dropped = excluded.length > 0 || restored.length > 0;
          note = [excluded.length ? 'Dropped: ' + excluded.map(raceLabel).join(', ') : '',
            restored.length ? 'Restored: ' + restored.map(raceLabel).join(', ') : ''].filter(Boolean).join(' · ');
        }
        series[name].push({ position: driver.championshipPosition, points: driver.points, dropped, note });
      });
      if (count) {
        // Record the chosen rounds only when arriving at a checkpoint. Do not revise past points.
        // Include drivers who have only missed rounds so far; their misses still count as drop slots.
        activeDrops = new Map(season.drivers.map((driver) => [driver.name, standings.get(driver.name)?.droppedRoundIds ??
          new Set(rounds.slice(0, count).map(({ index }) => index))]));
      }
    });
    return { rounds, names: names.filter((name) => series[name].some(Boolean)), series };
  }
  function enhRenderProgression() {
    const container = elements.progressionChart; const controls = elements.progressionControls; if (!container || !controls) return;
    const currentSeason = getSeason(); const applyingDrops = getStandingsUsePointDrops(currentSeason);
    const finalStandings = calculateStandings(currentSeason, { applyChampionshipPointDrops: applyingDrops, applyChampionshipBonusPoints: true });
    const checkpoints = applyingDrops && currentSeason.id === '4' ? seasonFourDropCheckpoints : null;
    const data = enhProgressionData(currentSeason, finalStandings, applyingDrops, checkpoints);
    const title = document.querySelector('#progression-title');
    if (title) title.textContent = checkpoints ? 'Checkpoint Standings' : 'Standings progression';
    if (!state.progressionMode) state.progressionMode = 'all';
    if (!state.progressionSelected) state.progressionSelected = new Set();
    if (state.progressionMode === 'select' && !state.progressionSelected.size) finalStandings.slice(0, 5).forEach((driver) => state.progressionSelected.add(driver.name));
    const visible = state.progressionMode === 'all' ? new Set(data.names)
      : state.progressionMode === 'top5' ? new Set(finalStandings.slice(0, 5).map((driver) => driver.name))
        : state.progressionSelected;
    const metric = state.driverProgressionMetric || 'position';
    const description = document.querySelector('#progression-description');
    if (description) description.textContent = (metric === 'points' ? 'Running points after each race.' : 'Championship position after each race. P1 is at the top.') +
      (checkpoints ? ' Applies 1 drop after R5, 2 after R10, and 3 after R14. Hollow markers show a change in dropped results.' : applyingDrops ? ' Hollow markers show the dropped rounds used in the standings above.' : ' All rounds count.');
    controls.innerHTML = enhProgressionMetricControls('driver', metric) + '<div class="segmented-controls">' +
      [['all', 'All Drivers'], ['top5', 'Top 5'], ['select', 'Select Drivers']].map((item) => '<button class="progression-mode" type="button" data-progression-mode="' + item[0] + '" aria-pressed="' + (state.progressionMode === item[0]) + '">' + item[1] + '</button>').join('') +
      '</div><div class="progression-legend">' + data.names.map((name) => '<button type="button" class="progression-legend-item" data-progression-driver="' + escapeHtml(name) + '" aria-pressed="' + visible.has(name) + '"><i style="background:' + enhColor(name) + '"></i>' + driverLabel(name) + '</button>').join('') + '</div>';
    if (!data.rounds.length) { container.innerHTML = '<p class="no-results">No completed rounds are available for a standings progression graph.</p>'; return; }
    container.innerHTML = enhStandingsChart(data.rounds, data.names.map((name) => ({
      name: displayDriverName(name), color: enhColor(name), visible: visible.has(name),
      values: data.series[name].map((round) => round?.[metric] ?? null),
      drops: data.series[name].map((round) => round?.dropped || false),
      notes: data.series[name].map((round) => round?.note || '')
    })), metric, 'Driver', checkpoints);
  }
  function enhStandingsHeader(label, key) {
    const active = state.sortKey === key;
    return '<th scope="col"><button class="sort-button" type="button" data-sort-key="' + key + '" aria-pressed="' + active + '">' + label + ' <span class="sort-icon" aria-hidden="true">' + (active ? (state.sortDirection === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
  }
  Object.assign(sortDefaults, { positionsGained: 'desc', positionsLost: 'desc', netPositions: 'desc' });
  Object.assign(sortLabels, { positionsGained: 'total positions gained', positionsLost: 'total positions lost', netPositions: 'net positions gained/lost' });
  // Drill-down rows draw from the same entries that feed each leaderboard.
  function leaderboardRaceItem(season, race, roundIndex, value) {
    if(race.originalSeasonId){season=seasons.find(s=>s.id===race.originalSeasonId);roundIndex=race.originalRoundIndex;race=season.races[roundIndex];}
    const index = getScheduleRounds(season).findIndex(({ index }) => index === roundIndex);
    const label = season.name + ' · R' + (roundIndex + 1) + ' ' + trackHistoryName(race);
    return {
      label, value, href: index < 0 ? null : '?season=' + encodeURIComponent(season.id) + '&round=' + (index + 1) + '#results'
    };
  }
  function leaderboardNumber(value, unit) {
    return number.format(value) + ' ' + unit + (value === 1 ? '' : 's');
  }
  function standingsRacePointComponents(entry, season) {
    const position = Number(entry.position);
    const finishPoints = raceFinishPoints(entry, season);
    const finishLabel = position > 0 ? 'P' + position + ' finish' : (finishPoints ? 'Recorded race points' : 'No classified finish');
    const bonuses = getChampionshipBonus(entry, season);
    return [
      [finishLabel, finishPoints],
      ...[
        ['Pole', bonuses.polePoints], ['Fastest lap', bonuses.fastestLapPoints],
        ['Most laps led', bonuses.lapsLedPoints], ['Field inversion', bonuses.invertPoints]
      ].filter(([, points]) => points > 0)
    ];
  }
  function leaderboardDriverRaceValue(key, entry, scope) {
    const classified = enhResultHasFinish(entry);
    const qualified = enhResultHasQualifying(entry);
    const finish = classified ? 'P' + entry.position : null;
    const movement = qualified && classified ? entry.qualifyingPosition - entry.position : null;
    const led = Number(entry.lapsLed) || 0;
    const laps = getRoundLaps(entry.race);
    switch (key) {
      case 'starts': case 'completed': case 'avgFinish': return finish;
      case 'avgQualifying': return qualified ? 'P' + entry.qualifyingPosition : null;
      case 'wins': return entry.position === 1 ? 'P1' : null;
      case 'podiums': return classified && entry.position <= 3 ? finish : null;
      case 'poles': return entry.pole ? 'Pole' : null;
      case 'fastestLaps': return entry.fastestLap ? 'Fastest lap' : null;
      case 'lapsLed': return led > 0 ? leaderboardNumber(led,'lap') + ' led' : null;
      case 'lapsLedPercentage': return classified && laps > 0 ? led + ' of ' + laps + ' laps led' : null;
      case 'points': {
        const points = scope === 'standings' ? entry.championshipPoints : entry.points;
        if (!classified && !(points > 0)) return null;
        const total = leaderboardNumber(points || 0, 'point');
        return scope === 'standings'
          ? total + ' · ' + standingsRacePointComponents(entry, entry.season)
            .map(([label, value]) => label + ' = ' + number.format(value)).join(', ')
          : total;
      }
      case 'totalBonusPoints': {
        if (!entry.totalBonusPoints) return null;
        const labels = [[entry.polePoints,'Pole'],[entry.fastestLapPoints,'Fastest lap'],
          [entry.lapsLedPoints,'Most laps led'],[entry.invertPoints,'Inversion']];
        return leaderboardNumber(entry.totalBonusPoints,'point') + ' · ' +
          labels.filter(([points]) => points > 0).map(([,label]) => label).join(', ');
      }
      case 'invertPoints': return entry.invertPoints > 0 ? leaderboardNumber(entry.invertPoints,'point') + ' · Inversion' : null;
      case 'positionsGained': return movement > 0 ? '+' + movement : null;
      case 'positionsLost': return movement < 0 ? String(movement) : null;
      case 'netPositions': return movement === null || movement === 0 ? null : enhChange(movement);
      default: return null;
    }
  }
  function leaderboardDriverItems(entries, key, scope) {
    return entries.flatMap(entry => {
      const value = leaderboardDriverRaceValue(key, entry, scope);
      return value === null ? [] : [leaderboardRaceItem(entry.season, entry.race, entry.roundIndex, value)];
    });
  }
  function wireLeaderboardStats(table, scope, context, descriptors, keyAttribute, getItems, decorate) {
    if (!table) return;
    const body = table.tBodies[0];
    if (!body) return;
    const definitions = Array.from(table.tHead.rows[0].cells, cell => {
      const control = cell.querySelector('[' + keyAttribute + ']');
      return { key: control?.getAttribute(keyAttribute), label: control?.firstChild?.textContent.trim() };
    });
    const selections = state.leaderboardSelections ??= new Map();
    const previous = selections.get(scope);
    const bindings = [];
    function add(cell, descriptor, key, label, node = null, extra = '') {
      const display = (node || cell).textContent.trim();
      if (!display || display === '—') return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'standings-bonus-button leaderboard-stat-button';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', displayDriverName(descriptor.name) + ': ' + display + ' ' + label.toLowerCase() + (extra ? ' for ' + extra : ''));
      btn.dataset.leaderboardMetric = key;
      btn.append(...(node || cell).childNodes);
      if (node) node.replaceWith(btn);
      else cell.append(btn);
      const identity = JSON.stringify([context, descriptor.name, key, extra]);
      const binding = { btn, identity, descriptor, key, label, extra };
      bindings.push(binding);
      btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') === 'true';
        close();
        if (!open) show(binding);
      });
    }
    function close() {
      const active = body.querySelector('button.leaderboard-stat-button[aria-expanded=true]');
      active?.setAttribute('aria-expanded', 'false');
      active?.removeAttribute('aria-controls');
      body.querySelector('.standings-bonus-breakdown-row')?.remove();
      selections.delete(scope);
    }
    function show(binding) {
      const {btn, identity, descriptor, key, label, extra} = binding;
      const data = getItems(descriptor, key, extra);
      const items = Array.isArray(data) ? data : data.items;
      const tip = Array.isArray(data) ? '' : data.note;
      const row = document.createElement('tr');
      row.className = 'standings-bonus-breakdown-row';
      row.id = 'leaderboard-drill-' + scope;
      const source = btn.closest('tr');
      const cell = row.insertCell();
      cell.colSpan = source.cells.length;
      const caption = displayDriverName(descriptor.name) + ' · ' + label + (extra ? ' · ' + extra : '');
      cell.innerHTML = '<div class="leaderboard-drill-heading">' + escapeHtml(caption) + '</div>' +
        (tip ? '<p class="leaderboard-drill-note">' + escapeHtml(tip) + '</p>' : '') +
        (items.length ? '<ul aria-label="' + escapeHtml(caption) + '">' + items.map(item => {
          const name = escapeHtml(item.label);
          const title = item.href ? '<a href="' + escapeHtml(item.href) + '">' + name + '</a>'
            : item.track ? '<button type="button" class="profile-jump-link" data-track-details="' + escapeHtml(item.track) + '">' + name + '</button>'
            : '<strong>' + name + '</strong>';
          return '<li>' + title + '<span> · ' + escapeHtml(item.value) + '</span></li>';
        }).join('') + '</ul>' : '<p class="leaderboard-drill-note">No matching race results for this stat.</p>');
      source.after(row);
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('aria-controls', row.id);
      selections.set(scope, identity);
    }
    const bodyRows = [...body.rows];
    descriptors.forEach((descriptor, i) => {
      const row = bodyRows[i];
      if (!row) return;
      definitions.forEach(({key,label}, j) => {
        const cell = row.cells[j];
        if (!cell || !key || !label || ['name','driver','position','championshipPosition'].includes(key)) return;
        const wrap = (node, extra) => add(cell, descriptor, key, label, node, extra);
        if (!decorate?.(cell, key, wrap, descriptor) && !cell.querySelector('button,a')) wrap();
      });
    });
    const restore = bindings.find(binding => binding.identity === previous);
    if (restore) show(restore);
    else selections.delete(scope);
  }

  function overallLeaderboardItems(driver, label) {
    return driver ? {
      note: label + ' uses the average race rating × ' + driver.factor.toFixed(3) + ' participation factor.',
      items: driver.ratings.map(({season, race, roundIndex, rating}) =>
        leaderboardRaceItem(season, race, roundIndex, rating.toFixed(1) + ' race rating'))
    } : [];
  }

  function circuitLeaderboardItems(track, key, driverName) {
    if (key === 'overall') return overallLeaderboardItems(track.overallStandings.find(row => row.name === driverName), 'Track Overall');
    return track.rounds.flatMap(({season,race,roundIndex}) => {
      const finishers = season.drivers.filter(driver => enhResultHasFinish(driver.results[roundIndex]));
      let value;
      if (key === 'races') value = 'Completed race';
      if (key === 'laps') {
        const laps = getRoundLaps(race);
        if (laps > 0) value = leaderboardNumber(laps,'lap');
      }
      if (key === 'field') value = leaderboardNumber(finishers.length,'classified finisher');
      if (key === 'mostWins') {
        const winner = finishers.find(driver => driver.results[roundIndex]?.position === 1);
        if (winner && track.winLeaders.includes(winner.name)) value = winner.name + ' · P1';
      }
      return value ? [leaderboardRaceItem(season,race,roundIndex,value)] : [];
    });
  }
  function driverCircuitLeaderboardItems(driver, key) {
    const cap = {led:1,top3:3,top5:5}[key];
    return trackArchive.trackRows.flatMap(track => {
      if (key === 'raced') {
        const starts = track.rounds.filter(({season,roundIndex}) => enhResultHasFinish(
          season.drivers.find(entry => entry.name === driver.name)?.results[roundIndex]
        )).length;
        return starts ? [{label:track.name,track:track.name,value:leaderboardNumber(starts,'start')}] : [];
      }
      const place = track.overallLeaders.findIndex(entry => entry.name === driver.name) + 1;
      return place > 0 && place <= cap
        ? [{label:track.name,track:track.name,value:'P' + place + ' Track Overall · ' + track.overallLeaders[place-1].score.toFixed(1)}] : [];
    }).sort((a,b) => a.label.localeCompare(b.label));
  }
  function constructorsLeaderboardItems(team, metric, season, leader) {
    if (metric === 'seasonPoints' || metric === 'gap') {
      return (metric === 'gap' ? team.roundAverages : team.scoringRounds).map(round => {
        const {race,index,averagePoints,starters} = round;
        const lead = leader.roundAverages.find(item => item.index === index)?.averagePoints || 0;
        const value = metric === 'gap'
          ? constructorsPoints(lead - averagePoints) + ' point gap to ' + leader.name + ' this race'
          : constructorsPoints(averagePoints) + ' team points' +
            (starters.length ? ' (' + starters.map(driver => displayDriverName(driver.name) + ' ' + driver.points).join(', ') + ')' : '');
        return leaderboardRaceItem(season,race,index,value);
      });
    }
    return team.roundAverages.flatMap(({race,index,starters}) => {
      const contributions = starters.flatMap(({name}) => {
        const entry = season.drivers.find(driver => driver.name === name)?.results[index];
        const value = entry && leaderboardDriverRaceValue(metric,{...entry,race},'teams');
        return value == null ? [] : [name + ': ' + value];
      });
      return contributions.length ? [leaderboardRaceItem(season,race,index,contributions.join('; '))] : [];
    });
  }

  function renderStandings(standings) {
    if(getSeason().eventType==='time-trial'){
      const cols=[['Rank','championshipPosition'],['Driver','name'],['Starts','completed'],['Wins','wins'],['Podiums','podiums'],['Avg. finish','avgFinish']];
      if(!cols.some(([,key])=>key===state.sortKey)){state.sortKey='championshipPosition';state.sortDirection='asc';}
      elements.standingsHeaders.innerHTML='<tr>'+cols.map(([label,key])=>enhStandingsHeader(label,key)).join('')+'</tr>';
      const sorted=sortStandings(standings);
      elements.standings.innerHTML=sorted.map((d,index)=>'<tr><td>'+(state.sortKey==='championshipPosition'?d.championshipPosition:index+1)+'</td><td>'+driverLink(d.name)+'</td><td>'+d.completed.length+'</td><td>'+d.wins+'</td><td>'+d.podiums+'</td><td>'+average(d.avgFinish)+'</td></tr>').join('');
      renderSortControls();
      const season=getSeason();
      wireLeaderboardStats(elements.standings.closest('table'),'standings',season.id,sorted,'data-sort-key',(driver,key)=>leaderboardDriverItems(driver.results.map((entry,index)=>({...entry,season,race:season.races[index],roundIndex:index})),key,'standings'),(_,key)=>key==='championshipPosition'||key==='name');
      return;
    }
    const selectedSeason=getSeason();
    const showBonusPoints=selectedSeason.aggregate?scopedSeasons().some(season=>!season.noBonus):!selectedSeason.noBonus;
    const showInvertPoints=showBonusPoints&&(Number(selectedSeason.id)>=4||(selectedSeason.aggregate&&scopedSeasons().some(season=>Number(season.id)>=4)));
    if((state.sortKey==='totalBonusPoints'&&!showBonusPoints)||(state.sortKey==='invertPoints'&&!showInvertPoints)){state.sortKey='championshipPosition';state.sortDirection='asc';}
    elements.standingsHeaders.innerHTML = '<tr>' +
      enhStandingsHeader('Pos', 'championshipPosition') + enhStandingsHeader('Driver', 'name') + enhStandingsHeader('Points', 'points') + (showBonusPoints ? enhStandingsHeader('Total bonus points', 'totalBonusPoints') : '') +
      enhStandingsHeader('Avg. finish', 'avgFinish') + enhStandingsHeader('Avg. qualifying', 'avgQualifying') + enhStandingsHeader('Laps led', 'lapsLed') +
      enhStandingsHeader('Wins', 'wins') + enhStandingsHeader('Podiums', 'podiums') + enhStandingsHeader('Pole positions', 'poles') +
      enhStandingsHeader('Fastest laps', 'fastestLaps') + (showInvertPoints ? enhStandingsHeader('Invert points', 'invertPoints') : '') +
      enhStandingsHeader('Starts', 'completed') + enhStandingsHeader('Laps led %', 'lapsLedPercentage') +
      enhStandingsHeader('Positions gained', 'positionsGained') + enhStandingsHeader('Positions lost', 'positionsLost') + enhStandingsHeader('Net positions', 'netPositions') + '</tr>';
    const sorted = sortStandings(standings); const leaderPoints = standings[0]?.points || 1;
    elements.standings.innerHTML = sorted.map((driver,index) => { const displayedRank=state.sortKey==='championshipPosition'?driver.championshipPosition:index+1; return '<tr><td class="standing-rank ' + (displayedRank <= 3 ? 'top-three' : '') + '">' + String(displayedRank).padStart(2, '0') + '</td><td class="driver-name">' + driverLink(driver.name) + '</td><td><div class="points-value">' + number.format(driver.points) + ' <span class="points-track" aria-hidden="true"><span class="points-fill" style="width:' + (driver.points / leaderPoints * 100) + '%"></span></span></div></td>' + (showBonusPoints ? '<td>' + number.format(driver.totalBonusPoints) + '</td>' : '') + '<td>' + average(driver.avgFinish) + '</td><td>' + average(driver.avgQualifying) + '</td><td>' + (driver.lapsLed || '<span class="zero">—</span>') + '</td><td>' + (driver.wins || '<span class="zero">—</span>') + '</td><td>' + (driver.podiums || '<span class="zero">—</span>') + '</td><td>' + (driver.poles || '<span class="zero">—</span>') + '</td><td>' + (driver.fastestLaps || '<span class="zero">—</span>') + '</td>' + (showInvertPoints ? '<td>' + (driver.invertPoints || '—') + '</td>' : '') + '<td>' + driver.completed.length + '</td><td class="lap-led-percent">' + (driver.lapsLedPercentage === null ? '—' : driver.lapsLedPercentage.toFixed(1) + '%') + '</td><td class="movement-positive">' + driver.positionsGained + '</td><td class="movement-negative">' + driver.positionsLost + '</td><td class="' + (driver.netPositions > 0 ? 'movement-positive' : driver.netPositions < 0 ? 'movement-negative' : '') + '">' + enhChange(driver.netPositions) + '</td></tr>'; }).join('');
    const season = getSeason();
    wireLeaderboardStats(elements.standings.closest('table'), 'standings', season.id, sorted, 'data-sort-key', (driver,key) => {
      const entries = getArchiveRounds(season).map(({race,index}) => {
        const entry = {...driver.results[index], season, race, roundIndex:index};
        return {...entry,...getChampionshipBonus(entry,season),championshipPoints:raceChampionshipPoints(entry,season)};
      });
      const scoring = ['points','totalBonusPoints','invertPoints'].includes(key);
      const scoped = scoring ? entries.filter(entry => !driver.droppedRoundIds.has(entry.roundIndex)) : entries;
      return {
        items: leaderboardDriverItems(scoped,key,'standings'),
        note: scoring && getStandingsUsePointDrops(season) ? 'Dropped rounds are excluded.' : ''
      };
    });
    renderSortControls(); enhRenderProgression();
  }

  // Centralized roster data keeps the retrospective Season 4 comparison and
  // the official Season 5 championship on the same future-editable structure.
  const constructorsTeamsBySeason = {
    '4': {
      kind: 'hypothetical',
      teams: [
        { id: 'chr', name: 'CHR', drivers: ['Dante Quarato', 'Javin Tucker', 'Austin', 'Braxton Marshall'] },
        { id: 'jnga', name: 'JNGA Motorsports', drivers: ['David Pinkston', 'Colin Mckevitt', 'Jack Mckevitt', 'Bard Wurton'] },
        { id: 'clr-honda', name: 'OLR Honda', drivers: ['Ike Klockman', 'Zay Smitty', 'Rashad Metze'] },
        { id: 'bbamm', name: 'BBAMM', drivers: ['Gavyn Morrison', 'Cross Alberti', 'Landon Beech', 'Peter Braxton'] }
      ]
    },
    '5': {
      kind: 'official',
      teams: [
        { id: 'chr', name: 'CHR', drivers: ['Dante Quarato', 'Javin Tucker', 'Austin', 'Braxton Marshall'] },
        { id: 'jnga', name: 'JNGA Motorsports', drivers: ['David Pinkston', 'Colin Mckevitt', 'Jack Mckevitt', 'Bard Wurton'] },
        { id: 'clr-honda', name: 'OLR Honda', drivers: ['Ike Klockman', 'Zay Smitty', 'Rashad Metze'] },
        { id: 'bbamm', name: 'BBAMM', drivers: ['Gavyn Morrison', 'Cross Alberti', 'Landon Beech', 'Peter Braxton'] }
      ]
    }
  };
  function constructorsPoints(value) {
    if (!Number.isFinite(value)) return '—';
    return Math.abs(value - Math.round(value)) < 0.0000001 ? number.format(Math.round(value)) : value.toFixed(2);
  }
  function constructorsSeasonStandings(season) {
    const definition = constructorsTeamsBySeason[season.id];
    if (!definition) return { definition: null, teams: [] };
    // Individual standings remain season totals, while Constructors points are
    // intentionally scored race by race: average the active team drivers in
    // each completed round, then add those round averages across the season.
    const individual = calculateStandings(season, {
      applyChampionshipPointDrops: season.id === '4',
      applyChampionshipBonusPoints: true
    });
    const individualByName = new Map(individual.map((driver) => [driver.name, driver]));
    const rounds = getArchiveRounds(season);
    const teams = definition.teams.map((team) => {
      const members = team.drivers.map((name) => ({ name, driver: individualByName.get(name) || null }));
      const active = members.filter((member) => Boolean(member.driver));
      const seasonEntries = members.flatMap((member) => rounds.map(({ race, index }) => {
        const result = member.driver?.results[index];
        return result && result.position !== null && result.position !== undefined ? { ...result, race, roundIndex: index } : null;
      }).filter(Boolean));
      const stats = getStats(seasonEntries);
      const roundAverages = rounds.map(({ race, index }) => {
        const starters = members.map((member) => {
          const result = member.driver?.results[index];
          if (!result || result.position === null || result.position === undefined) return null;
          return { name: member.name, points: raceChampionshipPoints({ ...result, race, roundIndex: index }, season) };
        }).filter(Boolean);
        const totalPoints = starters.reduce((total, entry) => total + entry.points, 0);
        return {
          race,
          index,
          starters,
          totalPoints,
          averagePoints: starters.length ? totalPoints / starters.length : 0
        };
      });
      const scoringRounds = roundAverages.filter((round) => round.starters.length);
      const seasonPoints = scoringRounds.reduce((total, round) => total + round.averagePoints, 0);
      return {
        ...team,
        members,
        active,
        inactive: members.filter((member) => !member.driver),
        starts: stats.completed.length,
        avgFinish: stats.avgFinish,
        avgQualifying: stats.avgQualifying,
        lapsLed: stats.lapsLed,
        wins: stats.wins,
        podiums: stats.podiums,
        poles: stats.poles,
        fastestLaps: stats.fastestLaps,
        bestFinish: stats.completed.length ? Math.min(...stats.completed.map((entry) => entry.position)) : null,
        bestQualifying: stats.qualifying.length ? Math.min(...stats.qualifying.map((entry) => entry.qualifyingPosition)) : null,
        totalDriverPoints: active.reduce((total, member) => total + (member.driver?.points || 0), 0),
        averagePoints: scoringRounds.length ? seasonPoints / scoringRounds.length : null,
        roundAverages,
        scoringRounds,
        seasonPoints
      };
    }).sort((first, second) => second.seasonPoints - first.seasonPoints || first.name.localeCompare(second.name));
    const leaderPoints = teams[0]?.seasonPoints || 0;
    return {
      definition,
      teams: teams.map((team, index) => ({ ...team, position: index + 1, gap: Math.max(0, leaderPoints - team.seasonPoints) }))
    };
  }
  const constructorsSortDefaults = { position: 'asc', name: 'asc', seasonPoints: 'desc', avgFinish: 'asc', avgQualifying: 'asc', lapsLed: 'desc', wins: 'desc', podiums: 'desc', poles: 'desc', fastestLaps: 'desc', gap: 'asc' };
  const constructorProfileSortDefaults = { championshipPosition: 'asc', name: 'asc', points: 'desc', starts: 'desc', avgFinish: 'asc', avgQualifying: 'asc', lapsLed: 'desc', wins: 'desc', podiums: 'desc', poles: 'desc', fastestLaps: 'desc' };
  function constructorSortHeader(label, key, profile = false) {
    const sortKey = profile ? state.constructorProfileSortKey : state.constructorsSortKey;
    const sortDirection = profile ? state.constructorProfileSortDirection : state.constructorsSortDirection;
    const active = sortKey === key;
    const attribute = profile ? 'data-constructor-profile-sort-key' : 'data-constructor-sort-key';
    return '<th><button class="sort-button" type="button" ' + attribute + '="' + key + '" aria-pressed="' + active + '">' + label + ' <span class="sort-icon" aria-hidden="true">' + (active ? (sortDirection === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
  }
  function sortConstructorsTeams(teams) {
    const key = state.constructorsSortKey;
    const direction = state.constructorsSortDirection;
    return teams.slice().sort((first, second) => {
      const firstValue = key === 'name' ? first.name : first[key];
      const secondValue = key === 'name' ? second.name : second[key];
      if (firstValue === null || firstValue === undefined) return secondValue === null || secondValue === undefined ? first.name.localeCompare(second.name) : 1;
      if (secondValue === null || secondValue === undefined) return -1;
      return (typeof firstValue === 'string' ? firstValue.localeCompare(secondValue) : firstValue - secondValue) * (direction === 'asc' ? 1 : -1) || first.position - second.position || first.name.localeCompare(second.name);
    });
  }
  function sortConstructorProfileMembers(members) {
    const key = state.constructorProfileSortKey;
    const direction = state.constructorProfileSortDirection;
    return members.slice().sort((first, second) => {
      const value = (member) => key === 'name' ? member.name : key === 'starts' ? member.driver.completed.length : member.driver[key];
      const firstValue = value(first); const secondValue = value(second);
      if (firstValue === null || firstValue === undefined) return secondValue === null || secondValue === undefined ? first.name.localeCompare(second.name) : 1;
      if (secondValue === null || secondValue === undefined) return -1;
      return (typeof firstValue === 'string' ? firstValue.localeCompare(secondValue) : firstValue - secondValue) * (direction === 'asc' ? 1 : -1) || first.driver.championshipPosition - second.driver.championshipPosition || first.name.localeCompare(second.name);
    });
  }
  function constructorDriverCell(member) {
    return member.driver ? driverLink(member.driver.name, 'record-driver-link') : driverLabel(member.name);
  }
  function renderConstructorProfile(team, definition) {
    if (!team) return '';
    const active = sortConstructorProfileMembers(team.active);
    const activeRows = active.map((member) => '<tr><td class="standing-rank ' + (member.driver.championshipPosition <= 3 ? 'top-three' : '') + '">' + String(member.driver.championshipPosition).padStart(2, '0') + '</td><td>' + constructorDriverCell(member) + '</td><td class="record-total">' + number.format(member.driver.points) + '</td><td>' + member.driver.completed.length + '</td><td>' + average(member.driver.avgFinish) + '</td><td>' + average(member.driver.avgQualifying) + '</td><td>' + (member.driver.lapsLed || '—') + '</td><td>' + (member.driver.wins || '—') + '</td><td>' + (member.driver.podiums || '—') + '</td><td>' + (member.driver.poles || '—') + '</td><td>' + (member.driver.fastestLaps || '—') + '</td></tr>').join('');
    const inactive = team.inactive.length ? '<div class="constructors-inactive"><strong>Did Not Compete</strong><p>' + team.inactive.map((member) => driverLabel(member.name) + ' — Did not compete in Season 4').join('<br>') + '</p></div>' : '';
    const officialNoStartRows = definition.kind === 'official' && team.inactive.length
      ? team.inactive.map((member) => '<tr class="constructors-no-start"><td>—</td><td>' + constructorDriverCell(member) + '</td><td>0</td><td>0</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>').join('')
      : '';
    return '<section id="constructors-profile" class="constructors-profile"><div class="panel-title"><div><p class="eyebrow">Team profile</p><h3>' + escapeHtml(team.name) + '</h3></div><button class="profile-jump-link" type="button" data-constructors-back>Back to Constructors Standings</button></div><div class="constructors-summary"><div><span>Constructors position</span><strong>P' + team.position + '</strong></div><div><span>Constructors points</span><strong>' + constructorsPoints(team.seasonPoints) + '</strong></div><div><span>Rounds averaged</span><strong>' + team.scoringRounds.length + ' round' + (team.scoringRounds.length === 1 ? '' : 's') + '</strong></div></div><p class="constructors-method-note">Season points are the sum of each round’s average among team drivers who started that race. Driver points use the selected season’s individual championship standings.</p><div class="mini-table-shell"><table class="profile-table constructors-driver-table"><thead><tr>' + constructorSortHeader('Individual position', 'championshipPosition', true) + constructorSortHeader('Driver', 'name', true) + constructorSortHeader('Individual points', 'points', true) + constructorSortHeader('Starts', 'starts', true) + constructorSortHeader('Avg. finish', 'avgFinish', true) + constructorSortHeader('Avg. qualifying', 'avgQualifying', true) + constructorSortHeader('Laps led', 'lapsLed', true) + constructorSortHeader('Wins', 'wins', true) + constructorSortHeader('Podiums', 'podiums', true) + constructorSortHeader('Pole positions', 'poles', true) + constructorSortHeader('Fastest laps', 'fastestLaps', true) + '</tr></thead><tbody>' + (activeRows + officialNoStartRows || '<tr><td colspan="11">No team members have a recorded start yet.</td></tr>') + '</tbody></table></div>' + inactive + '</section>';
  }
  function renderConstructorsStandings() {
    const container = elements.constructorsContent;
    if (!container) return;
    const season = getSeason();
    const data = constructorsSeasonStandings(season);
    if (!data.definition) { container.hidden = true; container.innerHTML = ''; return; }
    container.hidden = false;
    if (!data.teams.some((team) => team.id === state.selectedConstructorTeam)) state.selectedConstructorTeam = '';
    const selected = data.teams.find((team) => team.id === state.selectedConstructorTeam);
    const subtitle = data.definition.kind === 'hypothetical'
      ? 'Hypothetical standings using the current team structure. Each team’s season points are the sum of its active-driver average from every completed round.'
      : 'Official standings calculated by adding each round’s active-driver team average, including the existing race bonus points.';
    const orderedTeams = sortConstructorsTeams(data.teams);
    const rows = orderedTeams.map((team) => '<tr><td class="standing-rank ' + (team.position <= 3 ? 'top-three' : '') + '">' + String(team.position).padStart(2, '0') + '</td><td>' + teamLink(team, 'constructors-team-link') + '</td><td class="record-total">' + constructorsPoints(team.seasonPoints) + '</td><td>' + (team.position === 1 || team.gap < 0.0000001 ? '—' : '-' + constructorsPoints(team.gap)) + '</td><td>' + average(team.avgFinish) + '</td><td>' + average(team.avgQualifying) + '</td><td>' + (team.lapsLed || '—') + '</td><td>' + (team.wins || '—') + '</td><td>' + (team.podiums || '—') + '</td><td>' + (team.poles || '—') + '</td><td>' + (team.fastestLaps || '—') + '</td></tr>').join('');
    container.innerHTML = '<div class="constructors-heading"><div><p class="eyebrow">' + (data.definition.kind === 'hypothetical' ? 'Retrospective constructors championship' : 'Official constructors championship') + '</p><h3>Constructors Standings</h3></div><p>' + subtitle + ' Team statistics combine all classified starts by active roster drivers.</p></div><div class="table-shell constructors-table-shell"><table class="profile-table constructors-table"><thead><tr>' + constructorSortHeader('Position', 'position') + constructorSortHeader('Team', 'name') + constructorSortHeader('Constructors points', 'seasonPoints') + constructorSortHeader('Gap', 'gap') + constructorSortHeader('Avg. finish', 'avgFinish') + constructorSortHeader('Avg. qualifying', 'avgQualifying') + constructorSortHeader('Laps led', 'lapsLed') + constructorSortHeader('Wins', 'wins') + constructorSortHeader('Podiums', 'podiums') + constructorSortHeader('Pole positions', 'poles') + constructorSortHeader('Fastest laps', 'fastestLaps') + '</tr></thead><tbody>' + rows + '</tbody></table></div>' + renderConstructorProfile(selected, data.definition);
    wireLeaderboardStats(container.querySelector('.constructors-table'), 'teams', season.id, orderedTeams, 'data-constructor-sort-key',
      (team,key) => constructorsLeaderboardItems(team,key,season,data.teams[0]));
  }
  const teamRoundSortDefaults = { name: 'asc', constructorsPoints: 'desc', driverPoints: 'desc', starters: 'desc' };
  function teamRoundSortHeader(label, key) {
    const active = state.teamResultsSortKey === key;
    return '<th><button class="sort-button" type="button" data-team-results-sort-key="' + key + '" aria-pressed="' + active + '">' + label + ' <span class="sort-icon" aria-hidden="true">' + (active ? (state.teamResultsSortDirection === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
  }
  function renderTeamRoundResults(season, round) {
    const data = constructorsSeasonStandings(season);
    if (!data.definition) return '';
    const rows = data.teams.map((team) => {
      const roundScore = team.roundAverages.find((entry) => entry.index === round.index) || { starters: [], totalPoints: 0, averagePoints: 0 };
      return {
        team,
        name: team.name,
        constructorsPoints: roundScore.averagePoints,
        driverPoints: roundScore.totalPoints,
        starters: roundScore.starters.length,
        driverResults: roundScore.starters
      };
    }).sort((first, second) => {
      const key = state.teamResultsSortKey;
      const firstValue = first[key]; const secondValue = second[key];
      return (typeof firstValue === 'string' ? firstValue.localeCompare(secondValue) : firstValue - secondValue) * (state.teamResultsSortDirection === 'asc' ? 1 : -1) || first.name.localeCompare(second.name);
    });
    const resultRows = rows.map((entry) => '<tr><td>' + teamLink(entry.team, 'constructors-team-link') + '<small class="team-result-drivers">' + (entry.driverResults.length ? entry.driverResults.map((driver) => driverLink(driver.name, 'record-driver-link') + ' ' + number.format(driver.points)).join(' · ') : 'No team starters') + '</small></td><td class="record-total">' + constructorsPoints(entry.constructorsPoints) + '</td><td>' + (entry.starters ? number.format(entry.driverPoints) : '—') + '</td><td>' + entry.starters + '</td></tr>').join('');
    return '<section class="team-results-section"><div class="panel-title"><div><p class="eyebrow">Constructors scoring</p><h3>Team Results</h3></div><p>Constructors points earned this race equal the average of each team driver who started. Driver points include the existing pole, fastest-lap, and invert bonuses.</p></div><div class="mini-table-shell team-results-table-shell"><table class="profile-table team-results-table"><thead><tr>' + teamRoundSortHeader('Team', 'name') + teamRoundSortHeader('Constructors points', 'constructorsPoints') + teamRoundSortHeader('Combined driver points', 'driverPoints') + teamRoundSortHeader('Starters', 'starters') + '</tr></thead><tbody>' + resultRows + '</tbody></table></div></section>';
  }
  const enhRoundSortDefaults = { position: 'asc', name: 'asc', flags: 'desc', qualifyingPosition: 'asc', positionChange: 'desc', points: 'desc', lapsLed: 'desc', powerRanking: 'desc' };
  function enhRoundSortHeader(label, key) {
    const active = state.roundSortKey === key;
    return '<th><button class="sort-button" type="button" data-round-sort-key="' + key + '" aria-pressed="' + active + '">' + label + ' <span class="sort-icon" aria-hidden="true">' + (active ? (state.roundSortDirection === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
  }
  function enhSortRoundRows(rows, powerRankings) {
    return rows.slice().sort((a, b) => {
      const value = (row) => state.roundSortKey === 'flags' ? Number(row.result.pole) + Number(row.result.fastestLap) : state.roundSortKey === 'positionChange' ? enhPositionChange(row.result) : state.roundSortKey === 'name' ? row.name : state.roundSortKey === 'powerRanking' ? powerRankings?.get(row.name)?.overall : row.result[state.roundSortKey];
      const aValue = value(a); const bValue = value(b);
      if (aValue === null || aValue === undefined) return bValue === null || bValue === undefined ? a.name.localeCompare(b.name) : 1;
      if (bValue === null || bValue === undefined) return -1;
      return (typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue) * (state.roundSortDirection === 'asc' ? 1 : -1) || (a.result.position || 999) - (b.result.position || 999);
    });
  }
  function renderRoundResults() {
    const sourceSeason = getSeason();
    const scheduledRound = sourceSeason.scheduleOnly ? getScheduleRounds(sourceSeason)[state.roundIndex] : null;
    if (sourceSeason.scheduleOnly && (!scheduledRound || !sourceSeason.drivers.some((driver) => enhResultHasFinish(driver.results[scheduledRound.index]) || enhResultHasQualifying(driver.results[scheduledRound.index])))) {
      if (!scheduledRound) { elements.roundResults.innerHTML = '<p class="no-results">No round is selected.</p>'; return; }
      elements.roundResults.innerHTML = '<div class="round-results-header"><div><p class="round-label">' + escapeHtml(sourceSeason.name) + ' — Round ' + (state.roundIndex + 1) + ' · ' + escapeHtml(scheduledRound.race.label || 'Race details unavailable') + '</p><h3>' + escapeHtml(scheduledRound.race.name || 'TBC') + '</h3></div><p>Schedule only</p></div><p class="no-results">Results will appear after this round has been recorded.</p>';
      return;
    }
    const archiveRounds = getArchiveRounds(sourceSeason); const round = scheduledRound || archiveRounds[state.roundIndex];
    if (!round) { elements.roundResults.innerHTML = '<p class="no-results">No round is selected.</p>'; return; }
    const rows = sourceSeason.drivers.map((driver) => ({ name: driver.name, result: driver.results[round.index] || {} }))
      .filter((entry) => enhResultHasFinish(entry.result) || enhResultHasQualifying(entry.result));
    if (!state.roundSortKey) { state.roundSortKey = 'position'; state.roundSortDirection = 'asc'; }
    const winner = rows.find((entry) => entry.result.position === 1);
    const pole = rows.find((entry) => entry.result.pole);
    const fastest = rows.find((entry) => entry.result.fastestLap);
    const led = rows.slice().sort((a, b) => (b.result.lapsLed || 0) - (a.result.lapsLed || 0))[0];
    const mover = rows.filter((entry) => enhPositionChange(entry.result) !== null).slice().sort((a, b) => Math.abs(enhPositionChange(b.result)) - Math.abs(enhPositionChange(a.result)) || enhPositionChange(b.result) - enhPositionChange(a.result))[0];
    const summaryItem = (label, entry, value) => '<div><span>' + label + '</span><strong>' + (entry ? driverLink(entry.name, 'record-driver-link') : (value || '—')) + (entry && value ? '<small>' + value + '</small>' : '') + '</strong></div>';
    const flags = (result) => (result.pole ? '<span class="result-badge pole-badge">POLE</span>' : '') + (result.fastestLap ? '<span class="result-badge fl-badge">FL</span>' : '') || '—';
    const tableRows = enhSortRoundRows(rows).map((entry) => '<tr><td>' + position(entry.result.position) + '</td><td class="driver-name">' + driverLink(entry.name, 'result-driver-link') + '</td><td>' + flags(entry.result) + '</td><td>' + position(entry.result.qualifyingPosition) + '</td><td class="' + (enhPositionChange(entry.result) > 0 ? 'movement-positive' : enhPositionChange(entry.result) < 0 ? 'movement-negative' : '') + '">' + enhChange(enhPositionChange(entry.result)) + '</td><td>' + (entry.result.points || '—') + '</td><td>' + (entry.result.lapsLed || '—') + '</td></tr>').join('');
    elements.roundResults.innerHTML = '<div class="round-results-header"><div><p class="round-label">' + escapeHtml(sourceSeason.name) + ' — Round ' + (state.roundIndex + 1) + ' · ' + escapeHtml(round.race.label || 'Race details unavailable') + '</p><h3>' + escapeHtml(round.race.name || 'TBC') + '</h3></div><p>' + rows.length + ' driver record' + (rows.length === 1 ? '' : 's') + '</p></div><section class="race-summary"><p class="eyebrow">Race summary</p><div class="race-summary-grid">' + summaryItem('Winner', winner) + summaryItem('Pole', pole) + summaryItem('Fastest lap', fastest) + summaryItem('Most laps led', led, led?.result.lapsLed ? led.result.lapsLed + ' laps' : '') + summaryItem('Biggest mover', mover, mover ? enhChange(enhPositionChange(mover.result)) : '') + '</div></section><div class="table-shell round-results-table-shell"><table class="results-table"><thead><tr>' + enhRoundSortHeader('Finish', 'position') + enhRoundSortHeader('Driver', 'name') + enhRoundSortHeader('Indicators', 'flags') + enhRoundSortHeader('Qualifying', 'qualifyingPosition') + enhRoundSortHeader('Change', 'positionChange') + enhRoundSortHeader('Points', 'points') + enhRoundSortHeader('Laps led', 'lapsLed') + '</tr></thead><tbody>' + (tableRows || '<tr><td colspan="7">No classified result recorded.</td></tr>') + '</tbody></table></div><p class="round-result-note">Change is qualifying position minus finishing position. Positive values gained places; negative values lost places.</p>';
  }
  Object.assign(profileLogSortDefaults, { positionChange: 'desc' });
  Object.assign(profileSectionSortDefaults, { tracks: { track: 'asc', starts: 'desc', wins: 'desc', podiums: 'desc', poles: 'desc', avgFinish: 'asc', bestFinish: 'asc', lapsLed: 'desc' } });
  Object.assign(profileSectionStateKeys, { tracks: ['profileTrackSortKey', 'profileTrackSortDirection'] });
  function getProfileLogSortValue(entry, key) {
    if (key === 'event') return entry.race.name || '';
    if (key === 'notes') return Number(entry.pole) + Number(entry.fastestLap);
    if (key === 'positionChange') return enhPositionChange(entry);
    return entry[key];
  }
  function sortProfileLogEntries(entries) {
    return entries.slice().sort((a, b) => {
      const aValue = getProfileLogSortValue(a, state.profileLogSortKey); const bValue = getProfileLogSortValue(b, state.profileLogSortKey);
      if (aValue === null || aValue === undefined) return bValue === null || bValue === undefined ? b.seasonIndex - a.seasonIndex || a.roundIndex - b.roundIndex : 1;
      if (bValue === null || bValue === undefined) return -1;
      return (typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue) * (state.profileLogSortDirection === 'asc' ? 1 : -1) || b.seasonIndex - a.seasonIndex || a.roundIndex - b.roundIndex;
    });
  }
  function enhProfileTabs() {
    return '<div class="profile-data-tabs" role="tablist" aria-label="Driver profile views">' +
      [['overview', 'Overview'], ['tracks', 'Tracks'], ['team', 'Team'], ['charts', 'Charts']].map((item) => '<button type="button" role="tab" data-profile-tab="' + item[0] + '" aria-selected="' + (state.profileTab === item[0]) + '">' + item[1] + '</button>').join('') + '</div>';
  }
  function enhCareerBestsBox(bests) {
    const bestMove = bests.bestMove ? enhChange(enhPositionChange(bests.bestMove)) + ' · ' + enhRoundLabel(bests.bestMove) : '—';
    const mostLed = bests.mostLed && bests.mostLed.lapsLed ? bests.mostLed.lapsLed + ' · ' + enhRoundLabel(bests.mostLed) : '—';
    const item = (label, value) => '<div><span>' + label + '</span><strong>' + value + '</strong></div>';
    return '<section class="career-bests"><p class="eyebrow">Career bests</p><div>' +
      item('Best finish', position(bests.bestFinish)) + item('Best qualifying', position(bests.bestQualifying)) +
      item('Most positions gained', bestMove) + item('Most laps led', mostLed) +
      item('Longest win streak', enhStreakLabel(bests.winStreak)) + item('Longest podium streak', enhStreakLabel(bests.podiumStreak)) +
      '</div></section>';
  }
  function enhProfileChartSvg(driver, entries) {
    const paired = entries.filter((entry) => enhResultHasFinish(entry) && enhResultHasQualifying(entry));
    const complete = entries.filter((entry) => enhResultHasFinish(entry)).slice().sort((a, b) => a.seasonIndex - b.seasonIndex || a.roundIndex - b.roundIndex);
    const scatterWidth = 470; const scatterHeight = 310; const margin = 42; const maxPosition = Math.max(15, ...paired.flatMap((entry) => [entry.position, entry.qualifyingPosition]), ...complete.map((entry) => entry.position));
    const point = (value, invert, length) => margin + (value - 1) / Math.max(maxPosition - 1, 1) * (length - margin * 2);
    const grid = Array.from({ length: maxPosition }, (_, index) => '<line class="chart-grid" x1="' + point(index + 1, false, scatterWidth) + '" x2="' + point(index + 1, false, scatterWidth) + '" y1="' + margin + '" y2="' + (scatterHeight - margin) + '"></line><line class="chart-grid" x1="' + margin + '" x2="' + (scatterWidth - margin) + '" y1="' + point(index + 1, false, scatterHeight) + '" y2="' + point(index + 1, false, scatterHeight) + '"></line>').join('');
    const dots = paired.map((entry) => '<circle cx="' + point(entry.qualifyingPosition, false, scatterWidth) + '" cy="' + point(entry.position, false, scatterHeight) + '" r="5" fill="' + enhColor(driver.name) + '"><title>' + escapeHtml(enhRoundLabel(entry) + ': Q' + entry.qualifyingPosition + ' to P' + entry.position) + '</title></circle>').join('');
    const lineWidth = 850; const lineHeight = 300; const lineX = (index) => 42 + (complete.length < 2 ? (lineWidth - 84) / 2 : index / (complete.length - 1) * (lineWidth - 84));
    const lineY = (value) => 30 + (value - 1) / Math.max(maxPosition - 1, 1) * (lineHeight - 72);
    const linePoints = complete.map((entry, index) => ({ x: lineX(index), y: lineY(entry.position) }));
    return '<div class="profile-charts"><article><h4>Starting vs. finishing position</h4><p>Each point compares qualifying (horizontal) with finishing position (vertical). P1 is at the top and left.</p><div class="chart-scroll"><svg viewBox="0 0 ' + scatterWidth + ' ' + scatterHeight + '" role="img" aria-label="Qualifying position compared with finishing position">' + grid + '<line class="chart-axis-line" x1="' + margin + '" x2="' + (scatterWidth - margin) + '" y1="' + (scatterHeight - margin) + '" y2="' + (scatterHeight - margin) + '"></line><line class="chart-axis-line" x1="' + margin + '" x2="' + margin + '" y1="' + margin + '" y2="' + (scatterHeight - margin) + '"></line><text class="chart-axis" x="' + (scatterWidth / 2) + '" y="' + (scatterHeight - 8) + '" text-anchor="middle">Qualifying position</text><text class="chart-axis" transform="translate(13 ' + (scatterHeight / 2) + ') rotate(-90)" text-anchor="middle">Finishing position</text>' + dots + '</svg></div></article><article><h4>Finishing-position trend</h4><p>Every classified career finish in chronological order. P1 is at the top.</p><div class="chart-scroll"><svg viewBox="0 0 ' + lineWidth + ' ' + lineHeight + '" role="img" aria-label="Career finishing position trend">' + Array.from({ length: maxPosition }, (_, index) => '<line class="chart-grid" x1="42" x2="' + (lineWidth - 42) + '" y1="' + lineY(index + 1) + '" y2="' + lineY(index + 1) + '"></line>').join('') + '<path class="progression-line" stroke="' + enhColor(driver.name) + '" d="' + enhSvgLine(linePoints) + '"></path>' + linePoints.map((point, index) => '<circle cx="' + point.x + '" cy="' + point.y + '" r="4" fill="' + enhColor(driver.name) + '"><title>' + escapeHtml(enhRoundLabel(complete[index]) + ': P' + complete[index].position) + '</title></circle>').join('') + '</svg></div></article></div>';
  }
  function enhProfileTracks(driver) {
    const rows = sortProfileSection([...new Set(enhAllRounds().map((round) => trackHistoryName(round.race)))].map((track) => {
      const stats = getStats(driver.entries.filter((entry) => trackHistoryName(entry.race) === track));
      return { track, starts: stats.completed.length, wins: stats.wins, podiums: stats.podiums, poles: stats.poles, avgFinish: stats.avgFinish, bestFinish: stats.completed.length ? Math.min(...stats.completed.map((entry) => entry.position)) : null, lapsLed: stats.lapsLed };
    }).filter((row) => row.starts), 'tracks');
    return '<section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Circuit form</p><h3>Track performance</h3></div><p>Every GTO circuit where this driver recorded a classified start.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + profileSectionHeader('Track', 'tracks', 'track') + profileSectionHeader('Starts', 'tracks', 'starts') + profileSectionHeader('Wins', 'tracks', 'wins') + profileSectionHeader('Podiums', 'tracks', 'podiums') + profileSectionHeader('Poles', 'tracks', 'poles') + profileSectionHeader('Avg. finish', 'tracks', 'avgFinish') + profileSectionHeader('Best finish', 'tracks', 'bestFinish') + profileSectionHeader('Laps led', 'tracks', 'lapsLed') + '</tr></thead><tbody>' + (rows.map((row) => '<tr><td><button type="button" class="profile-jump-link" data-profile-track="' + escapeHtml(row.track) + '">' + escapeHtml(row.track) + '</button></td><td>' + row.starts + '</td><td>' + (row.wins || '—') + '</td><td>' + (row.podiums || '—') + '</td><td>' + (row.poles || '—') + '</td><td>' + average(row.avgFinish) + '</td><td>' + position(row.bestFinish) + '</td><td>' + (row.lapsLed || '—') + '</td></tr>').join('') || '<tr><td colspan="8">No track results recorded.</td></tr>') + '</tbody></table></div></section>';
  }
  function legacyRenderDriverProfileEnhanced() {
    const driver = getCareerDriver(state.selectedDriver); if (!driver) { elements.driverProfile.innerHTML = '<p class="no-profile">No driver history is available.</p>'; return; }
    if (!state.profileTab) state.profileTab = 'overview';
    if (!state.profileRaceSeason || (state.profileRaceSeason !== 'all' && !driver.seasons.some(({ season }) => seasonMatchesScope(season,state.profileRaceSeason)))) {
      state.profileRaceSeason = driver.seasons.slice().sort((a, b) => b.seasonIndex - a.seasonIndex)[0]?.season.id || 'all';
    }
    const bests = enhCareerBests(driver.name);
    const hero = '<article class="profile-hero"><div><p class="eyebrow">'+escapeHtml(state.archiveScope==='all'?'Career at a glance':scopeLabel(state.archiveScope))+'</p><h3>' + escapeHtml(displayDriverName(driver.name)) + '</h3><p>' + driver.seasons.length + ' season' + (driver.seasons.length === 1 ? '' : 's') + ' · ' + driver.completed.length + ' race start' + (driver.completed.length === 1 ? '' : 's') + ' · ' + number.format(driver.points) + ' career points</p></div><div class="profile-metrics"><div><strong>' + driver.wins + '</strong><span>Wins</span></div><div><strong>' + driver.podiums + '</strong><span>Podiums</span></div><div><strong>' + driver.poles + '</strong><span>Poles</span></div><div><strong>' + driver.fastestLaps + '</strong><span>Fastest laps</span></div><div><strong>' + driver.lapsLed + '</strong><span>Laps led</span></div></div></article>' + driverCurrentTeamCard(driver.name) + enhCareerBestsBox(bests) + enhProfileTabs();
    if (state.profileTab === 'tracks') { elements.driverProfile.innerHTML = hero + enhProfileTracks(driver); return; }
    if (state.profileTab === 'team') { elements.driverProfile.innerHTML = hero + renderDriverTeamStatistics(driver.name); return; }
    if (state.profileTab === 'charts') { elements.driverProfile.innerHTML = hero + enhProfileChartSvg(driver, enhEntriesWithResult(driver.entries)); return; }
    const summaryRows = sortProfileSection(driver.seasons.map(({ season, seasonIndex, entries }) => { const stats = getStats(entries); const standing = getChampionshipFinishingStandings(season).find((entry) => entry.name === driver.name); return { season, seasonIndex, championshipPosition: season.eventType==='time-trial'?null:standing?.championshipPosition ?? null, starts: stats.completed.length, points: stats.points, wins: stats.wins, podiums: stats.podiums, poles: stats.poles, avgFinish: stats.avgFinish }; }), 'summary');
    const carRows = sortProfileSection(getCareerCarClasses().map((carClass) => { const stats = getStats(driver.entries.filter((entry) => getCarClass(entry.race) === carClass)); return { carClass, starts: stats.completed.length, avgFinish: stats.avgFinish, avgQualifying: stats.avgQualifying, wins: stats.wins, podiums: stats.podiums, points: stats.points }; }).filter((row) => row.starts), 'car');
    const races = driver.entries.filter((entry) => enhResultHasFinish(entry) || enhResultHasQualifying(entry)).filter((entry) => seasonMatchesScope(entry.season,state.profileRaceSeason));
    const raceRows = sortProfileLogEntries(races).map((entry) => '<tr><td>' + escapeHtml(entry.season.name) + '</td><td>R' + (entry.roundIndex + 1) + '</td><td><button type="button" class="profile-jump-link" data-profile-race-season-index="' + entry.seasonIndex + '" data-profile-race-round-index="' + entry.roundIndex + '">' + escapeHtml(entry.race.name || 'TBC') + '</button><small>' + escapeHtml(entry.race.label || 'Round details unavailable') + '</small></td><td>' + position(entry.position) + '</td><td>' + position(entry.qualifyingPosition) + '</td><td class="' + (enhPositionChange(entry) > 0 ? 'movement-positive' : enhPositionChange(entry) < 0 ? 'movement-negative' : '') + '">' + enhChange(enhPositionChange(entry)) + '</td><td>' + (entry.points || '—') + '</td><td>' + (entry.lapsLed || '—') + '</td><td class="race-log-notes">' + (entry.pole ? '<span>Pole</span>' : '') + (entry.fastestLap ? '<span>Fastest lap</span>' : '') + (!entry.pole && !entry.fastestLap ? '—' : '') + '</td></tr>').join('');
    const h2hRows = sortProfileSection(getHeadToHead(driver.name), 'h2h').map((entry) => '<tr><td>' + driverLink(entry.opponent.name, 'record-driver-link') + '</td><td>' + (entry.raceMeetings ? recordString(entry.raceWins, entry.raceLosses, entry.raceTies) : '—') + '</td><td>' + (entry.raceMeetings || '—') + '</td><td>' + (entry.qualMeetings ? recordString(entry.qualWins, entry.qualLosses, entry.qualTies) : '—') + '</td><td>' + (entry.qualMeetings || '—') + '</td></tr>').join('');
    const seasonOptions = scopeOptions(state.profileRaceSeason);
    elements.driverProfile.innerHTML = hero + '<div class="profile-layout"><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Season by season</p><h3>Championship summary</h3></div><p>Click a heading to sort.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + profileSectionHeader('Season', 'summary', 'seasonIndex') + profileSectionHeader('Finish', 'summary', 'championshipPosition') + profileSectionHeader('Starts', 'summary', 'starts') + profileSectionHeader('Points', 'summary', 'points') + profileSectionHeader('Wins', 'summary', 'wins') + profileSectionHeader('Podiums', 'summary', 'podiums') + profileSectionHeader('Poles', 'summary', 'poles') + profileSectionHeader('Avg. finish', 'summary', 'avgFinish') + '</tr></thead><tbody>' + summaryRows.map((row) => '<tr><td>' + escapeHtml(row.season.name) + '</td><td>' + position(row.championshipPosition) + '</td><td>' + row.starts + '</td><td>' + number.format(row.points) + '</td><td>' + (row.wins || '—') + '</td><td>' + (row.podiums || '—') + '</td><td>' + (row.poles || '—') + '</td><td>' + average(row.avgFinish) + '</td></tr>').join('') + '</tbody></table></div></section><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Against the field</p><h3>Head-to-head</h3></div><p>W-L-T uses shared results only.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + profileSectionHeader('Opponent', 'h2h', 'opponent') + profileSectionHeader('Race W-L-T', 'h2h', 'raceWins') + profileSectionHeader('Races', 'h2h', 'raceMeetings') + profileSectionHeader('Qual. W-L-T', 'h2h', 'qualWins') + profileSectionHeader('Qual.', 'h2h', 'qualMeetings') + '</tr></thead><tbody>' + (h2hRows || '<tr><td colspan="5">No shared results recorded.</td></tr>') + '</tbody></table></div></section></div><section class="profile-panel car-average-panel"><div class="panel-title"><div><p class="eyebrow">By car type</p><h3>Average finish by class</h3></div><p>Career results across every archived season.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + profileSectionHeader('Car class', 'car', 'carClass') + profileSectionHeader('Starts', 'car', 'starts') + profileSectionHeader('Avg. finish', 'car', 'avgFinish') + profileSectionHeader('Avg. qualifying', 'car', 'avgQualifying') + profileSectionHeader('Wins', 'car', 'wins') + profileSectionHeader('Podiums', 'car', 'podiums') + profileSectionHeader('Points', 'car', 'points') + '</tr></thead><tbody>' + carRows.map((row) => '<tr><td><strong>' + escapeHtml(row.carClass) + '</strong></td><td>' + row.starts + '</td><td>' + average(row.avgFinish) + '</td><td>' + average(row.avgQualifying) + '</td><td>' + (row.wins || '—') + '</td><td>' + (row.podiums || '—') + '</td><td>' + number.format(row.points) + '</td></tr>').join('') + '</tbody></table></div></section><section class="profile-panel race-log-panel"><div class="panel-title"><div><p class="eyebrow">Every race results</p><h3>Complete race log</h3></div><label class="profile-season-filter">Season <select data-profile-race-season>' + seasonOptions + '</select></label></div><p class="profile-filter-note">Choose a season to view only those races. New seasons appear automatically.</p><div class="mini-table-shell"><table class="profile-table race-log"><thead><tr>' + profileLogHeader('Season', 'seasonIndex') + profileLogHeader('Round', 'roundIndex') + profileLogHeader('Event', 'event') + profileLogHeader('Finish', 'position') + profileLogHeader('Qual.', 'qualifyingPosition') + profileLogHeader('Change', 'positionChange') + profileLogHeader('Points', 'points') + profileLogHeader('Led', 'lapsLed') + profileLogHeader('Notes', 'notes') + '</tr></thead><tbody>' + (raceRows || '<tr><td colspan="9">No round-by-round results recorded for this filter.</td></tr>') + '</tbody></table></div></section>';
  }
  function enhExtraSortRows(scope, rows, columns) {
    const defaultColumn = columns.find((column) => column.defaultSort) || columns[0];
    const sort = state.extraSorts[scope] || { key: defaultColumn.key, direction: defaultColumn.direction || 'desc' };
    return rows.slice().sort((a, b) => {
      const value = columns.find((column) => column.key === sort.key)?.sortValue;
      const aValue = value ? value(a) : a[sort.key]; const bValue = value ? value(b) : b[sort.key];
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;
      return (typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue) * (sort.direction === 'asc' ? 1 : -1);
    });
  }
  function enhExtraTable(scope, title, note, columns, rows, limit) {
    const sorted = enhExtraSortRows(scope, rows, columns); const displayed = limit ? sorted.slice(0, limit) : sorted;
    const sort = state.extraSorts[scope] || { key: columns[0].key, direction: columns[0].direction || 'desc' };
    const header = (column) => '<th><button class="sort-button" type="button" data-extra-sort-scope="' + scope + '" data-extra-sort-key="' + column.key + '" aria-pressed="' + (sort.key === column.key) + '">' + column.label + ' <span class="sort-icon" aria-hidden="true">' + (sort.key === column.key ? (sort.direction === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
    const cell = (row, column) => column.render ? column.render(row) : escapeHtml(row[column.key] === null || row[column.key] === undefined ? '—' : row[column.key]);
    return '<section class="record-panel"><div class="panel-title"><div><p class="eyebrow">Series record</p><h3>' + title + '</h3></div><p>' + note + '</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + columns.map(header).join('') + '</tr></thead><tbody>' + (displayed.map((row) => '<tr>' + columns.map((column) => '<td>' + cell(row, column) + '</td>').join('') + '</tr>').join('') || '<tr><td colspan="' + columns.length + '">No qualifying records are available.</td></tr>') + '</tbody></table></div></section>';
  }
  function enhStreakRows(predicate) {
    return enhCareerNames().map((name) => ({ driver: name, ...enhLongestDriverStreak(name, predicate) })).filter((row) => row.length);
  }
  function enhRecordDriver(row) { return driverLink(row.driver, 'record-driver-link'); }
  function enhRecordPeriod(row) { return row.start ? enhRoundLabel(row.start) + ' to ' + enhRoundLabel(row.end) : '—'; }
  function enhStreakTable(scope, title, predicate) {
    return enhExtraTable(scope, title, 'Top 10 career streaks. A missing or non-qualifying result breaks a streak.', [
      { key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'length', label: 'Streak', defaultSort: true, render: (row) => row.length + ' races' },
      { key: 'start', label: 'Start', render: (row) => row.start ? enhRoundLabel(row.start) : '—' }, { key: 'end', label: 'End', render: (row) => row.end ? enhRoundLabel(row.end) : '—' }
    ], enhStreakRows(predicate), 10);
  }
  function enhPodiumCombinations() {
    const combinations = new Map();
    enhAllRounds().forEach((round) => {
      const trio = round.season.drivers.map((driver) => ({ name: driver.name, result: driver.results[round.roundIndex] || {} })).filter((entry) => entry.result.position >= 1 && entry.result.position <= 3).sort((a, b) => a.result.position - b.result.position);
      if (trio.length !== 3) return;
      const names = trio.map((entry) => entry.name).sort((a, b) => a.localeCompare(b)); const key = names.join('|');
      combinations.set(key, { driver1: names[0], driver2: names[1], driver3: names[2], count: (combinations.get(key)?.count || 0) + 1 });
    });
    return [...combinations.values()];
  }
  function enhConversionRows(type) {
    return enhCareerNames().map((name) => {
      const entries = enhEntriesForDriver(name); let opportunities = 0; let converted = 0;
      entries.forEach((entry) => {
        const finish = enhResultHasFinish(entry); const leading = (entry.lapsLed || 0) > 0;
        let eligible = false; let success = false;
        if (type === 'poleWin') { eligible = entry.qualifyingPosition === 1; success = entry.position === 1; }
        if (type === 'polePodium') { eligible = entry.qualifyingPosition === 1; success = finish && entry.position <= 3; }
        if (type === 'top3Win') { eligible = enhResultHasQualifying(entry) && entry.qualifyingPosition <= 3; success = entry.position === 1; }
        if (type === 'top5Podium') { eligible = enhResultHasQualifying(entry) && entry.qualifyingPosition <= 5; success = finish && entry.position <= 3; }
        if (type === 'ledWin') { eligible = leading; success = entry.position === 1; }
        if (eligible) { opportunities += 1; if (success) converted += 1; }
      });
      return { driver: name, opportunities, converted, rate: opportunities ? converted / opportunities * 100 : null };
    });
  }
  function enhWinnerStartChart(winningEntries) {
    const distribution = [...winningEntries.reduce((map, entry) => map.set(entry.result.qualifyingPosition, (map.get(entry.result.qualifyingPosition) || 0) + 1), new Map()).entries()].sort((a, b) => a[0] - b[0]);
    if (state.winnerStartFilter === undefined) state.winnerStartFilter = distribution[0]?.[0] || null;
    const maximum = Math.max(...distribution.map(([, count]) => count), 1);
    const selected = winningEntries.filter((entry) => entry.result.qualifyingPosition === state.winnerStartFilter);
    return '<section class="record-panel"><div class="panel-title"><div><p class="eyebrow">Winner analysis</p><h3>Race winner starting-position distribution</h3></div><p>Select a starting position to see every win from that grid spot.</p></div><div class="winner-start-chart">' + distribution.map(([start, wins]) => '<button type="button" data-winner-start="' + start + '" aria-pressed="' + (start === state.winnerStartFilter) + '"><span>P' + start + '</span><i><b style="width:' + (wins / maximum * 100) + '%"></b></i><strong>' + wins + '</strong></button>').join('') + '</div><div class="mini-table-shell"><table class="profile-table"><thead><tr><th>Driver</th><th>Season</th><th>Round</th><th>Event</th><th>Finish</th></tr></thead><tbody>' + selected.map((entry) => '<tr><td>' + driverLink(entry.name, 'record-driver-link') + '</td><td>' + escapeHtml(entry.season.name) + '</td><td>R' + (entry.roundIndex + 1) + '</td><td>' + escapeHtml(entry.race.name) + '</td><td>P1</td></tr>').join('') + '</tbody></table></div></section>';
  }
  function renderSpecialRecords() {
    const career = getScopedCareerDrivers();
    const movement = career.map((driver) => ({ driver: driver.name, gained: driver.positionsGained, lost: driver.positionsLost, net: driver.netPositions }));
    const racesLed = career.map((driver) => ({ driver: driver.name, racesLed: driver.completed.filter((entry) => (entry.lapsLed || 0) > 0).length, starts: driver.completed.length }));
    const sameFinish = enhCareerNames().map((name) => ({ driver: name, ...enhLongestSameFinish(name) })).filter((row) => row.length);
    const winsBetween = enhCareerNames().flatMap((name) => {
      const starts = enhEntriesForDriver(name).filter((entry) => enhResultHasFinish(entry)); const wins = starts.map((entry, index) => ({ ...entry, startIndex: index })).filter((entry) => entry.position === 1); const rows = [];
      for (let index = 1; index < wins.length; index += 1) rows.push({ driver: name, racesBetween: Math.max(0, wins[index].startIndex - wins[index - 1].startIndex - 1), previous: wins[index - 1], next: wins[index] });
      return rows;
    });
    const oneRaceMoves = enhAllEntries().map((entry) => ({ driver: entry.name, gain: enhPositionChange(entry.result), qualifying: entry.result.qualifyingPosition, finish: entry.result.position, season: entry.season.name, round: entry.roundIndex + 1 })).filter((row) => row.gain !== null && row.gain > 0);
    const allRaceMoves = enhAllEntries().map((entry) => ({ driver: entry.name, change: enhPositionChange(entry.result), qualifying: entry.result.qualifyingPosition, finish: entry.result.position, season: entry.season.name, round: entry.roundIndex + 1 })).filter((row) => row.change !== null);
    const winningEntries = enhAllEntries().filter((entry) => entry.result.position === 1 && enhResultHasQualifying(entry.result));
    const winsFromPole = career.map((driver) => ({ driver: driver.name, wins: winningEntries.filter((entry) => entry.name === driver.name && entry.result.qualifyingPosition === 1).length })).filter((row) => row.wins);
    const winsOutsideTopFive = career.map((driver) => ({ driver: driver.name, wins: winningEntries.filter((entry) => entry.name === driver.name && entry.result.qualifyingPosition > 5).length })).filter((row) => row.wins);
    const winnerStartDistribution = [...winningEntries.reduce((map, entry) => map.set(entry.result.qualifyingPosition, (map.get(entry.result.qualifyingPosition) || 0) + 1), new Map()).entries()].map(([start, wins]) => ({ start, wins }));
    const seasonDriverRows = (metric) => scopedSeasons().flatMap((season) => calculateStandings(season).map((driver) => ({ driver: driver.name, season: season.name, value: metric(driver) }))).filter((row) => row.value);
    const differentWinners = scopedSeasons().map((season) => ({ season: season.name, winners: new Set(getArchiveRounds(season).flatMap(({ index }) => season.drivers.filter((driver) => driver.results[index]?.position === 1).map((driver) => driver.name))).size }));
    const allRounds = enhAllRounds();
    const crownJewelWins = enhAllEntries().filter((entry) => entry.result.position === 1 && enhIsCrownJewelRace(entry.race));
    const perfectWeekends = enhAllEntries().filter((entry) => entry.result.pole && entry.result.position === 1 && entry.result.fastestLap);
    const grandSlams = perfectWeekends.filter((entry) => {
      const raceLaps = getRoundLaps(entry.race);
      return raceLaps !== null && (entry.result.lapsLed || 0) === raceLaps;
    });
    const countByDriver = (entries) => [...entries.reduce((counts, entry) => counts.set(entry.name, (counts.get(entry.name) || 0) + 1), new Map()).entries()].map(([driver, total]) => ({ driver, total }));
    const maxRoundCount = Math.max(...allRounds.map((round) => round.roundIndex), 0);
    const recordOccurrences = (entries) => entries.map((entry) => ({
      driver: entry.name, round: entry.roundIndex + 1, event: entry.race.name || 'TBC', season: entry.season.name,
      raceOrder: entry.seasonIndex * (1 + maxRoundCount) + entry.roundIndex
    }));
    const dominantWins = enhAllEntries().filter((entry) => entry.result.position === 1 && getRoundLaps(entry.race) !== null).map((entry) => {
      const raceLaps = getRoundLaps(entry.race); const lapsLed = entry.result.lapsLed || 0;
      return { driver: entry.name, lapsLed, raceLaps, percentage: lapsLed / raceLaps * 100, round: entry.roundIndex + 1, event: entry.race.name || 'TBC', season: entry.season.name };
    });
    const records = '<div class="special-records">' + [
      ['Most fastest laps', (driver) => driver.fastestLaps, 'fastest laps'], ['Most laps led', (driver) => driver.lapsLed, 'laps led'],
      ['Most poles', (driver) => driver.poles, 'poles'], ['Most race starts', (driver) => driver.completed.length, 'starts']
    ].map((record) => '<article class="special-record-card"><h3>' + record[0] + '</h3><ol>' + career.slice().sort((a, b) => record[1](b) - record[1](a) || a.name.localeCompare(b.name)).slice(0, 8).map((driver, index) => '<li><span>' + (index + 1) + '</span>' + driverLink(driver.name, 'record-driver-link') + '<strong>' + record[1](driver) + '</strong></li>').join('') + '</ol><p>' + record[2] + ' across all archived seasons</p></article>').join('') + '<article class="special-record-card joke-record"><h3>Most Driver of the Day (DOTD) Awards</h3><ol><li><span>1</span>' + driverLink('Zay Smitty', 'record-driver-link') + '<strong>' + allRounds.length + '</strong></li></ol><p>Every race ever run in GTO history. This one is intentionally a joke.</p></article></div>';
    elements.records.innerHTML = records +
      enhExtraTable('crownJewelWins', 'Most Crown Jewel wins', 'Wins in Daytona 50.0, Hour at Le Mans, and Blue Moon.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'total', label: 'Crown Jewel wins', defaultSort: true }], countByDriver(crownJewelWins)) +
      enhExtraTable('racesLed', 'Most races leading at least one lap', 'Career races in which a driver led one or more laps.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'racesLed', defaultSort: true, label: 'Races led' }, { key: 'starts', label: 'Race starts' }], racesLed) +
      enhExtraTable('movement', 'Career position change', 'Only races with both a qualifying and finishing position are counted.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'gained', label: 'Total gained' }, { key: 'lost', label: 'Total lost' }, { key: 'net', defaultSort: true, label: 'Net', render: (row) => '<span class="' + (row.net > 0 ? 'movement-positive' : row.net < 0 ? 'movement-negative' : '') + '">' + enhChange(row.net) + '</span>' }], movement) +
      enhExtraTable('sameFinish', 'Most consecutive finishes in the same position', 'Top 10 streaks with a matching classified finishing position.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'position', label: 'Finish', render: (row) => position(row.position) }, { key: 'length', defaultSort: true, label: 'Streak' }, { key: 'start', label: 'Start', render: (row) => row.start ? enhRoundLabel(row.start) : '—' }, { key: 'end', label: 'End', render: (row) => row.end ? enhRoundLabel(row.end) : '—' }], sameFinish, 10) +
      enhStreakTable('wins', 'Most consecutive wins', (entry) => entry.position === 1) +
      enhStreakTable('podiums', 'Most consecutive podiums', (entry) => entry.position <= 3) +
      enhStreakTable('poles', 'Most consecutive poles', (entry) => entry.pole) +
      enhStreakTable('fastest', 'Most consecutive fastest laps', (entry) => entry.fastestLap) +
      enhStreakTable('led', 'Most consecutive races led', (entry) => (entry.lapsLed || 0) > 0) +
      enhStreakTable('top5', 'Most consecutive top-5 finishes', (entry) => entry.position <= 5) +
      enhExtraTable('betweenWins', 'Most races between wins', 'The gap counts a driver’s classified starts between two victories.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'racesBetween', defaultSort: true, label: 'Races between' }, { key: 'previous', label: 'Previous win', render: (row) => enhRoundLabel(row.previous) }, { key: 'next', label: 'Next win', render: (row) => enhRoundLabel(row.next) }], winsBetween, 10) +
      enhExtraTable('oneRaceMoves', 'Most positions gained in one race', 'Top 10 gains from qualifying to the finish.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'gain', defaultSort: true, label: 'Positions gained', render: (row) => enhChange(row.gain) }, { key: 'qualifying', label: 'Starting position', render: (row) => position(row.qualifying) }, { key: 'finish', label: 'Finishing position', render: (row) => position(row.finish) }, { key: 'season', label: 'Season' }, { key: 'round', label: 'Round', render: (row) => 'R' + row.round }], oneRaceMoves, 10) +
      enhExtraTable('allRaceMoves', 'Qualifying-to-finish movement — every race', 'Sortable career log of all gains and losses from every recorded race.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'change', defaultSort: true, label: 'Position change', render: (row) => '<span class="' + (row.change > 0 ? 'movement-positive' : row.change < 0 ? 'movement-negative' : '') + '">' + enhChange(row.change) + '</span>' }, { key: 'qualifying', label: 'Starting position', render: (row) => position(row.qualifying) }, { key: 'finish', label: 'Finishing position', render: (row) => position(row.finish) }, { key: 'season', label: 'Season' }, { key: 'round', label: 'Round', render: (row) => 'R' + row.round }], allRaceMoves) +
      enhExtraTable('differentWinners', 'Most different winners in a season', 'Every season is included.', [{ key: 'season', label: 'Season', direction: 'asc' }, { key: 'winners', defaultSort: true, label: 'Different winners' }], differentWinners) +
      enhExtraTable('winsSeason', 'Most wins in one season', 'Top 10 driver-seasons.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'season', label: 'Season' }, { key: 'value', defaultSort: true, label: 'Wins' }], seasonDriverRows((driver) => driver.wins), 10) +
      enhExtraTable('podiumsSeason', 'Most podiums in one season', 'Top 10 driver-seasons.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'season', label: 'Season' }, { key: 'value', defaultSort: true, label: 'Podiums' }], seasonDriverRows((driver) => driver.podiums), 10) +
      enhExtraTable('polesSeason', 'Most poles in one season', 'Top 10 driver-seasons.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'season', label: 'Season' }, { key: 'value', defaultSort: true, label: 'Poles' }], seasonDriverRows((driver) => driver.poles), 10) +
      enhExtraTable('ledSeason', 'Most laps led in one season', 'Top 10 driver-seasons.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'season', label: 'Season' }, { key: 'value', defaultSort: true, label: 'Laps led' }], seasonDriverRows((driver) => driver.lapsLed), 10) +
      enhExtraTable('podiumCombinations', 'Most common podium combinations', 'Every unique trio of P1, P2, and P3 finishers. Order does not matter.', [{ key: 'driver1', label: 'Driver 1', direction: 'asc', render: (row) => driverLink(row.driver1, 'record-driver-link') }, { key: 'driver2', label: 'Driver 2', render: (row) => driverLink(row.driver2, 'record-driver-link') }, { key: 'driver3', label: 'Driver 3', render: (row) => driverLink(row.driver3, 'record-driver-link') }, { key: 'count', defaultSort: true, label: 'Podiums together' }], enhPodiumCombinations()) +
      enhExtraTable('winnerStarts', 'Lowest starting position to win', 'The highest qualifying number represents the furthest back a winner started.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'qualifying', defaultSort: true, label: 'Starting position', render: (row) => position(row.qualifying) }, { key: 'season', label: 'Season' }, { key: 'round', label: 'Round', render: (row) => 'R' + row.round }], winningEntries.map((entry) => ({ driver: entry.name, qualifying: entry.result.qualifyingPosition, season: entry.season.name, round: entry.roundIndex + 1 })), 10) +
      enhExtraTable('winsFromPole', 'Most wins from pole', 'Wins after qualifying first.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'wins', defaultSort: true, label: 'Wins from pole' }], winsFromPole) +
      enhExtraTable('winsOutsideTopFive', 'Most wins from outside the top 5', 'Wins after qualifying sixth or lower.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'wins', defaultSort: true, label: 'Wins outside top 5' }], winsOutsideTopFive) +
      enhExtraTable('winnerStartDistribution', 'Winner starting-position totals', 'Every win grouped by its qualifying position.', [{ key: 'start', label: 'Starting position', direction: 'asc', render: (row) => position(row.start) }, { key: 'wins', defaultSort: true, label: 'Wins' }], winnerStartDistribution) +
      enhWinnerStartChart(winningEntries) +
      enhExtraTable('perfectWeekends', 'Most Perfect Weekends', 'Pole, win, and fastest lap in the same race.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'total', label: 'Perfect weekends', defaultSort: true }], countByDriver(perfectWeekends)) +
      enhExtraTable('perfectWeekendOccurrences', 'Every Perfect Weekend', 'Each occurrence of pole, win, and fastest lap in one race.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'round', label: 'Round', render: (row) => 'R' + row.round }, { key: 'event', label: 'Event' }, { key: 'season', defaultSort: true, sortValue: (row) => row.raceOrder, label: 'Season' }], recordOccurrences(perfectWeekends)) +
      enhExtraTable('grandSlams', 'Most Grand Slams', 'Pole, win, fastest lap, and every lap of the race led.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'total', label: 'Grand Slams', defaultSort: true }], countByDriver(grandSlams)) +
      enhExtraTable('grandSlamOccurrences', 'Every Grand Slam', 'Each occurrence of pole, win, fastest lap, and every lap led.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'round', label: 'Round', render: (row) => 'R' + row.round }, { key: 'event', label: 'Event' }, { key: 'season', defaultSort: true, sortValue: (row) => row.raceOrder, label: 'Season' }], recordOccurrences(grandSlams)) +
      enhExtraTable('dominantWins', 'Highest percentage of race laps led by a winner', 'Race winners ranked by the share of laps they led.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'lapsLed', label: 'Laps led' }, { key: 'raceLaps', label: 'Race laps' }, { key: 'percentage', label: 'Laps led %', defaultSort: true, render: (row) => row.percentage.toFixed(1) + '%' }, { key: 'round', label: 'Round', render: (row) => 'R' + row.round }, { key: 'event', label: 'Event' }, { key: 'season', label: 'Season' }], dominantWins, 10);
  }
  function renderConversionRates() {
    const definitions = [['poleWin', 'Pole → Win %', 'Poles', 'Wins from pole'], ['polePodium', 'Pole → Podium %', 'Poles', 'Podiums from pole'], ['top3Win', 'Top-3 Start → Win %', 'Top-3 starts', 'Wins'], ['top5Podium', 'Top-5 Start → Podium %', 'Top-5 starts', 'Podiums'], ['ledWin', 'Race Led → Win %', 'Races led', 'Wins']];
    elements.records.innerHTML = definitions.map((definition) => enhExtraTable('conversion-' + definition[0], definition[1], 'Opportunities show how often the situation occurred; N/A means no opportunity.', [{ key: 'driver', label: 'Driver', direction: 'asc', render: enhRecordDriver }, { key: 'opportunities', label: definition[2] }, { key: 'converted', label: definition[3] }, { key: 'rate', label: 'Conversion %', render: (row) => row.rate === null ? 'N/A' : row.rate.toFixed(1) + '%' }], enhConversionRows(definition[0]))).join('');
  }
  function positionRecordItems(entries, key, positionKey) {
    return entries.flatMap(entry => {
      const value = key === 'total'
        ? 'P' + entry[positionKey] + (positionKey === 'position' ? ' finish' : ' qualifying')
        : leaderboardDriverRaceValue(key, entry, 'position-records');
      return value === null ? [] : [leaderboardRaceItem(entry.season, entry.race, entry.roundIndex, value)];
    });
  }
  function renderPositionMatrix(drivers, countsKey, eyebrow) {
    const positions = Array.from({ length: 15 }, (_, index) => index + 1);
    const tiers = positions.map((pos) => [...new Set(drivers.map((driver) => driver[countsKey][pos] || 0))]
      .filter((value) => value > 0).sort((a, b) => b - a).slice(0, 3));
    const labels = ['gold', 'silver', 'bronze'];
    const scope = 'position-matrix-' + state.recordType;
    const sort = state.extraSorts[scope] || { key: '1', direction: 'desc' };
    const ranked = [...drivers].sort((a, b) => {
      const order = sort.key === 'driver' ? a.name.localeCompare(b.name) : (a[countsKey][sort.key] || 0) - (b[countsKey][sort.key] || 0);
      return order * (sort.direction === 'asc' ? 1 : -1) || a.name.localeCompare(b.name);
    });
    const header = (key, label, extra = '') => {
      const active = sort.key === key;
      return `<th scope="col"${extra}${active ? ` aria-sort="${sort.direction === 'asc' ? 'ascending' : 'descending'}"` : ''}><button type="button" class="sort-button" data-extra-sort-scope="${scope}" data-extra-sort-key="${key}">${label}<span aria-hidden="true">${active ? (sort.direction === 'asc' ? '▲' : '▼') : ''}</span></button></th>`;
    };
    const rows = ranked.map((driver) => {
      const cells = positions.map((pos, index) => {
        const count = driver[countsKey][pos] || 0;
        const tier = count ? labels[tiers[index].indexOf(count)] : 'zero';
        return `<td${tier ? ` class="position-count--${tier}" title="${tier === 'zero' ? 'No results at this position' : tier + ' in this column'}"` : ''}>${count}</td>`;
      }).join('');
      return `<tr><th scope="row" class="position-matrix-driver">${driverLink(driver.name, 'record-driver-link')}</th>${cells}</tr>`;
    }).join('');
    elements.records.innerHTML = `<div class="records-header"><div><p class="eyebrow">${eyebrow}</p><h3>All positions</h3></div><p>Career totals by position. Tap a total for its races, or a column heading to sort.</p></div>
      <p class="position-matrix-legend"><span class="position-count--gold">Gold: most</span><span class="position-count--silver">Silver: second most</span><span class="position-count--bronze">Bronze: third most</span><span class="position-count--zero">Red: zero</span><span>Equal counts share a color.</span></p>
      <div class="table-shell records-table-shell position-matrix-shell" tabindex="0" role="region" aria-label="${eyebrow} by driver, P1 to P15"><table class="records-table position-matrix"><thead><tr>${header('driver', 'Driver', ' class="position-matrix-driver"')}${positions.map((pos) => header(String(pos), 'P' + pos)).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
    const positionKey = countsKey === 'positionCounts' ? 'position' : 'qualifyingPosition';
    const drillDescriptors = ranked.map(driver => ({ name: displayDriverName(driver.name), entries: driver.entries }));
    wireLeaderboardStats(elements.records.querySelector('.position-matrix'), scope, state.recordType,
      drillDescriptors, 'data-extra-sort-key', (driver, key) =>
        positionRecordItems(driver.entries.filter(entry => entry[positionKey] === Number(key)), 'total', positionKey));
  }

  // ESPN Stats: deterministic career-filtered metrics, no fabricated or handpicked driver scores.
  let espnBoards, espnSelected='even-gains', espnSort={key:'rank',direction:1}, espnExpanded=null;
  function renderEspnStats() {
    if (!window.GTO_ESPN_STATS) { elements.records.textContent='ESPN Stats is loading. Refresh to try again.';return; }
    const trackName=race=>window.GTO_TRACK_STATS.trackName(race.historyTrack?{name:race.historyTrack}:race);
    espnBoards ||= window.GTO_ESPN_STATS.build(scopedSeasons(),trackName,getCarClass);
    const board=espnBoards.find(b=>b.id===espnSelected)||espnBoards[0];
    const optionHost=document.getElementById('espn-option-tabs');
    optionHost.innerHTML=espnBoards.map(b=>'<button type="button" class="position-tab espn-option" data-espn-stat="'+b.id+'" aria-pressed="'+(b.id===board.id)+'">'+escapeHtml(b.title)+'</button>').join('');
    const scoreText=n=>board.mean?(board.plus&&n>0?'+':'')+n.toFixed(2):String(n);
    const roundLink=x=>'<a class="profile-jump-link" href="?season='+encodeURIComponent(x.seasonId)+'&amp;round='+x.round+'#results">'+escapeHtml(x.season+' · R'+x.round+' · '+x.race)+'</a>';
    const columns=[['rank','Rank'],['name','Driver'],['score',board.label],['count','Matching races']];
    const ordered=[...board.rows].sort((a,b)=>espnSort.direction*(espnSort.key==='name'?displayDriverName(a.name).localeCompare(displayDriverName(b.name)):a[espnSort.key]-b[espnSort.key])||a.rank-b.rank||a.name.localeCompare(b.name));
    const details=(row)=>row.matches.slice().reverse().map(({race:x,value})=>{
      const prior=board.id==='return-improvement'?x.priorTrack:(board.previous||['bounce-back','even-bounceback'].includes(board.id))?x.prev:null;
      const contribution=board.id==='return-improvement'?(value>0?'+':'')+value:board.mean&&board.asc?'P'+value:board.id==='bounce-back'||board.bounce?'+'+(x.prev.f-x.f)+' places':String(value);
      return '<li><div>'+roundLink(x)+'<small>Qualified '+position(x.q)+' · Finished '+position(x.f)+(x.l>0?' · '+x.l+' laps led':'')+(x.fl?' · Fastest lap':'')+(prior?' · Previous: '+escapeHtml(prior.season+' R'+prior.round)+' '+position(prior.f)+' of '+prior.field:'')+(board.previousTwo&&x.prev2?' · Two starts back: '+escapeHtml(x.prev2.season+' R'+x.prev2.round)+' '+position(x.prev2.f):'')+(board.missed?' · '+(x.order-x.prev.order-1)+' rounds missed':'')+'</small></div><strong>'+escapeHtml(contribution)+'</strong></li>';
    }).join('');
    const rows=ordered.map(row=>{
      const expanded=espnExpanded===row.name;
      return '<tr><td class="standing-rank'+(row.rank<=3?' top-three':'')+'">'+row.rank+'</td><td>'+driverLink(row.name,'record-driver-link')+'</td><td class="record-total"><button type="button" class="leaderboard-stat-button" data-espn-detail="'+escapeHtml(row.name)+'" aria-expanded="'+expanded+'" aria-label="'+escapeHtml(displayDriverName(row.name)+': '+scoreText(row.score)+' '+board.label)+'">'+scoreText(row.score)+'</button></td><td><button type="button" class="leaderboard-stat-button" data-espn-detail="'+escapeHtml(row.name)+'" aria-expanded="'+expanded+'" aria-label="'+escapeHtml(displayDriverName(row.name)+': '+row.count+' matching races')+'">'+row.count+'</button></td></tr>'+
        (expanded?'<tr class="espn-detail-row standings-bonus-breakdown-row"><td colspan="4"><div class="espn-detail"><p class="leaderboard-drill-heading">'+escapeHtml(displayDriverName(row.name))+' · '+scoreText(row.score)+' '+escapeHtml(board.label.toLowerCase())+'</p><ul>'+details(row)+'</ul></div></td></tr>':'');
    }).join('');
    elements.records.innerHTML='<div class="records-header espn-header"><div><p class="eyebrow">ESPN Stats · All seasons</p><h3>'+escapeHtml(board.title)+'</h3></div><p>'+escapeHtml(board.note)+' Tap a stat to see the races.</p></div>'+
      '<div class="table-shell records-table-shell"><table class="records-table espn-table"><thead><tr>'+columns.map(([key,label])=>'<th scope="col"'+(espnSort.key===key?' aria-sort="'+(espnSort.direction===1?'ascending':'descending')+'"':'')+'><button type="button" class="sort-button" data-espn-sort="'+key+'">'+escapeHtml(label)+(espnSort.key===key?(espnSort.direction===1?' ▲':' ▼'):'')+'</button></th>').join('')+'</tr></thead><tbody>'+(rows||'<tr><td colspan="4">No qualifying results in the archive.</td></tr>')+'</tbody></table></div>';
  }
  const espnClick=event=>{
    const stat=event.target.closest('[data-espn-stat]'),sort=event.target.closest('[data-espn-sort]'),detail=event.target.closest('[data-espn-detail]');
    if(stat){espnSelected=stat.dataset.espnStat;espnSort={key:'rank',direction:1};espnExpanded=null;}
    else if(sort){const key=sort.dataset.espnSort;const board=espnBoards.find(b=>b.id===espnSelected);espnSort={key,direction:espnSort.key===key?-espnSort.direction:key==='rank'||key==='name'||key==='score'&&board.asc?1:-1};}
    else if(detail){const name=detail.dataset.espnDetail;espnExpanded=espnExpanded===name?null:name;}
    else return;
    renderEspnStats();
    const attr=stat?'data-espn-stat':sort?'data-espn-sort':'data-espn-detail';const value=(stat||sort||detail).getAttribute(attr);
    const matches=[...(stat?document.getElementById('espn-option-tabs'):elements.records).querySelectorAll('['+attr+']')].filter(x=>x.getAttribute(attr)===value);
    (detail&&detail.closest('td')?.cellIndex===3?matches[1]:matches[0])?.focus({preventScroll:true});
  };
  elements.records.addEventListener('click',espnClick);
  document.getElementById('espn-option-tabs')?.addEventListener('click',espnClick);

  function renderRecords() {
    renderRecordTypeTabs(); renderRecordPositionTabs(); renderLeadPeriodTabs();
    const espnOptions=document.getElementById('espn-option-tabs');if(espnOptions)espnOptions.hidden=state.recordType!=='espn';
    if(document.querySelector('#records:not([hidden])'))document.querySelector('#main-content>.season-picker').hidden=false;
    if (state.recordType === 'espn') { renderEspnStats(); return; }
    if (state.recordType === 'special') { renderSpecialRecords(); return; }
    if (state.recordType === 'lead-percentage') { renderLeadPercentageRecords(); return; }
    if (state.recordType === 'conversion') { renderConversionRates(); return; }
    const drivers = getScopedCareerDrivers();
    const race = state.recordType === 'race';
    const countsKey = race ? 'positionCounts' : 'qualifyingCounts';
    const positionKey = race ? 'position' : 'qualifyingPosition';
    const eyebrow = race ? 'Race finishing positions' : 'Qualifying positions';
    if (state.recordPosition === 'all') { renderPositionMatrix(drivers, countsKey, eyebrow); return; }
    const selected = state.recordPosition;
    const isTop = selected.startsWith('top');
    const isOutside = selected.startsWith('outside');
    const limit = Number(isOutside ? selected.slice(7) : isTop ? selected.slice(3) : selected);
    const positions = isOutside ? Array.from({ length: 15 - limit }, (_, index) => limit + index + 1)
      : isTop ? Array.from({ length: limit }, (_, index) => index + 1) : [limit];
    const rangeLabel = isOutside ? `Outside Top ${limit}` : isTop ? `Top ${limit}` : `P${limit}`;
    const count = (driver) => positions.reduce((total, pos) => total + (driver[countsKey][pos] || 0), 0);
    const ranked = drivers.map((driver) => ({ driver, total: count(driver) }))
      .sort((a, b) => b.total - a.total || b.driver.completed.length - a.driver.completed.length || a.driver.name.localeCompare(b.driver.name))
      .map(({driver, total}, index) => {
        const matching = driver.entries.filter(entry => positions.includes(entry[positionKey]));
        const { wins, poles, podiums, fastestLaps, lapsLed } = getStats(matching);
        return {driver:driver.name, total, rank:total ? index + 1 : null, starts:driver.completed.length,
          wins, poles, podiums, fastestLaps, lapsLed, matching};
      });
    const scope = `position-leaderboard-${state.recordType}-${selected}`;
    const sort = state.extraSorts[scope] || { key:'rank', direction:'asc' };
    const columns = [
      ['rank', 'Rank', (r) => r.rank ? String(r.rank).padStart(2, '0') : '—'],
      ['driver', 'Driver', (r) => driverLink(r.driver, 'record-driver-link')],
      ['total', `${rangeLabel} total`, (r) => r.total],
      ['starts', 'Race starts', (r) => r.starts],
      ['wins', 'Wins', (r) => r.total ? r.wins : '—'],
      race ? ['poles', 'Poles', (r) => r.total ? r.poles : '—'] : ['podiums', 'Podiums', (r) => r.total ? r.podiums : '—'],
      ['fastestLaps', 'Fastest laps', (r) => r.total ? r.fastestLaps : '—'],
      ['lapsLed', 'Laps led (matching)', (r) => r.total ? r.lapsLed : '—']
    ];
    const resultType = race ? 'finishes' : 'qualifying results';
    const label = isOutside ? `Most ${resultType} outside the top ${limit}`
      : isTop ? `Most top ${limit} ${resultType}`
      : limit === 1 ? (race ? 'Most wins' : 'Most poles') : `Most P${limit} ${resultType}`;
    const rangeNote = isOutside ? `from P${limit + 1} through P15` : isTop ? `from P1 through P${limit}` : `at P${limit}`;
    const missingLast = ['rank', 'wins', 'poles', 'podiums', 'fastestLaps', 'lapsLed'].includes(sort.key);
    const sorted = [...ranked].sort((a, b) => {
      if (missingLast && (!a.total || !b.total)) return Number(!a.total) - Number(!b.total);
      const order = sort.key === 'driver' ? a.driver.localeCompare(b.driver) : a[sort.key] - b[sort.key];
      return order * (sort.direction === 'asc' ? 1 : -1);
    });
    const headers = columns.map(([key, title]) => {
      const active = sort.key === key;
      return `<th scope="col"${active ? ` aria-sort="${sort.direction === 'asc' ? 'ascending' : 'descending'}"` : ''}><button type="button" class="sort-button" data-extra-sort-scope="${scope}" data-extra-sort-key="${key}">${title}<span aria-hidden="true">${active ? (sort.direction === 'asc' ? '▲' : '▼') : ''}</span></button></th>`;
    }).join('');
    const rows = sorted.map((row) => `<tr>${columns.map(([key, , render]) => {
      const css = key === 'rank' ? `standing-rank${row.rank && row.rank <= 3 ? ' top-three' : ''}` : key === 'total' ? 'record-total' : '';
      return `<td${css ? ` class="${css}"` : ''}>${render ? render(row) : (row[key] || '—')}</td>`;
    }).join('')}</tr>`).join('');
    elements.records.innerHTML = `<div class="records-header"><div><p class="eyebrow">${eyebrow}</p><h3>${label}</h3></div><p>Wins, ${race ? 'poles' : 'podiums (top-three finishes)'}, fastest laps and laps led count only races ${race ? 'finished' : 'qualified'} ${rangeNote}. These are matching-race totals, not career totals. Starts count all classified events in the selected period. Tap a stat to see its races.</p></div><div class="table-shell records-table-shell"><table class="records-table position-leaderboard"><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div>`;
    const drillDescriptors = sorted.map(row => ({ name: displayDriverName(row.driver), matching: row.matching }));
    wireLeaderboardStats(elements.records.querySelector('.position-leaderboard'), scope, selected,
      drillDescriptors, 'data-extra-sort-key',
      (row, key) => positionRecordItems(row.matching, key, positionKey),
      (cell, key) => key === 'rank' || key === 'starts');
  }
  function enhH2H(nameA, nameB, kind, seasonFilter) {
    const meetings = enhAllRounds(seasonFilter).map((round) => {
      const a = round.season.drivers.find((driver) => driver.name === nameA)?.results[round.roundIndex];
      const b = round.season.drivers.find((driver) => driver.name === nameB)?.results[round.roundIndex];
      const aValue = kind === 'qualifying' ? a?.qualifyingPosition : a?.position;
      const bValue = kind === 'qualifying' ? b?.qualifyingPosition : b?.position;
      if (aValue === null || aValue === undefined || bValue === null || bValue === undefined) return null;
      return { season: round.season, seasonIndex: round.seasonIndex, race: round.race, roundIndex: round.roundIndex, winner: aValue < bValue ? nameA : aValue > bValue ? nameB : null };
    }).filter(Boolean);
    const aWins = meetings.filter((entry) => entry.winner === nameA).length;
    const bWins = meetings.filter((entry) => entry.winner === nameB).length;
    const ties = meetings.filter((entry) => !entry.winner).length;
    const streak = (name) => {
      let current = null; let best = null;
      meetings.forEach((entry) => {
        if (entry.winner === name) {
          if (!current) current = { length: 0, start: entry, end: entry };
          current.length += 1; current.end = entry;
          if (!best || current.length > best.length) best = { ...current };
        } else current = null;
      });
      return best || { length: 0, start: null, end: null };
    };
    return { aWins, bWins, ties, meetings: meetings.length, aStreak: streak(nameA), bStreak: streak(nameB) };
  }
  function enhComparisonStat(name, seasonFilter) {
    const entries = enhEntriesForDriver(name, seasonFilter); const stats = getStats(entries); const lap = getParticipationLapStats(entries);
    return { ...stats, ...lap, starts: stats.completed.length, championships: enhChampionships(name, seasonFilter), bests: enhCareerBests(name) };
  }
  function enhCompareCell(value, winner) {
    return '<td class="' + (winner ? 'comparison-leader' : '') + '">' + value + '</td>';
  }
  function enhComparisonValue(value, type) {
    if (value === null || value === undefined) return '—';
    if (type === 'percentage') return value.toFixed(1) + '%';
    if (type === 'change') return enhChange(value);
    if (type === 'position') return position(value);
    return number.format(value);
  }
  function renderComparison() {
    if (!elements.comparisonControls || !elements.comparisonContent) return;
    const names = enhCareerNames(); if (!state.compareDriverA || !names.includes(state.compareDriverA)) state.compareDriverA = names[0] || '';
    if (!state.compareDriverB || !names.includes(state.compareDriverB) || state.compareDriverB === state.compareDriverA) state.compareDriverB = names.find((name) => name !== state.compareDriverA) || state.compareDriverA;
    if (!state.compareSeason) state.compareSeason = 'all';
    const options = (selected) => names.map((name) => '<option value="' + escapeHtml(name) + '"' + (name === selected ? ' selected' : '') + '>' + driverLabel(name) + '</option>').join('');
    elements.comparisonControls.innerHTML = '<label>Driver 1<select data-comparison-driver="a">' + options(state.compareDriverA) + '</select></label><label>Driver 2<select data-comparison-driver="b">' + options(state.compareDriverB) + '</select></label><label>Period<select data-comparison-season>' + scopeOptions(state.compareSeason) + '</select></label>';
    const a = enhComparisonStat(state.compareDriverA, state.compareSeason); const b = enhComparisonStat(state.compareDriverB, state.compareSeason);
    const race = enhH2H(state.compareDriverA, state.compareDriverB, 'race', state.compareSeason); const qualifying = enhH2H(state.compareDriverA, state.compareDriverB, 'qualifying', state.compareSeason);
    const metric = (label, aValue, bValue, type, lower) => {
      const aWins = aValue !== null && bValue !== null && (lower ? aValue < bValue : aValue > bValue);
      const bWins = aValue !== null && bValue !== null && (lower ? bValue < aValue : aValue < bValue);
      return '<tr>' + enhCompareCell(enhComparisonValue(aValue, type), aWins) + '<th scope="row">' + label + '</th>' + enhCompareCell(enhComparisonValue(bValue, type), bWins) + '</tr>';
    };
    const streak = (label, aStreak, bStreak) => '<tr>' + enhCompareCell(enhStreakLabel(aStreak), aStreak.length > bStreak.length) + '<th scope="row">' + label + '</th>' + enhCompareCell(enhStreakLabel(bStreak), bStreak.length > aStreak.length) + '</tr>';
    const rows = [
      metric('Starts', a.starts, b.starts), metric('Wins', a.wins, b.wins), metric('Podiums', a.podiums, b.podiums), metric('Poles', a.poles, b.poles),
      metric('Fastest laps', a.fastestLaps, b.fastestLaps), metric('Points', a.points, b.points), metric('Laps led', a.lapsLed, b.lapsLed),
      metric('Percentage of laps led', a.lapsLedPercentage, b.lapsLedPercentage, 'percentage'), metric('Average finish', a.avgFinish, b.avgFinish, 'decimal', true),
      metric('Average qualifying position', a.avgQualifying, b.avgQualifying, 'decimal', true), metric('Championships', a.championships, b.championships),
      metric('Total positions gained', a.positionsGained, b.positionsGained), metric('Total positions lost', a.positionsLost, b.positionsLost, null, true),
      metric('Net positions gained/lost', a.netPositions, b.netPositions, 'change'), metric('Best finish', a.bests.bestFinish, b.bests.bestFinish, 'position', true),
      metric('Best qualifying position', a.bests.bestQualifying, b.bests.bestQualifying, 'position', true),
      streak('Longest win streak', a.bests.winStreak, b.bests.winStreak), streak('Longest podium streak', a.bests.podiumStreak, b.bests.podiumStreak)
    ].join('');
    const h2hRows = '<tr>' + enhCompareCell(race.aWins + (race.ties ? ' (' + race.ties + ' T)' : ''), race.aWins > race.bWins) + '<th scope="row">Race H2H record (' + race.meetings + ' shared races)</th>' + enhCompareCell(race.bWins + (race.ties ? ' (' + race.ties + ' T)' : ''), race.bWins > race.aWins) + '</tr>' +
      streak('Longest Race H2H Streak', race.aStreak, race.bStreak) +
      '<tr>' + enhCompareCell(qualifying.aWins + (qualifying.ties ? ' (' + qualifying.ties + ' T)' : ''), qualifying.aWins > qualifying.bWins) + '<th scope="row">Qualifying H2H record (' + qualifying.meetings + ' shared sessions)</th>' + enhCompareCell(qualifying.bWins + (qualifying.ties ? ' (' + qualifying.ties + ' T)' : ''), qualifying.bWins > qualifying.aWins) + '</tr>' +
      streak('Longest Qualifying H2H Streak', qualifying.aStreak, qualifying.bStreak);
    elements.comparisonContent.innerHTML = '<div class="comparison-key"><span><i style="background:' + enhColor(state.compareDriverA) + '"></i>' + driverLabel(state.compareDriverA) + '</span><span><i style="background:' + enhColor(state.compareDriverB) + '"></i>' + driverLabel(state.compareDriverB) + '</span><small>Highlighted values lead the selected comparison. H2H streak periods only include races where both drivers participated.</small></div><div class="table-shell comparison-table-shell"><table class="comparison-table"><thead><tr><th>' + driverLabel(state.compareDriverA) + '</th><th>Statistic</th><th>' + driverLabel(state.compareDriverB) + '</th></tr></thead><tbody>' + rows + h2hRows + '</tbody></table></div>';
  }
  const trackHistoryName = window.GTO_TRACK_STATS.trackName;
  let trackArchive = window.GTO_TRACK_STATS.build(seasons, getRoundLaps);
  const trackBoard = document.getElementById('track-leaderboards');
  const trackBoardState = { size:1, tracks:{key:'races',dir:'desc'}, drivers:{key:'led',dir:'desc'} };
  const trackAscending = new Set(['name']);
  const trackBoardColumns = {
    tracks:[['name','Track'],['races','Total events'],['laps','Total laps'],['field','Average field'],
      ['mostWins','Most Wins'],['overall','Track Overall']],
    drivers:[['name','Driver'],['raced','Tracks raced'],['led','Tracks led'],['top3','Tracks in top 3'],['top5','Tracks in top 5']]
  };
  function trackBoardTable(scope, rows, contents) {
    const {key,dir}=trackBoardState[scope];
    const value = row => row[key];
    const sorted=rows.slice().sort((a,b)=>{
      const x=value(a),y=value(b);
      if(x==null || y==null) return x==null && y==null ? a.name.localeCompare(b.name) : x==null ? 1 : -1;
      return (typeof x==='string'?x.localeCompare(y):x-y)*(dir==='asc'?1:-1)||a.name.localeCompare(b.name);
    });
    (state.trackBoardOrder ??= {})[scope] = sorted;
    const label=scope==='tracks'?'Circuit leaderboard':'Driver track leaderboard';
    const headers=trackBoardColumns[scope].map(([column, title])=>{
      const active=key===column;
      return '<th scope="col"'+(active?' aria-sort="'+(dir==='asc'?'ascending':'descending')+'"':'')+
        '><button class="sort-button" type="button" data-track-board="'+scope+'" data-track-column="'+column+'">'+title+
        ' <span class="sort-icon" aria-hidden="true">'+(active?(dir==='asc'?'↑':'↓'):'↕')+'</span></button></th>';
    }).join('');
    return '<div class="table-shell track-board-scroll" tabindex="0" aria-label="'+label+' table"><table class="profile-table track-board-table" data-leaderboard-track-scope="'+scope+'" aria-label="'+label+'"><thead><tr>'+headers+
      '</tr></thead><tbody>'+sorted.map(contents).join('')+'</tbody></table></div>';
  }
  function showMostWins(row) {
    if (!row.mostWins) return '—';
    const total='<strong class="track-leader-value">'+number.format(row.mostWins)+'</strong>';
    return row.winLeaders.length===1
      ? driverLink(row.winLeaders[0],'record-driver-link')+' '+total
      : total+' <span class="track-tie">('+row.winLeaders.length+' drivers tied)</span>';
  }
  function showTrackOverall(row) {
    const leaders=row.overallLeaders;
    return leaders.length ? '<ol class="track-leader-list">'+leaders.slice(0,trackBoardState.size).map((leader,i)=>
      '<li><span class="track-leader-place">'+(i+1)+'.</span> '+driverLink(leader.name,'record-driver-link')+
      ' <span class="track-leader-value">'+leader.score.toFixed(1)+'</span> <small class="track-start-count">('+leader.starts+' '+(leader.starts===1?'start':'starts')+')</small></li>'
    ).join('')+'</ol>'+(row.fastestLapExcluded?'<small class="track-rating-note">Fastest lap excluded</small>':'') : '—';
  }
  function trackOverallMethod() {
    return '<details class="power-ranking-details track-overall-method"><summary>How Track Overall is calculated</summary>'+
      '<p>Track Overall averages each driver’s Race Power Ranking scores at that circuit, then applies the same participation factor as Season Power Rankings: 0.85 + 0.15 × (starts ÷ completed races at the track). The score is out of 100 and is not rescaled to the track leader.</p>'+
      '<p>Race weights: 45% finish, 15% qualifying, 20% laps led, 15% racecraft, and 5% fastest lap. Fastest lap is excluded at Daytona 50.0, Route X, and the Blue Moon oval. At those tracks, the other weights are scaled to total 100%; missing inputs are left out rather than scored as zero. Daytona Road Course is not excluded.</p></details>';
  }
  function renderTrackLeaderboards() {
    const summary = trackArchive.trackRows.reduce((sum,row)=>sum+row.races,0);
    const trackRows=trackBoardTable('tracks',trackArchive.trackRows,row=>{
      const laps=row.laps===null?'—':number.format(row.laps)+(row.recordedLapRounds<(row.raceCount??row.races)?' <small>(partial)</small>':'');
      return '<tr><th scope="row"><button type="button" class="profile-jump-link" data-track-details="'+escapeHtml(row.name)+'">'+escapeHtml(row.name)+'</button></th>'+
        '<td>'+row.races+'</td><td>'+laps+'</td><td>'+row.field.toFixed(1)+'</td>'+
        '<td>'+showMostWins(row)+'</td><td>'+showTrackOverall(row)+'</td></tr>';
    });
    const driverRows=trackBoardTable('drivers',trackArchive.driverRows,row=>'<tr><th scope="row">'+driverLink(row.name,'record-driver-link')+'</th>'+
      ['raced','led','top3','top5'].map(key=>'<td>'+row[key]+'</td>').join('')+'</tr>');
    trackBoard.innerHTML='<section class="profile-panel" aria-labelledby="circuit-leaderboard-title"><div class="panel-title"><div><p class="eyebrow">'+trackArchive.trackRows.length+
      ' tracks · '+summary+' completed events</p><h3 id="circuit-leaderboard-title">Circuit leaderboard</h3></div><div class="segmented-controls" aria-label="Driver leaders per track">'+
      [1,3,5].map(n=>'<button type="button" data-track-leader-size="'+n+'" aria-pressed="'+(trackBoardState.size===n)+'">'+(n===1?'Leader only':'Top '+n)+'</button>').join('')+
      '</div></div><p class="profile-filter-note">Total laps adds the recorded race distances once per race. Average field counts classified finishers. Sort Most Wins by win total and Track Overall by the leading rating.</p>'+trackOverallMethod()+trackRows+
      '</section><section class="profile-panel" aria-labelledby="driver-track-leaderboard-title"><div class="panel-title"><div><p class="eyebrow">'+escapeHtml(scopeLabel(state.archiveScope))+'</p><h3 id="driver-track-leaderboard-title">Driver track leaderboard</h3></div></div>'+
      '<p class="profile-filter-note">Counts use each track’s Track Overall ranking, not individual race finishes. Each track counts once per column. First overall also counts toward top 3 and top 5.</p>'+driverRows+'</section>';
    wireLeaderboardStats(trackBoard.querySelector('[data-leaderboard-track-scope="tracks"]'), 'circuits', 'all',
      state.trackBoardOrder.tracks, 'data-track-column', circuitLeaderboardItems, (cell,key,wrap,track) => {
        if (key === 'mostWins') { const amount = cell.querySelector('.track-leader-value'); if (amount) wrap(amount); return true; }
        if (key === 'overall') {
          cell.querySelectorAll('.track-leader-value').forEach((amount,i) => wrap(amount, track.overallLeaders[i].name));
          return true;
        }
        return false;
      });
    wireLeaderboardStats(trackBoard.querySelector('[data-leaderboard-track-scope="drivers"]'), 'driver-tracks', 'all',
      state.trackBoardOrder.drivers, 'data-track-column', driverCircuitLeaderboardItems);
  }
  function openTrackDetails(track) {
    state.selectedTrack=track;
    state.trackDetailExplicit=true;
    renderTrackHistory();
    previewGo('track-history');
    const heading=document.getElementById('track-detail-title');
    heading.focus({preventScroll:true});
    document.getElementById('track-detail').scrollIntoView({block:'start',behavior:'instant'});
  }
  document.querySelector('.track-history-jumps').addEventListener('click',event=>{
    const target=event.target.closest('[data-track-jump]');
    if(!target) return;
    const heading=document.getElementById(target.dataset.trackJump);
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start',behavior:'instant'});
  });
  trackBoard.addEventListener('click',event=>{
    const open=event.target.closest('[data-track-details]');
    if(open){openTrackDetails(open.dataset.trackDetails); return;}
    const button=event.target.closest('[data-track-leader-size],[data-track-column]');
    if(!button) return;
    const scope=button.dataset.trackBoard, key=button.dataset.trackColumn;
    const selector=scope?'[data-track-board="'+scope+'"][data-track-column="'+key+'"]':'[data-track-leader-size="'+button.dataset.trackLeaderSize+'"]';
    const scrollX=button.closest('.track-board-scroll')?.scrollLeft;
    const top=button.getBoundingClientRect().top;
    if(scope){
      const sort=trackBoardState[scope];
      trackBoardState[scope]={key,dir:sort.key===key?(sort.dir==='asc'?'desc':'asc'):(trackAscending.has(key)?'asc':'desc')};
    } else trackBoardState.size=Number(button.dataset.trackLeaderSize);
    renderTrackLeaderboards();
    const replacement=trackBoard.querySelector(selector);
    replacement?.focus({preventScroll:true});
    if(scrollX!=null && replacement) replacement.closest('.track-board-scroll').scrollLeft=scrollX;
    if(replacement) window.scrollBy({top:replacement.getBoundingClientRect().top-top,behavior:'instant'});
  });
  function enhTrackRows(track) {
    return trackArchive.trackRows.find(row=>row.name===track)?.rounds ?? [];
  }
  const trackSortDefaults = { driver: 'asc', overall: 'desc', starts: 'desc', wins: 'desc', podiums: 'desc', poles: 'desc', fastestLaps: 'desc', lapsLed: 'desc', avgFinish: 'asc', avgQualifying: 'asc' };
  function trackSortHeader(label, key) {
    const active = state.trackSortKey === key;
    return '<th><button class="sort-button" type="button" data-track-sort-key="' + key + '" aria-pressed="' + active + '">' + label + ' <span class="sort-icon" aria-hidden="true">' + (active ? (state.trackSortDirection === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
  }
  function sortTrackRows(rows) {
    return rows.slice().sort((a, b) => {
      const aValue = a[state.trackSortKey]; const bValue = b[state.trackSortKey];
      if (aValue === null || aValue === undefined) return bValue === null || bValue === undefined ? a.driver.localeCompare(b.driver) : 1;
      if (bValue === null || bValue === undefined) return -1;
      const comparison = typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue;
      return comparison * (state.trackSortDirection === 'asc' ? 1 : -1) || (state.trackSortKey === 'overall' ? b.starts - a.starts : 0) || a.driver.localeCompare(b.driver);
    });
  }
  function trackArchiveSeasons(rounds) {
    return [...new Map(rounds.map(({ season }) => [season.id, season])).values()].reverse();
  }
  function inlineRaceTimeSort(result) {
    const value = result.raceTimeGap;
    if (typeof value !== 'string' || !/^\+?(?:\d+:)*\d+(?:\.\d+)?$/.test(value)) return null;
    if (result.position === 1 && !value.startsWith('+')) return 0;
    return value.replace(/^\+/, '').split(':').reduce((seconds, part) => seconds * 60 + Number(part), 0);
  }
  function inlineRaceSortHeader([label, key, firstDirection], index) {
    const active = index === 0;
    return '<th scope="col"' + (active ? ' aria-sort="ascending"' : '') + '><button type="button" class="sort-button"' +
      ' data-inline-race-sort="' + index + '" data-sort-type="' + key + '" data-sort-default="' + firstDirection + '">' +
      label + ' <span class="sort-icon" aria-hidden="true">' + (active ? '↑' : '↕') + '</span></button></th>';
  }
  function sortInlineRaceTable(button) {
    const table = button.closest('table');
    const header = button.closest('th');
    const index = Number(button.dataset.inlineRaceSort);
    const direction = header.hasAttribute('aria-sort')
      ? (header.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending') : button.dataset.sortDefault;
    const body = table.tBodies[0];
    const text = button.dataset.sortType === 'text';
    const rows = Array.from(body.rows).sort((left, right) => {
      const a = left.cells[index].dataset.sortValue;
      const b = right.cells[index].dataset.sortValue;
      const tie = Number(left.dataset.finishOrder) - Number(right.dataset.finishOrder);
      if (a === '' || b === '') return a === b ? tie : a === '' ? 1 : -1;
      const comparison = text ? a.localeCompare(b, undefined, { sensitivity: 'base' }) : Number(a) - Number(b);
      return (direction === 'ascending' ? comparison : -comparison) || tie;
    });
    table.querySelectorAll('thead th[aria-sort]').forEach(th => th.removeAttribute('aria-sort'));
    header.setAttribute('aria-sort', direction);
    table.querySelectorAll('thead .sort-icon').forEach(icon => {
      icon.textContent = icon.closest('th') === header ? (direction === 'ascending' ? '↑' : '↓') : '↕';
    });
    body.append(...rows);
  }
  // Official full-race uploads, keyed by season and the original round number.
  // Clips, exhibition races, and unverified matches do not get result links.
  const raceReplayIds = {
    // Several Season 1 video titles have an off-by-one round; match by track and class.
    '1:1': ['puUJBlhDYns'], '1:2': ['1ACI7wrWuf0'], '1:3': ['1KDNfY1ZUpE'],
    '1:4': ['sU_DWDlETHk'], '1:5': ['zg9-1GV2ogg'], '1:6': ['yH_s_LVu18k'],
    '1:7': ['5aulHtzf8es'], '1:8': ['UHGFMNsi3lU'], '1:9': ['uQcQogDZYXM'],
    '1:10': ['YN80T5-u_FQ'],
    '2:1': ['h7YgEZr5qWY'], '2:2': ['GrnBrGbn9qY'], '2:3': ['JRWBdw2qoxA'],
    '2:4': ['jerGYN80YpA'], '2:5': ['n7BfJ0GTWUo'], '2:6': ['pcGUjYaiQW4'],
    '2:7': ['UznFWCOKut0'], '2:8': ['oy0yEKbCy18'], '2:9': ['etEzy8c-oOw'],
    '2:10': ['YyVWAKQjL0c'], '2:11': ['2fGMU7qzBJs'], '2:12': ['YkTYNekwJ-U'],
    '3:1': ['CzMZCN_6wkg'], '3:2': ['P06m5zDTWdY'], '3:3': ['z4r0UrgjB64'],
    '3:4': ['euA5todRgjY'], '3:5': ['1xPHG0ElcKU'], '3:6': ['_vQxoQyZrsg', 'BQtdVciUo5Y'],
    '3:7': ['ntnCviZ367g'], '3:8': ['e5GKC7glTz4'], '3:9': ['yCha6QEv88k'],
    '3:10': ['nyoSKEp0RTA'], '3:11': ['e3dC-pH1Hds'], '3:12': ['H2wA5cfyzxo'],
    '3:13': ['pfZyl4hjHCs'], '3:14': ['jeN-Lr03ycg'],
    '4:1': ['H1KqYlEyfkA'], '4:2': ['r_PHvKCSUxg'], '4:3': ['GtB2YHk-eRI'],
    '4:4': ['avhszeq9l5o'], '4:5': ['uP4tWFzoz2M'], '4:6': ['3OfARjKv64o', 'vKoVllKW0fw'],
    '4:7': ['aksAeU67eFc'], '4:8': ['ofjLezDEYq8'], '4:9': ['sJdu_-vSEow'],
    '4:10': ['a9rHx0rQa6Q'], '4:11': ['9IcbkGfu0Yw'], '4:12': ['IXEg65CXAWE'],
    '4:13': ['t_IIsXg2Ytc'], '4:14': ['FXYsK5Ql1Xs'],
    '5:1': ['AsoKlmX-WS8'],
    "weekly-1:1": ["CW_gA7bg8-w"],
    "weekly-1:4": ["od4Pxq32gM0"],
    "weekly-1:5": ["EII_5JFSoM4"],
    "weekly-1:6": ["JFJv_te64s8"],
    "weekly-1:7": ["W_H3uoUZPcg"],
    "weekly-1:8": ["uyQLhYAOX4I"],
    "weekly-1:9": ["XRJnjSZLQeU"],
    "weekly-1:10": ["ybi-9zE1GtM"],
    "touring-1:1": ["toAHbXjINH8"],
    "touring-1:2": ["JMWHyeR-4E0"],
    "touring-1:3": ["kUgYzC_raO8"],
    "touring-1:4": ["sNdZ3rtskdc"],
    "touring-1:5": ["peFX9NC6aWg"],
    "touring-1:6": ["I7Enyxfxzuk"],
    "touring-1:7": ["TzQoKKYgeMA"],
    "touring-1:8": ["bgvqhzVoscI"],
    "touring-1:9": ["YPFTaoTROB4"],
    "touring-1:10": ["WyA38UWiALQ"],
    "weekly-2:1": ["-tno4rm9WyE"],
    "weekly-2:2": ["gqWjwXPZ3Z0"],
    "weekly-2:3": ["xdNFyZRWqTg"],
    "weekly-2:4": ["HNIBasZlJRA"],
    "weekly-2:5": ["UF1_1okuFZY"],
    "weekly-2:6": ["bJDp_xOkQdk"],
    "weekly-2:7": ["OdTxeGOSjj0"],
    "weekly-2:8": ["RiJbw43wP9A"],
    "weekly-2:9": ["IKwgeGq5fM0"],
    "weekly-2:10": ["Rn2Jp_m5Zhc"],
    "touring-2:1": ["K8NGnLRqk4M"],
    "touring-2:2": ["7_7RT22yRBY"],
    "touring-2:3": ["VIm7cbyecfs"],
    "touring-2:4": ["XHUJMIGWtSg"],
    "touring-2:5": ["eErQ-73RZxI"],
    "touring-2:6": ["WUwFG7CDnhw"],
    "touring-2:7": ["35Sg0r2pWM0"],
    "touring-2:8": ["IIR0amFZVwY"],
    "touring-2:9": ["C6BgxCXeq3k"],
    "touring-2:10": ["lOuk20Ju2M0"],
    "strictly-stock-1:1": ["PBvfxRo43Wo"],
    "strictly-stock-1:2": ["LNmxIXHzy_M"],
    "strictly-stock-1:3": ["c0gSF1TtdOw"],
    "strictly-stock-1:4": ["VMlhu2v2FI8"],
    "strictly-stock-1:5": ["uM_j-yt8qYY"],
    "strictly-stock-1:6": ["W942q0a21qo"],
    "strictly-stock-1:7": ["_WrVvP7Jy7E"],
    "strictly-stock-1:8": ["vJlJXkhyt28"],
    "strictly-stock-1:9": ["yfKMra0Mcio"],
    "strictly-stock-1:10": ["12fuUXrcW8Q"],
    "time-trials:1": ["oqiy_ZUtmaM"],
    "time-trials:2": ["sWBPAY5VVkE"],
    "time-trials:3": ["Q2pw0gT9ykc"],
    "time-trials:4": ["uyigAduejoI"],
    "time-trials:5": ["-lwxYSd5Cr4"],
    "time-trials:6": ["-QBRdbf5x_8"],
    "time-trials:7": ["susLoYvfdes"],
    "time-trials:8": ["icpdcAWL4UU"],
    "time-trials:9": ["2b9tuXQt9fw"],
    "time-trials:10": ["mA_IatVE0kA"],
    "time-trials:11": ["acRxH2v13qc"]
  };
  function renderRaceReplayLinks(season, roundIndex) {
    const race=season.races?.[roundIndex];
    const ids = raceReplayIds[(race?.originalSeasonId||season.id) + ':' + ((race?.originalRoundIndex??roundIndex) + 1)];
    if (!ids?.length) return '';
    return '<div class="race-replay-links">' + ids.map((id, i) => {
      const label = 'Watch on YouTube' + (ids.length > 1 ? ' · Part ' + (i + 1) : '');
      return '<a class="race-replay-link" href="https://www.youtube.com/watch?v=' + encodeURIComponent(id) +
        '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
    }).join('') + '</div>';
  }
  function renderInlineTrackRounds(rounds, selectedSeason) {
    const shown = rounds.filter(({ season }) => seasonMatchesScope(season,selectedSeason))
      .sort((a, b) => b.seasonIndex - a.seasonIndex || a.roundIndex - b.roundIndex);
    return shown.map(({ season, race, roundIndex }) => {
      const results = season.drivers.map(({ name, results }) => ({ name, result: results[roundIndex] || {} }))
        .filter(({ result }) => enhResultHasFinish(result) || enhResultHasQualifying(result))
        .sort((a, b) => (a.result.position ?? Infinity) - (b.result.position ?? Infinity) ||
          (a.result.qualifyingPosition ?? Infinity) - (b.result.qualifyingPosition ?? Infinity) || a.name.localeCompare(b.name));
      const showTime = results.some(({ result }) => result.raceTimeGap);
      const power = new Map(getRacePowerRankings(season, { race, index: roundIndex }).map(row => [row.name, row.overall]));
      const trial=race.eventType==='time-trial';
      const headers = trial?[['Finish','numeric','ascending'],['Driver','text','ascending']]:[
        ['Finish', 'numeric', 'ascending'], ['Driver', 'text', 'ascending'], ['Qualifying', 'numeric', 'ascending'],
        ['Laps led', 'numeric', 'descending'], ['Points', 'numeric', 'descending'], ['Power Ranking', 'numeric', 'descending'],
        ...(showTime ? [['Time / gap to leader', 'numeric', 'ascending']] : [])
      ];
      const rowCell = (value, display, rowHeader = false) => {
        const tag = rowHeader ? 'th' : 'td';
        return '<' + tag + (rowHeader ? ' scope="row"' : '') + ' data-sort-value="' +
          escapeHtml(value ?? '') + '">' + display + '</' + tag + '>';
      };
      const rows = results.map(({ name, result }, order) => {
        const entry = { ...result, roundIndex };
        const badges = (result.pole ? '<span class="result-badge pole-badge">Pole</span>' : '') +
          (result.fastestLap ? '<span class="result-badge fl-badge">FL</span>' : '') +
          (hasInversion(entry, season) ? '<span class="result-badge invert-badge">Invert</span>' : '');
        const points = enhResultHasFinish(result) ? (season.scoring ? raceChampionshipPoints(entry, season) : result.points) : null;
        const score = power.get(name);
        if(trial)return '<tr data-finish-order="'+order+'">'+rowCell(result.position,position(result.position))+rowCell(name,driverLink(name,'record-driver-link'),true)+'</tr>';
        return '<tr data-finish-order="' + order + '">' + rowCell(result.position, position(result.position)) +
          rowCell(name, driverLabel(name) + badges, true) + rowCell(result.qualifyingPosition, position(result.qualifyingPosition)) +
          rowCell(result.lapsLed, result.lapsLed ?? '—') + rowCell(points, points ?? '—') + rowCell(Number.isFinite(score) ? score : null, powerScore(score)) +
          (showTime ? rowCell(inlineRaceTimeSort(result), escapeHtml(result.raceTimeGap ?? '—')) : '') + '</tr>';
      }).join('');
      const title = season.name + ' · Round ' + (roundIndex + 1) + ' · ' + race.name;
      const laps = getRoundLaps(race);
      return '<article class="track-race-result"><header><p class="eyebrow">' + escapeHtml(season.name) +
        (trial?' · Event ':' · Round ') + (roundIndex + 1) + (laps ? ' · ' + laps + ' laps' : '') + '</p><h4>' + escapeHtml(race.name) +
        '</h4>' + (race.eventName?'<p>'+escapeHtml(race.eventName)+' · '+escapeHtml(race.date||'')+'</p>':'') + renderRaceReplayLinks(season, roundIndex) + (!trial && race.fastestLapKnown===false ? '<p class="round-result-note">Fastest lap: Not tracked</p>' : '') + '</header><div class="mini-table-shell"><table class="profile-table" aria-label="' + escapeHtml(title) +
        '"><thead><tr>' + headers.map(inlineRaceSortHeader).join('') +
        '</tr></thead><tbody>' + rows + '</tbody></table></div></article>';
    }).join('') || '<p>No races recorded for this season at this track.</p>';
  }
  function renderTrackRaceArchive(rounds, track) {
    const seasonOptions = trackArchiveSeasons(rounds);
    if (state.trackArchiveSeason!=='all'&&!seasonOptions.some(season => seasonMatchesScope(season,state.trackArchiveSeason))) state.trackArchiveSeason = 'all';
    return '<section class="track-events track-race-archive" aria-labelledby="track-race-results-title"><div class="panel-title"><div>' +
      '<p class="eyebrow">Race archive</p><h3 id="track-race-results-title">Race results at ' + escapeHtml(track) +
      '</h3></div><label class="track-picker">Season<select data-track-archive-season aria-controls="track-archive-results">' +
      scopeOptions(state.trackArchiveSeason) +
      '</select></label></div><div id="track-archive-results">' + renderInlineTrackRounds(rounds, state.trackArchiveSeason) + '</div></section>';
  }
  function renderTrackHistory() {
    if (!elements.trackHistoryControls || !elements.trackHistoryContent) return;
    const tracks = trackArchive.trackRows.map(row=>row.name).sort((a,b)=>a.localeCompare(b));
    if (!state.selectedTrack || !tracks.includes(state.selectedTrack)) state.selectedTrack = tracks[0] || '';
    elements.trackHistoryControls.innerHTML = '<label class="track-picker">Choose track<select data-track-select>' + tracks.map((track) => '<option value="' + escapeHtml(track) + '"' + (track === state.selectedTrack ? ' selected' : '') + '>' + escapeHtml(track) + '</option>').join('') + '</select></label>';
    const rounds = enhTrackRows(state.selectedTrack);
    const track = trackArchive.trackRows.find(row => row.name === state.selectedTrack);
    const byName = new Map((track?.overallStandings ?? []).map(row => [row.name, row]));
    const entries = enhAllEntries().filter((entry) => trackHistoryName(entry.race) === state.selectedTrack);
    const driverRows = enhCareerNames().map((name) => {
      const stats = getStats(entries.filter((entry) => entry.name === name).map((entry) => entry.result));
      return { driver: name, ...stats, starts: stats.completed.length, overall:byName.get(name)?.score ?? null };
    }).filter((row) => row.starts).sort((a, b) => b.wins - a.wins || b.podiums - a.podiums || (a.avgFinish || 999) - (b.avgFinish || 999) || a.driver.localeCompare(b.driver));
    const sortedDriverRows = sortTrackRows(driverRows);
    const winners = rounds.map((round) => round.season.drivers.find((driver) => driver.results[round.roundIndex]?.position === 1)).filter(Boolean);
    const winningStarts = rounds.map((round) => {
      const winner = round.season.drivers.find((driver) => driver.results[round.roundIndex]?.position === 1); return winner?.results[round.roundIndex]?.qualifyingPosition;
    }).filter((value) => value !== null && value !== undefined);
    const top = (key) => driverRows.slice().sort((a, b) => (b[key] || 0) - (a[key] || 0))[0];
    const bestFinish = driverRows.slice().filter((row) => row.avgFinish !== null).sort((a, b) => a.avgFinish - b.avgFinish)[0];
    const bestQualifying = driverRows.slice().filter((row) => row.avgQualifying !== null).sort((a, b) => a.avgQualifying - b.avgQualifying)[0];
    const stat = (label, value) => '<div><span>' + label + '</span><strong>' + value + '</strong></div>';
    elements.trackHistoryContent.innerHTML = '<section class="track-summary"><div><p class="eyebrow">Selected circuit</p><h3>' + escapeHtml(state.selectedTrack) + '</h3><p>' + rounds.length + ' GTO race' + (rounds.length === 1 ? '' : 's') + ' held here.</p></div><div class="track-summary-grid">' +
      stat('Most wins', top('wins') ? driverLink(top('wins').driver, 'record-driver-link') + ' · ' + top('wins').wins : '—') +
      stat('Most podiums', top('podiums') ? driverLink(top('podiums').driver, 'record-driver-link') + ' · ' + top('podiums').podiums : '—') +
      stat('Most poles', top('poles') ? driverLink(top('poles').driver, 'record-driver-link') + ' · ' + top('poles').poles : '—') +
      stat('Most fastest laps', top('fastestLaps') ? driverLink(top('fastestLaps').driver, 'record-driver-link') + ' · ' + top('fastestLaps').fastestLaps : '—') +
      stat('Most laps led', top('lapsLed') ? driverLink(top('lapsLed').driver, 'record-driver-link') + ' · ' + top('lapsLed').lapsLed : '—') +
      stat('Best average finish', bestFinish ? driverLink(bestFinish.driver, 'record-driver-link') + ' · ' + average(bestFinish.avgFinish) : '—') +
      stat('Best average qualifying', bestQualifying ? driverLink(bestQualifying.driver, 'record-driver-link') + ' · ' + average(bestQualifying.avgQualifying) : '—') +
      stat('Different winners', new Set(winners.map((winner) => winner.name)).size) +
      stat('Winner average start', winningStarts.length ? average(winningStarts.reduce((sum, value) => sum + value, 0) / winningStarts.length) : '—') +
      '</div></section><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Track standings</p><h3>Driver history at ' + escapeHtml(state.selectedTrack) + '</h3></div><p>Overall is the rating used to determine the track leader. Click a column heading to sort.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + trackSortHeader('Driver', 'driver') + trackSortHeader('Overall', 'overall') + trackSortHeader('Starts', 'starts') + trackSortHeader('Wins', 'wins') + trackSortHeader('Podiums', 'podiums') + trackSortHeader('Poles', 'poles') + trackSortHeader('Fastest laps', 'fastestLaps') + trackSortHeader('Laps led', 'lapsLed') + trackSortHeader('Avg. finish', 'avgFinish') + trackSortHeader('Avg. qualifying', 'avgQualifying') + '</tr></thead><tbody>' + sortedDriverRows.map((row) => '<tr><td>' + driverLink(row.driver, 'record-driver-link') + '</td><td>' + powerScore(row.overall) + '</td><td>' + row.starts + '</td><td>' + (row.wins || '—') + '</td><td>' + (row.podiums || '—') + '</td><td>' + (row.poles || '—') + '</td><td>' + (row.fastestLaps || '—') + '</td><td>' + (row.lapsLed || '—') + '</td><td>' + average(row.avgFinish) + '</td><td>' + average(row.avgQualifying) + '</td></tr>').join('') + '</tbody></table></div></section>' + renderTrackRaceArchive(rounds, state.selectedTrack);
    wireLeaderboardStats(elements.trackHistoryContent.querySelector('table'), 'track-detail', state.selectedTrack,
      sortedDriverRows.map(row => ({name:row.driver})), 'data-track-sort-key',
      (driver,key) => key === 'overall' ? overallLeaderboardItems(byName.get(driver.name), 'Track Overall') : leaderboardDriverItems(entries.filter(entry => entry.name === driver.name)
        .map(entry => ({...entry.result,season:entry.season,race:entry.race,roundIndex:entry.roundIndex})),key,'track'));
  }
  function enhFacts() {
    const career = getScopedCareerDrivers(); const allEntries = enhAllEntries(); const allRounds = enhAllRounds();
    const named = driverLabel;
    const highest = (rows, key) => rows.filter((row) => row[key] > 0).slice().sort((a, b) => b[key] - a[key] || a.name.localeCompare(b.name))[0];
    const second = highest(career.map((driver) => ({ name: driver.name, total: driver.positionCounts[2] })), 'total');
    const wins = highest(career, 'wins'); const podiums = highest(career, 'podiums'); const poles = highest(career, 'poles');
    const fastestLaps = highest(career, 'fastestLaps'); const laps = highest(career, 'lapsLed'); const starts = highest(career.map((driver) => ({ name: driver.name, total: driver.completed.length })), 'total');
    const points = highest(career, 'points'); const moves = highest(career.map((driver) => ({ name: driver.name, total: driver.netPositions })), 'total');
    const topFive = highest(career.map((driver) => ({ name: driver.name, total: driver.completed.filter((result) => result.position <= 5).length })), 'total');
    const regulars = career.filter((driver) => driver.completed.length >= 5);
    const bestAverageFinish = regulars.slice().filter((driver) => driver.avgFinish !== null).sort((a, b) => a.avgFinish - b.avgFinish || a.name.localeCompare(b.name))[0];
    const bestAverageQualifying = regulars.slice().filter((driver) => driver.avgQualifying !== null).sort((a, b) => a.avgQualifying - b.avgQualifying || a.name.localeCompare(b.name))[0];
    const raceMoves = allEntries.map((entry) => ({ ...entry, change: enhPositionChange(entry.result) })).filter((entry) => entry.change !== null);
    const biggestMover = raceMoves.filter((entry) => entry.change > 0).sort((a, b) => b.change - a.change || a.name.localeCompare(b.name))[0];
    const mostLapsInRace = allEntries.filter((entry) => entry.result.lapsLed > 0).slice().sort((a, b) => b.result.lapsLed - a.result.lapsLed || a.name.localeCompare(b.name))[0];
    const ledRaces = highest(career.map((driver) => ({ name: driver.name, total: driver.entries.filter((entry) => entry.position !== null && entry.position !== undefined && entry.lapsLed > 0).length })), 'total');
    const winStarts = highest(career.map((driver) => ({ name: driver.name, total: new Set(driver.entries.filter((entry) => entry.position === 1 && entry.qualifyingPosition !== null && entry.qualifyingPosition !== undefined).map((entry) => entry.qualifyingPosition)).size })), 'total');
    const winningTracks = highest(career.map((driver) => ({ name: driver.name, total: new Set(driver.entries.filter((entry) => entry.position === 1).map((entry) => enhTrackName(entry.race))).size })), 'total');
    const lowestStartWin = allEntries.filter((entry) => entry.result.position === 1 && enhResultHasQualifying(entry.result)).slice().sort((a, b) => b.result.qualifyingPosition - a.result.qualifyingPosition || a.name.localeCompare(b.name))[0];
    const streakRows = enhCareerNames().map((name) => ({ name, wins: enhLongestDriverStreak(name, (entry) => entry.position === 1), podiums: enhLongestDriverStreak(name, (entry) => entry.position <= 3), poles: enhLongestDriverStreak(name, (entry) => entry.pole), sameFinish: enhLongestSameFinish(name) }));
    const winStreak = streakRows.filter((row) => row.wins.length).sort((a, b) => b.wins.length - a.wins.length || a.name.localeCompare(b.name))[0];
    const podiumStreak = streakRows.filter((row) => row.podiums.length).sort((a, b) => b.podiums.length - a.podiums.length || a.name.localeCompare(b.name))[0];
    const poleStreak = streakRows.filter((row) => row.poles.length).sort((a, b) => b.poles.length - a.poles.length || a.name.localeCompare(b.name))[0];
    const sameFinish = streakRows.filter((row) => row.sameFinish.length > 1).sort((a, b) => b.sameFinish.length - a.sameFinish.length || a.name.localeCompare(b.name))[0];
    const commonFinish = career.map((driver) => {
      const entries = Object.entries(driver.positionCounts).map(([position, total]) => ({ position: Number(position), total })).sort((a, b) => b.total - a.total || a.position - b.position)[0];
      return { name: driver.name, ...entries };
    }).filter((row) => row.total).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))[0];
    const seasonWins = scopedSeasons().flatMap((season) => season.drivers.map((driver) => {
      const stats = getStats(getArchiveRounds(season).map(({ index }) => driver.results[index] || {}));
      return { name: driver.name, season: season.name, total: stats.wins };
    })).filter((row) => row.total).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))[0];
    const podiumCombos = new Map();
    allRounds.forEach((round) => {
      const podium = round.season.drivers.filter((driver) => driver.results[round.roundIndex]?.position <= 3).map((driver) => driver.name).sort((a, b) => a.localeCompare(b));
      if (podium.length !== 3) return;
      const key = podium.join('|'); const existing = podiumCombos.get(key) || { drivers: podium, total: 0 };
      existing.total += 1; podiumCombos.set(key, existing);
    });
    const commonPodium = [...podiumCombos.values()].sort((a, b) => b.total - a.total || a.drivers.join('|').localeCompare(b.drivers.join('|')))[0];
    const fastestStreak = streakRows.map((row) => ({ ...row, fastest: enhLongestDriverStreak(row.name, (entry) => entry.fastestLap) })).filter((row) => row.fastest.length).sort((a, b) => b.fastest.length - a.fastest.length || a.name.localeCompare(b.name))[0];
    const ledStreak = streakRows.map((row) => ({ ...row, led: enhLongestDriverStreak(row.name, (entry) => (entry.lapsLed || 0) > 0) })).filter((row) => row.led.length).sort((a, b) => b.led.length - a.led.length || a.name.localeCompare(b.name))[0];
    const topFiveStreak = streakRows.map((row) => ({ ...row, topFive: enhLongestDriverStreak(row.name, (entry) => entry.position <= 5) })).filter((row) => row.topFive.length).sort((a, b) => b.topFive.length - a.topFive.length || a.name.localeCompare(b.name))[0];
    const perfectWeekends = allEntries.filter((entry) => entry.result.pole && entry.result.position === 1 && entry.result.fastestLap);
    const grandSlams = perfectWeekends.filter((entry) => {
      const lapsInRace = getRoundLaps(entry.race);
      return lapsInRace && entry.result.lapsLed === lapsInRace;
    });
    const perfectWeekendLeader = highest(career.map((driver) => ({ name: driver.name, total: perfectWeekends.filter((entry) => entry.name === driver.name).length })), 'total');
    const grandSlamLeader = highest(career.map((driver) => ({ name: driver.name, total: grandSlams.filter((entry) => entry.name === driver.name).length })), 'total');
    const dominantWin = allEntries.filter((entry) => entry.result.position === 1 && getRoundLaps(entry.race) > 0).map((entry) => ({ ...entry, percentage: entry.result.lapsLed / getRoundLaps(entry.race) * 100 })).sort((a, b) => b.percentage - a.percentage || b.result.lapsLed - a.result.lapsLed || a.name.localeCompare(b.name))[0];
    const bestLapsLedRate = highest(career.map((driver) => {
      const startsWithLaps = driver.entries.filter((entry) => enhResultHasFinish(entry) && getRoundLaps(entry.race) > 0);
      const eligibleLaps = startsWithLaps.reduce((sum, entry) => sum + getRoundLaps(entry.race), 0);
      return { name: driver.name, rate: eligibleLaps ? startsWithLaps.reduce((sum, entry) => sum + (entry.lapsLed || 0), 0) / eligibleLaps * 100 : 0 };
    }), 'rate');
    const winsFromPole = highest(career.map((driver) => ({ name: driver.name, total: driver.entries.filter((entry) => entry.position === 1 && entry.pole).length })), 'total');
    const outsideTopFiveWins = highest(career.map((driver) => ({ name: driver.name, total: driver.entries.filter((entry) => entry.position === 1 && enhResultHasQualifying(entry) && entry.qualifyingPosition > 5).length })), 'total');
    const positionLeaders = Array.from({ length: 15 }, (_, index) => {
      const positionNumber = index + 1; const leader = highest(career.map((driver) => ({ name: driver.name, total: driver.positionCounts[positionNumber] || 0 })), 'total');
      return leader ? { ...leader, position: positionNumber } : null;
    });
    const qualifyingLeaders = Array.from({ length: 15 }, (_, index) => {
      const positionNumber = index + 1; const leader = highest(career.map((driver) => ({ name: driver.name, total: driver.qualifyingCounts[positionNumber] || 0 })), 'total');
      return leader ? { ...leader, position: positionNumber } : null;
    });
    const seasonStats = scopedSeasons().flatMap((season) => season.drivers.map((driver) => {
      const stats = getStats(getArchiveRounds(season).map(({ index }) => driver.results[index] || {}));
      return { name: driver.name, season: season.name, wins: stats.wins, podiums: stats.podiums, poles: stats.poles, fastestLaps: stats.fastestLaps, lapsLed: stats.lapsLed };
    }));
    const seasonPodiums = highest(seasonStats, 'podiums'); const seasonPoles = highest(seasonStats, 'poles'); const seasonFastestLaps = highest(seasonStats, 'fastestLaps'); const seasonLapsLed = highest(seasonStats, 'lapsLed');
    const championshipLeader = highest(career.map((driver) => ({ name: driver.name, total: scopedSeasons().filter(s=>s.eventType!=='time-trial').filter((season) => getChampionshipFinishingStandings(season)[0]?.name === driver.name).length })), 'total');
    const conversionLeaders = [
      ['poleWin', 'pole-to-win', 'poles'], ['polePodium', 'pole-to-podium', 'poles'], ['top3Win', 'top-three-start-to-win', 'top-three starts'], ['top5Podium', 'top-five-start-to-podium', 'top-five starts'], ['ledWin', 'race-led-to-win', 'races led']
    ].map(([type, label, opportunityLabel]) => {
      const leader = enhConversionRows(type).filter((row) => row.opportunities >= 2).sort((a, b) => b.rate - a.rate || b.converted - a.converted || a.driver.localeCompare(b.driver))[0];
      return leader ? { ...leader, label, opportunityLabel } : null;
    });
    const facts = [
      second ? named(second.name) + ' has finished second ' + second.total + ' times — more than any other driver.' : '',
      wins ? named(wins.name) + ' leads the archive with ' + wins.wins + ' wins.' : '',
      podiums ? named(podiums.name) + ' has reached the podium ' + podiums.podiums + ' times.' : '',
      poles ? named(poles.name) + ' has earned ' + poles.poles + ' pole position' + (poles.poles === 1 ? '' : 's') + '.' : '',
      fastestLaps ? named(fastestLaps.name) + ' owns the most fastest laps with ' + fastestLaps.fastestLaps + '.' : '',
      laps ? named(laps.name) + ' leads the archive with ' + laps.lapsLed + ' laps led.' : '',
      starts ? named(starts.name) + ' has made ' + starts.total + ' GTO starts — the most in series history.' : '',
      points ? named(points.name) + ' has scored ' + number.format(points.points) + ' career points.' : '',
      topFive ? named(topFive.name) + ' has recorded ' + topFive.total + ' top-five finishes.' : '',
      bestAverageFinish ? named(bestAverageFinish.name) + ' owns the best career average finish among drivers with at least five starts: ' + average(bestAverageFinish.avgFinish) + '.' : '',
      bestAverageQualifying ? named(bestAverageQualifying.name) + ' owns the best average qualifying position among drivers with at least five starts: ' + average(bestAverageQualifying.avgQualifying) + '.' : '',
      moves ? named(moves.name) + ' has the best net position change at ' + enhChange(moves.total) + '.' : '',
      biggestMover ? named(biggestMover.name) + ' made the biggest one-race gain: ' + enhChange(biggestMover.change) + ' at ' + enhRoundLabel(biggestMover) + '.' : '',
      mostLapsInRace ? named(mostLapsInRace.name) + ' led ' + mostLapsInRace.result.lapsLed + ' laps in one race at ' + enhRoundLabel(mostLapsInRace) + '.' : '',
      ledRaces ? named(ledRaces.name) + ' has led at least one lap in ' + ledRaces.total + ' races.' : '',
      winStarts ? named(winStarts.name) + ' has won from ' + winStarts.total + ' different starting position' + (winStarts.total === 1 ? '' : 's') + '.' : '',
      winningTracks ? named(winningTracks.name) + ' has won at ' + winningTracks.total + ' different track' + (winningTracks.total === 1 ? '' : 's') + '.' : '',
      lowestStartWin ? named(lowestStartWin.name) + ' won from P' + lowestStartWin.result.qualifyingPosition + ' — the lowest starting position for a GTO win.' : '',
      winStreak ? named(winStreak.name) + ' owns the longest win streak: ' + enhStreakLabel(winStreak.wins) + '.' : '',
      podiumStreak ? named(podiumStreak.name) + ' owns the longest podium streak: ' + enhStreakLabel(podiumStreak.podiums) + '.' : '',
      poleStreak ? named(poleStreak.name) + ' owns the longest pole streak: ' + enhStreakLabel(poleStreak.poles) + '.' : '',
      sameFinish ? named(sameFinish.name) + ' finished P' + sameFinish.sameFinish.position + ' in ' + sameFinish.sameFinish.length + ' consecutive races.' : '',
      commonFinish ? named(commonFinish.name) + ' has finished P' + commonFinish.position + ' ' + commonFinish.total + ' times — their most common finish.' : '',
      seasonWins ? named(seasonWins.name) + ' won ' + seasonWins.total + ' races in ' + escapeHtml(seasonWins.season) + '.' : '',
      commonPodium ? commonPodium.drivers.map(named).join(', ') + ' have shared the podium ' + commonPodium.total + ' time' + (commonPodium.total === 1 ? '' : 's') + '.' : ''
    ];
    return facts.concat(
      fastestStreak ? named(fastestStreak.name) + ' owns the longest fastest-lap streak: ' + enhStreakLabel(fastestStreak.fastest) + '.' : '',
      ledStreak ? named(ledStreak.name) + ' owns the longest streak of races leading a lap: ' + enhStreakLabel(ledStreak.led) + '.' : '',
      topFiveStreak ? named(topFiveStreak.name) + ' owns the longest top-five streak: ' + enhStreakLabel(topFiveStreak.topFive) + '.' : '',
      perfectWeekendLeader ? named(perfectWeekendLeader.name) + ' has ' + perfectWeekendLeader.total + ' Perfect Weekend' + (perfectWeekendLeader.total === 1 ? '' : 's') + ' (pole, win, and fastest lap).' : '',
      grandSlamLeader ? named(grandSlamLeader.name) + ' has ' + grandSlamLeader.total + ' Grand Slam' + (grandSlamLeader.total === 1 ? '' : 's') + ' (pole, win, fastest lap, and every lap led).' : '',
      dominantWin ? named(dominantWin.name) + ' produced the most dominant win by leading ' + dominantWin.percentage.toFixed(1) + '% of the laps at ' + enhRoundLabel(dominantWin) + '.' : '',
      bestLapsLedRate ? named(bestLapsLedRate.name) + ' owns the best career laps-led rate at ' + bestLapsLedRate.rate.toFixed(1) + '%.' : '',
      winsFromPole ? named(winsFromPole.name) + ' has converted pole into ' + winsFromPole.total + ' race win' + (winsFromPole.total === 1 ? '' : 's') + '.' : '',
      outsideTopFiveWins ? named(outsideTopFiveWins.name) + ' has won ' + outsideTopFiveWins.total + ' time' + (outsideTopFiveWins.total === 1 ? '' : 's') + ' from outside the top five.' : '',
      seasonPodiums ? named(seasonPodiums.name) + ' recorded ' + seasonPodiums.podiums + ' podiums in ' + escapeHtml(seasonPodiums.season) + ' - the most in one season.' : '',
      seasonPoles ? named(seasonPoles.name) + ' earned ' + seasonPoles.poles + ' poles in ' + escapeHtml(seasonPoles.season) + ' - the most in one season.' : '',
      seasonFastestLaps ? named(seasonFastestLaps.name) + ' set ' + seasonFastestLaps.fastestLaps + ' fastest laps in ' + escapeHtml(seasonFastestLaps.season) + ' - the most in one season.' : '',
      seasonLapsLed ? named(seasonLapsLed.name) + ' led ' + seasonLapsLed.lapsLed + ' laps in ' + escapeHtml(seasonLapsLed.season) + ' - the most in one season.' : '',
      championshipLeader ? named(championshipLeader.name) + ' has won ' + championshipLeader.total + ' GTO championship' + (championshipLeader.total === 1 ? '' : 's') + '.' : '',
      ...conversionLeaders.map((leader) => leader ? named(leader.driver) + ' has the best ' + leader.label + ' conversion rate at ' + leader.rate.toFixed(1) + '% (' + leader.converted + ' of ' + leader.opportunities + ' ' + leader.opportunityLabel + ').' : ''),
      ...positionLeaders.filter((leader) => leader && leader.position > 1).map((leader) => named(leader.name) + ' has the most P' + leader.position + ' finishes with ' + leader.total + '.'),
      ...qualifyingLeaders.filter((leader) => leader && leader.position > 1).map((leader) => named(leader.name) + ' has the most P' + leader.position + ' qualifying results with ' + leader.total + '.'),
      allRounds.length ? named('Zay Smitty') + ' has ' + allRounds.length + ' Driver of the Day awards in GTO history.' : ''
    ).filter(Boolean);
  }
  function renderDidYouKnow() {
    if (!elements.didYouKnow) return; const facts = enhFacts(); if (!facts.length) return;
    let nextIndex = Math.floor(Math.random() * facts.length);
    if (facts.length > 1 && nextIndex === state.didYouKnowIndex) nextIndex = (nextIndex + 1) % facts.length;
    state.didYouKnowIndex = nextIndex;
    elements.didYouKnow.innerHTML = '<span>Did you know?</span><strong>' + facts[nextIndex] + '</strong><button type="button" data-next-fact aria-label="Show another fact">↻</button>';
  }
  function restartDidYouKnowTimer() {
    if (state.didYouKnowTimer !== null) window.clearInterval(state.didYouKnowTimer);
    state.didYouKnowTimer = window.setInterval(renderDidYouKnow, 9000);
  }
  const powerMetricLabels = {
    finish: 'Finish', qualifying: 'Qualifying', fastestLaps: 'Fastest laps', consistency: 'Consistency',
    lapsLed: 'Laps led', movement: 'Racecraft', overall: 'Overall', rank: 'Rank', name: 'Driver',
    starts: 'Starts', averageRaceOverall: 'Race Average', participationFactor: 'Participation Factor', adjustedAverage: 'Adjusted Average', seasonOverall: 'Season Overall'
  };
  const powerMetricDirections = { finish: 'low', qualifying: 'low', fastestLaps: 'high', consistency: 'low', lapsLed: 'high', movement: 'high' };
  const powerSortDefaults = { rank: 'asc', name: 'asc', starts: 'desc', averageRaceOverall: 'desc', participationFactor: 'desc', adjustedAverage: 'desc', seasonOverall: 'desc', finish: 'desc', qualifying: 'desc', fastestLaps: 'desc', consistency: 'desc', lapsLed: 'desc', movement: 'desc', overall: 'desc' };
  const powerMean = (values) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const powerStandardDeviation = (values) => {
    if (values.length < 2) return null;
    const mean = powerMean(values);
    return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length);
  };
  function normalizePowerMetric(rows, metric, direction, method = 'distance') {
    const values = rows.map((row) => row.metrics[metric]).filter((value) => Number.isFinite(value));
    if (!values.length) { rows.forEach((row) => { row.scores[metric] = null; }); return; }
    const best = direction === 'low' ? Math.min(...values) : Math.max(...values);
    rows.forEach((row) => {
      const value = row.metrics[metric];
      if (!Number.isFinite(value)) { row.scores[metric] = null; return; }
      let score;
      if (method === 'consistency') score = 100 / (1 + Math.max(0, value - best));
      else if (method === 'softened-low') score = 100 / (1 + 0.25 * Math.max(0, value - best));
      else if (direction === 'low') score = best > 0 ? 100 * best / value : (value === 0 ? 100 : 0);
      else score = best > 0 ? 100 * value / best : 0;
      row.scores[metric] = Math.max(0, Math.min(100, score));
    });
  }
  function assignPowerRanks(rows) {
    rows.slice().sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1) || a.name.localeCompare(b.name)).forEach((row, index) => { row.rank = index + 1; });
  }
  function finalizePowerRankings(rows, metrics, weights = {}, directMetrics = ['movement'], normalizationMethods = {}) {
    const directMetricSet = new Set(directMetrics);
    metrics.forEach((metric) => {
      if (directMetricSet.has(metric)) {
        rows.forEach((row) => { row.scores[metric] = Number.isFinite(row.metrics[metric]) ? Math.max(0, Math.min(100, row.metrics[metric])) : null; });
        return;
      }
      normalizePowerMetric(rows, metric, powerMetricDirections[metric], normalizationMethods[metric]);
    });
    rows.forEach((row) => {
      const scored = metrics.filter((metric) => Number.isFinite(row.scores[metric]));
      const totalWeight = scored.reduce((sum, metric) => sum + (weights[metric] ?? 1), 0);
      row.overall = totalWeight ? scored.reduce((sum, metric) => sum + row.scores[metric] * (weights[metric] ?? 1), 0) / totalWeight : null;
    });
    assignPowerRanks(rows);
    return rows;
  }
  function getParticipationFactor(starts, scheduledRaces) {
    return scheduledRaces > 0 ? 0.85 + 0.15 * starts / scheduledRaces : 1;
  }
  function getPowerScheduledRaceCount(season) {
    return season.id === '1' ? getArchiveRounds(season).length : season.races.length;
  }
  function getSeasonRaceAverageRows(season) {
    const rounds = getArchiveRounds(season);
    const scheduledRaces = getPowerScheduledRaceCount(season);
    const raceRankings = new Map(rounds.map((round) => [round.index, new Map(getRacePowerRankings(season, round).map((row) => [row.name, row]))]));
    return season.drivers.map((driver) => {
      const startedRounds = rounds.filter(({ index }) => enhResultHasFinish(driver.results[index]));
      const starts = startedRounds.length;
      const startedScores = startedRounds.map(({ index }) => raceRankings.get(index)?.get(driver.name)?.overall).filter(Number.isFinite);
      const participationFactor = getParticipationFactor(starts, scheduledRaces);
      return {
        name: driver.name,
        starts,
        averageRaceOverall: startedScores.length === starts ? powerMean(startedScores) : null,
        participationFactor,
        adjustedAverage: startedScores.length === starts ? powerMean(startedScores) * participationFactor : null,
        benchmarkEligible: starts >= Math.ceil(scheduledRaces * 0.50),
        benchmarkMinimumStarts: Math.ceil(scheduledRaces * 0.50),
        scores: {}
      };
    }).filter((row) => row.starts >= 3 && Number.isFinite(row.averageRaceOverall) && Number.isFinite(row.adjustedAverage));
  }
  function getHistoricalPowerBenchmark() {
    const eligibleRows = seasons.flatMap((season) => getSeasonRaceAverageRows(season).map((row) => ({ ...row, season }))).filter((row) => row.benchmarkEligible);
    if (!eligibleRows.length) return null;
    return eligibleRows.reduce((best, row) => row.adjustedAverage > best.adjustedAverage ? row : best);
  }
  function assignSeasonPowerRanks(rows) {
    rows.slice().sort((a, b) => b.adjustedAverage - a.adjustedAverage || a.name.localeCompare(b.name)).forEach((row, index) => { row.rank = index + 1; });
  }
  function getSeasonPowerRankings(season) {
    const benchmark = getHistoricalPowerBenchmark();
    const benchmarkAverage = benchmark?.adjustedAverage;
    const denominator = Number.isFinite(benchmarkAverage) ? benchmarkAverage - 15 : null;
    const rows = getSeasonRaceAverageRows(season).map((row) => {
      const scaled = denominator > 0 ? 50 + 50 * ((row.adjustedAverage - 15) / denominator) : (row.adjustedAverage === benchmarkAverage ? 100 : 50);
      row.overall = row.adjustedAverage === benchmarkAverage ? 100 : Math.max(0, Math.min(100, scaled));
      row.isBenchmark = Boolean(benchmark && row.name === benchmark.name && season.id === benchmark.season.id);
      return row;
    });
    assignSeasonPowerRanks(rows);
    return rows;
  }
  function getRacePowerRankings(season, round, {includeFastestLap=true}={}) {
    if (!round) return [];
    const starterCount = season.drivers.filter((driver) => enhResultHasFinish(driver.results[round.index])).length;
    const scheduledLaps = round.race.lapDataKnown===false?null:getRoundLaps(round.race);
    includeFastestLap=includeFastestLap&&round.race.fastestLapKnown!==false&&round.race.eventType!=='time-trial';
    const rows = season.drivers.map((driver) => {
      const result = driver.results[round.index] || {};
      return {
        name: driver.name,
        metrics: {
          finish: enhResultHasFinish(result) ? result.position : null, qualifying: enhResultHasQualifying(result) ? result.qualifyingPosition : null,
          fastestLaps: includeFastestLap ? (result.fastestLap ? 100 : 0) : null,
          lapsLed: scheduledLaps ? Math.max(0, Math.min(100, (result.lapsLed || 0) / scheduledLaps * 100)) : null,
          movement: enhRacecraftScore(result, starterCount)
        },
        scores: {}
      };
    }).filter((row) => row.metrics.finish !== null || row.metrics.qualifying !== null);
    const metrics = ['finish','qualifying','lapsLed','movement'];
    if(includeFastestLap) metrics.splice(2,0,'fastestLaps');
    const rankings = finalizePowerRankings(rows, metrics, { finish: 0.45, qualifying: 0.15, lapsLed: 0.20, movement: 0.15, fastestLaps: 0.05 }, ['movement', 'fastestLaps'], { finish: 'softened-low', qualifying: 'softened-low' });
    rankings.forEach((row) => {
      if (['finish', 'qualifying', 'lapsLed', 'movement', 'fastestLaps'].every((metric) => row.scores[metric] === 100)) row.overall = 100;
    });
    assignPowerRanks(rankings);
    return rankings;
  }
  function powerScore(value) { return Number.isFinite(value) ? value.toFixed(1) : '—'; }
  function powerSortHeader(metric, mode) {
    const sortKey = mode === 'season' ? state.powerSeasonSortKey : state.powerRaceSortKey;
    const sortDirection = mode === 'season' ? state.powerSeasonSortDirection : state.powerRaceSortDirection;
    const active = sortKey === metric;
    return '<th><button class="sort-button" type="button" data-power-sort-mode="' + mode + '" data-power-sort-key="' + metric + '" aria-pressed="' + active + '">' + powerMetricLabels[metric] + ' <span class="sort-icon" aria-hidden="true">' + (active ? (sortDirection === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
  }
  function sortPowerRankings(rows, mode) {
    const key = mode === 'season' ? state.powerSeasonSortKey : state.powerRaceSortKey;
    const direction = mode === 'season' ? state.powerSeasonSortDirection : state.powerRaceSortDirection;
    const value = (row) => key === 'name' ? row.name : key === 'rank' ? row.rank : key === 'overall' || key === 'seasonOverall' ? row.overall : key === 'starts' || key === 'averageRaceOverall' || key === 'participationFactor' || key === 'adjustedAverage' ? row[key] : row.scores[key];
    return rows.slice().sort((a, b) => {
      const aValue = value(a); const bValue = value(b);
      if (!Number.isFinite(aValue) && typeof aValue !== 'string') return !Number.isFinite(bValue) && typeof bValue !== 'string' ? a.name.localeCompare(b.name) : 1;
      if (!Number.isFinite(bValue) && typeof bValue !== 'string') return -1;
      return (typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue) * (direction === 'asc' ? 1 : -1) || a.rank - b.rank || a.name.localeCompare(b.name);
    });
  }
  function renderPowerRankings() {
    if (!elements.powerRankingsContent) return;
    const season = getSeason(); const rounds = getArchiveRounds(season);
    if (!state.powerRankingsMode) state.powerRankingsMode = 'season';
    const mode = state.powerRankingsMode;
    const round = rounds[state.roundIndex];
    const metrics = mode === 'season' ? ['seasonOverall', 'averageRaceOverall', 'participationFactor', 'adjustedAverage', 'starts'] : ['overall', 'finish', 'qualifying', 'lapsLed', 'movement', 'fastestLaps'];
    const rankings = mode === 'season' ? getSeasonPowerRankings(season) : getRacePowerRankings(season, round);
    const rows = sortPowerRankings(rankings, mode);
    const roundPicker = mode === 'race' ? '<label class="round-picker power-round-picker"><span>Choose round</span><select data-power-round-select>' + rounds.map(({ race }, index) => '<option value="' + index + '"' + (index === state.roundIndex ? ' selected' : '') + '>Round ' + (index + 1) + ' — ' + escapeHtml(race.name || 'TBC') + '</option>').join('') + '</select></label>' : '';
    const heading = mode === 'season' ? escapeHtml(season.name) + ' power rankings' : escapeHtml(season.name) + ' — Round ' + (state.roundIndex + 1) + ' power rankings';
    const benchmark = mode === 'season' ? getHistoricalPowerBenchmark() : null;
    const note = mode === 'season'
      ? 'Season Power Rankings are based on each driver’s average Individual Race Power Ranking score. A moderate participation adjustment rewards drivers who completed more of the season without treating missed races as zero. Season Overall ratings are scaled against the greatest eligible adjusted season in league history, which is rated 100.0.'
      : 'Individual Race Overall weights: Finish 45%, Qualifying 15%, Laps Led 20%, Racecraft 15%, and Fastest Lap 5%. Racecraft measures a driver’s racecraft by rewarding meaningful overtakes and successful defense of track position. Passing near the front is worth more than passing near the back, and drivers who qualify near the front are rewarded for successfully defending those positions. Finish and qualifying use softened distance from the best position; Laps Led compares each driver’s scheduled-lap percentage with the best in the race, Fastest Lap is 100.0 or 0.0, and a true Grand Slam scores 100.0 overall.';
    const detail = mode === 'season'
      ? '<details class="power-ranking-details"><summary>How season ratings are calculated</summary><p>Each completed start uses the Individual Race Overall: Finish 45%, Qualifying 15%, Laps Led 20%, Racecraft 15%, and Fastest Lap 5%. Race Average = the sum of those race scores ÷ starts; missed races are not entered as zero.</p><p>Participation Factor = 0.85 + 0.15 × (starts ÷ scheduled races). Adjusted Average = Race Average × Participation Factor.</p><p>Season Overall = 50 + 50 × ((Adjusted Average − 15) ÷ (best eligible Adjusted Average ever − 15)). The best eligible adjusted season is 100.0. A driver needs starts in at least half of scheduled races to establish that benchmark; this season requires ' + Math.ceil(getPowerScheduledRaceCount(season) * 0.50) + ' starts.' + (benchmark ? ' The current benchmark is ' + driverLabel(benchmark.name) + ' in ' + escapeHtml(benchmark.season.name) + ' at an Adjusted Average of ' + powerScore(benchmark.adjustedAverage) + '.' : '') + '</p><p>† means the driver is listed with at least three starts but has too few starts to establish the all-time benchmark.</p></details>'
      : '';
    const benchmarkLegend = mode === 'season' && rankings.some(row => !row.benchmarkEligible)
      ? '<p class="power-benchmark-legend"><strong>†</strong> Ranked normally, but fewer than ' + Math.ceil(getPowerScheduledRaceCount(season) * 0.50) + ' starts this season means this season rating cannot establish the all-time 100.0 benchmark. Career rankings are unaffected.</p>'
      : '';
    const cell = (row, metric) => {
      if (metric === 'rank') return String(row.rank).padStart(2, '0');
      if (metric === 'name') return driverLink(row.name, 'record-driver-link') + (mode === 'season' && !row.benchmarkEligible ? ' <sup title="This season rating cannot establish the all-time benchmark" aria-label="This season rating cannot establish the all-time benchmark">†</sup>' : '');
      if (metric === 'starts') return String(row.starts);
      if (metric === 'averageRaceOverall') return powerScore(row.averageRaceOverall);
      if (metric === 'participationFactor') return Number.isFinite(row.participationFactor) ? row.participationFactor.toFixed(3) : '—';
      if (metric === 'adjustedAverage') return powerScore(row.adjustedAverage);
      return powerScore(metric === 'overall' || metric === 'seasonOverall' ? row.overall : row.scores[metric]);
    };
    elements.powerRankingsContent.innerHTML = '<div class="power-rankings-controls"><div class="segmented-controls" aria-label="Power rankings view"><button type="button" data-power-rankings-mode="season" aria-pressed="' + (mode === 'season') + '">Season power rankings</button><button type="button" data-power-rankings-mode="race" aria-pressed="' + (mode === 'race') + '">Individual race power rankings</button></div>' + roundPicker + '</div><section class="power-ranking-panel"><div class="panel-title"><div><p class="eyebrow">Performance index</p><h3>' + heading + '</h3></div><p>' + note + '</p></div>' + detail + '<div class="table-shell power-rankings-table-shell"><table class="profile-table power-rankings-table"><thead><tr>' + ['rank', 'name', ...metrics].map((metric) => powerSortHeader(metric, mode)).join('') + '</tr></thead><tbody>' + (rows.map((row) => '<tr>' + ['rank', 'name', ...metrics].map((metric) => '<td class="' + (metric === 'overall' || metric === 'seasonOverall' ? 'power-overall' : '') + '">' + cell(row, metric) + '</td>').join('') + '</tr>').join('') || '<tr><td colspan="' + (metrics.length + 2) + '">No completed results are available for this view.</td></tr>') + '</tbody></table></div>' + benchmarkLegend + '</section>';
  }
  function renderSeason() {
    const season = getSeason(); const standings = calculateStandings(season, { applyChampionshipPointDrops: getStandingsUsePointDrops(season), applyChampionshipBonusPoints: true });
    document.getElementById('standings-title').textContent=season.aggregate?'Combined standings':season.eventType==='time-trial'?'Time Trial standings':'Championship standings';
    renderTabs(); renderStandingsViewControls(); renderOverview(standings); renderStandings(standings); renderConstructorsStandings(); renderPowerRankings(); renderCarClassStats(); renderSchedule(); renderRoundPicker(); renderRoundResults(); renderComparison(); renderTrackHistory(); renderDidYouKnow();
  }
  function legacyOpenDriverV2(name, scroll) {
    const driver = getCareerDriver(name);
    if (!driver) {
      state.selectedDriver = getCareerDrivers()[0]?.name || null;
      state.profileTab = 'overview';
      renderProfileSelector();
      renderDriverProfile();
      return false;
    }
    const changedDriver = normalizeDriverName(state.selectedDriver) !== normalizeDriverName(driver.name);
    state.selectedDriver = driver.name;
    // A profile view belongs to the driver that opened it. Starting a newly
    // selected driver on Overview prevents a stale tab/filter state from a
    // previous profile from attempting to render against a different record.
    if (changedDriver) state.profileTab = 'overview';
    state.profileRaceSeason = driver.seasons.slice().sort((a, b) => b.seasonIndex - a.seasonIndex)[0]?.season.id || 'all';
    renderProfileSelector(); renderDriverProfile();
    if (scroll !== false) previewGo('driver-profile');
    return true;
  }
  function setupEnhancedArchive() {
    Object.assign(state, {
      progressionMode: 'all', progressionSelected: new Set(), profileTab: 'overview', profileRaceSeason: null,
      profileTrackSortKey: 'track', profileTrackSortDirection: 'asc', compareSeason: 'all', extraSorts: {}, specialRecordFilter: 'all', didYouKnowIndex: null, didYouKnowTimer: null,
      roundSortKey: 'position', roundSortDirection: 'asc', standingsMode: 'drops', powerRankingsMode: 'season',
      powerSeasonSortKey: 'adjustedAverage', powerSeasonSortDirection: 'desc', powerRaceSortKey: 'overall', powerRaceSortDirection: 'desc',
      constructorsSortKey: 'position', constructorsSortDirection: 'asc', constructorProfileSortKey: 'championshipPosition', constructorProfileSortDirection: 'asc',
      teamResultsSortKey: 'constructorsPoints', teamResultsSortDirection: 'desc'
    });
    Object.assign(elements, {
      progressionControls: document.querySelector('#progression-controls'), progressionChart: document.querySelector('#progression-chart'),
      didYouKnow: document.querySelector('#did-you-know'), comparisonControls: document.querySelector('#comparison-controls'),
      comparisonContent: document.querySelector('#comparison-content'), trackHistoryControls: document.querySelector('#track-history-controls'),
      trackHistoryContent: document.querySelector('#track-history-content'), backToTop: document.querySelector('#back-to-top'),
      powerRankingsContent: document.querySelector('#power-rankings-content')
    });
    elements.constructorsContent?.addEventListener('click', (event) => {
      const standingsSort = event.target.closest('[data-constructor-sort-key]');
      const profileSort = event.target.closest('[data-constructor-profile-sort-key]');
      if (standingsSort) {
        const key = standingsSort.dataset.constructorSortKey;
        if (state.constructorsSortKey === key) state.constructorsSortDirection = state.constructorsSortDirection === 'asc' ? 'desc' : 'asc'; else { state.constructorsSortKey = key; state.constructorsSortDirection = constructorsSortDefaults[key] || 'desc'; }
        renderConstructorsStandings();
        return;
      }
      if (profileSort) {
        const key = profileSort.dataset.constructorProfileSortKey;
        if (state.constructorProfileSortKey === key) state.constructorProfileSortDirection = state.constructorProfileSortDirection === 'asc' ? 'desc' : 'asc'; else { state.constructorProfileSortKey = key; state.constructorProfileSortDirection = constructorProfileSortDefaults[key] || 'desc'; }
        renderConstructorsStandings();
        return;
      }
      if (event.target.closest('[data-constructors-back]')) {
        state.selectedConstructorTeam = '';
        renderConstructorsStandings();
        document.querySelector('#constructors-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const team = event.target.closest('[data-constructor-team]');
      if (!team) return;
      state.selectedConstructorTeam = team.dataset.constructorTeam;
      renderConstructorsStandings();
      document.querySelector('#constructors-profile')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    elements.progressionControls?.addEventListener('click', (event) => {
      const mode = event.target.closest('[data-progression-mode]'); const driver = event.target.closest('[data-progression-driver]');
      const metric = event.target.closest('[data-driver-progression-metric]');
      if (metric) {
        state.driverProgressionMetric = metric.dataset.driverProgressionMetric;
        enhRenderProgression();
        elements.progressionControls.querySelector('[data-driver-progression-metric][aria-pressed="true"]')?.focus({ preventScroll: true });
        return;
      }
      if (mode) state.progressionMode = mode.dataset.progressionMode;
      if (driver) { state.progressionMode = 'select'; const name = driver.dataset.progressionDriver; state.progressionSelected.has(name) ? state.progressionSelected.delete(name) : state.progressionSelected.add(name); }
      if (mode || driver) enhRenderProgression();
    });
    elements.roundResults.addEventListener('click', (event) => {
      const teamButton = event.target.closest('[data-team-results-sort-key]');
      if (teamButton) {
        const key = teamButton.dataset.teamResultsSortKey;
        if (state.teamResultsSortKey === key) state.teamResultsSortDirection = state.teamResultsSortDirection === 'asc' ? 'desc' : 'asc'; else { state.teamResultsSortKey = key; state.teamResultsSortDirection = teamRoundSortDefaults[key] || 'desc'; }
        renderRoundResults();
        return;
      }
      const button = event.target.closest('[data-round-sort-key]'); if (!button) return; const key = button.dataset.roundSortKey;
      if (state.roundSortKey === key) state.roundSortDirection = state.roundSortDirection === 'asc' ? 'desc' : 'asc'; else { state.roundSortKey = key; state.roundSortDirection = enhRoundSortDefaults[key] || 'desc'; }
      renderRoundResults();
    });
    elements.powerRankingsContent?.addEventListener('click', (event) => {
      const view = event.target.closest('[data-power-rankings-mode]'); const sort = event.target.closest('[data-power-sort-key]');
      if (view) { state.powerRankingsMode = view.dataset.powerRankingsMode; renderPowerRankings(); return; }
      if (!sort) return;
      const mode = sort.dataset.powerSortMode; const key = sort.dataset.powerSortKey;
      const keyName = mode === 'season' ? 'powerSeasonSortKey' : 'powerRaceSortKey'; const directionName = mode === 'season' ? 'powerSeasonSortDirection' : 'powerRaceSortDirection';
      if (state[keyName] === key) state[directionName] = state[directionName] === 'asc' ? 'desc' : 'asc'; else { state[keyName] = key; state[directionName] = powerSortDefaults[key] || 'desc'; }
      renderPowerRankings();
    });
    elements.powerRankingsContent?.addEventListener('change', (event) => {
      if (!event.target.matches('[data-power-round-select]')) return;
      state.roundIndex = Number(event.target.value); renderRoundPicker(); renderRoundResults(); renderPowerRankings();
    });
    elements.driverProfile.addEventListener('change', (event) => {
      if (event.target.matches('[data-profile-race-season]')) { state.profileRaceSeason = event.target.value; renderDriverProfile(); }
    });
    elements.driverProfile.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-profile-tab]'); if (tab) { state.profileTab = tab.dataset.profileTab; renderDriverProfile(); }
    });
    elements.driverProfile.addEventListener('click', (event) => {
      const race = event.target.closest('[data-profile-race-season-index]');
      if (race) {
        selectPreviewSeason(Number(race.dataset.profileRaceSeasonIndex));
        const archiveRoundIndex = getArchiveRounds(getSeason()).findIndex(({ index }) => index === Number(race.dataset.profileRaceRoundIndex));
        if (archiveRoundIndex < 0) return;
        state.roundIndex = archiveRoundIndex; renderSeason();
        previewGo('results');
        return;
      }
      const track = event.target.closest('[data-profile-track]');
      if (!track) return;
      openTrackDetails(track.dataset.profileTrack);
    });
    elements.records.addEventListener('click', (event) => {
      const winnerStart = event.target.closest('[data-winner-start]');
      if (winnerStart) { state.winnerStartFilter = Number(winnerStart.dataset.winnerStart); renderRecords(); return; }
      const button = event.target.closest('[data-extra-sort-scope]'); if (!button) return; const scope = button.dataset.extraSortScope; const key = button.dataset.extraSortKey; const current = state.extraSorts[scope];
      const isMatrix = scope.startsWith('position-matrix-'), isLeaderboard = scope.startsWith('position-leaderboard-');
      const recordDefault = state.recordType === 'special' && button.closest('thead')?.querySelector('[aria-pressed="true"][data-record-sort-direction]');
      const prior = current || (isMatrix ? { key: '1', direction: 'desc' } : isLeaderboard ? { key: 'rank', direction: 'asc' } : recordDefault ? { key: recordDefault.dataset.extraSortKey, direction: recordDefault.dataset.recordSortDirection } : null);
      const ascending = (state.recordType === 'special' && button.dataset.recordSortDirection === 'asc') || ((isMatrix || isLeaderboard) && key === 'driver') || (isLeaderboard && key === 'rank');
      state.extraSorts[scope] = prior && prior.key === key ? { key, direction: prior.direction === 'asc' ? 'desc' : 'asc' } : { key, direction: ascending ? 'asc' : 'desc' };
      const shell = (isMatrix || isLeaderboard) ? button.closest('.table-shell') : null;
      const scrollLeft = shell?.scrollLeft;
      renderRecords();
      if (scrollLeft !== undefined) {
        const nextButton = elements.records.querySelector(`[data-extra-sort-scope="${scope}"][data-extra-sort-key="${key}"]`);
        if (nextButton) {
          nextButton.closest('.table-shell').scrollLeft = scrollLeft;
          nextButton.focus({ preventScroll: true });
        }
      }
    });
    elements.records.addEventListener('change', (event) => {
      if (!event.target.matches('[data-special-record-filter]')) return;
      state.specialRecordFilter = event.target.value; renderRecords();
    });
    elements.comparisonControls.addEventListener('change', (event) => {
      if (event.target.matches('[data-comparison-driver="a"]')) state.compareDriverA = event.target.value;
      if (event.target.matches('[data-comparison-driver="b"]')) state.compareDriverB = event.target.value;
      if (event.target.matches('[data-comparison-season]')) state.compareSeason = event.target.value;
      renderComparison();
    });
    elements.trackHistoryControls.addEventListener('change', (event) => { if (event.target.matches('[data-track-select]')) { state.trackDetailExplicit=true; state.selectedTrack = event.target.value; renderTrackHistory(); previewSave('track-history',true); elements.trackHistoryControls.querySelector('select')?.focus({preventScroll:true}); } });
    elements.trackHistoryContent.addEventListener('click', (event) => {
      const sort = event.target.closest('[data-track-sort-key]');
      if (sort) { const key = sort.dataset.trackSortKey; if (state.trackSortKey === key) state.trackSortDirection = state.trackSortDirection === 'asc' ? 'desc' : 'asc'; else { state.trackSortKey = key; state.trackSortDirection = trackSortDefaults[key]; } renderTrackHistory(); return; }
    });
    elements.trackHistoryContent.addEventListener('change', (event) => {
      if (!event.target.matches('[data-track-archive-season]')) return;
      state.trackArchiveSeason = event.target.value;
      const results = elements.trackHistoryContent.querySelector('#track-archive-results');
      results.innerHTML = renderInlineTrackRounds(enhTrackRows(state.selectedTrack), state.trackArchiveSeason);
      enhDecorateCrownJewelNames(results);
    });
    elements.didYouKnow.addEventListener('click', (event) => { if (event.target.closest('[data-next-fact]')) { renderDidYouKnow(); restartDidYouKnowTimer(); } });
    const backButton = elements.backToTop;
    if (backButton) {
      const updateBackButton = () => backButton.classList.toggle('is-visible', window.scrollY > 560);
      window.addEventListener('scroll', updateBackButton, { passive: true }); updateBackButton();
      backButton.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }
    restartDidYouKnowTimer();
  }
  function enhProfileChartSvg(driver, entries) {
    const complete = entries.filter((entry) => enhResultHasFinish(entry)).slice().sort((a, b) => a.seasonIndex - b.seasonIndex || a.roundIndex - b.roundIndex);
    if (!complete.length) return '<p class="no-profile">No classified finishes are available for this chart.</p>';
    const width = 900; const height = 360; const margin = { top: 28, right: 28, bottom: 62, left: 66 };
    const maxPosition = Math.max(15, ...complete.map((entry) => entry.position));
    const plotWidth = width - margin.left - margin.right; const plotHeight = height - margin.top - margin.bottom;
    const lineX = (index) => margin.left + (complete.length < 2 ? plotWidth / 2 : index / (complete.length - 1) * plotWidth);
    const lineY = (value) => margin.top + (value - 1) / Math.max(maxPosition - 1, 1) * plotHeight;
    const points = complete.map((entry, index) => ({ x: lineX(index), y: lineY(entry.position) }));
    const yGrid = Array.from({ length: maxPosition }, (_, index) => '<line class="chart-grid" x1="' + margin.left + '" x2="' + (width - margin.right) + '" y1="' + lineY(index + 1) + '" y2="' + lineY(index + 1) + '"></line><text class="chart-axis" x="' + (margin.left - 10) + '" y="' + (lineY(index + 1) + 4) + '" text-anchor="end">P' + (index + 1) + '</text>').join('');
    const labelEvery = Math.max(1, Math.ceil(complete.length / 10));
    const xLabels = points.map((point, index) => (index === 0 || index === points.length - 1 || index % labelEvery === 0) ? '<text class="chart-axis" x="' + point.x + '" y="' + (height - margin.bottom + 22) + '" text-anchor="middle">' + (index + 1) + '</text>' : '').join('');
    return '<div class="profile-charts"><article><h4>Finishing-position trend</h4><p>Each point is a classified series start. P1 is at the top.</p><div class="chart-scroll"><svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Finishing position by race number"><line class="chart-axis-line" x1="' + margin.left + '" x2="' + (width - margin.right) + '" y1="' + (height - margin.bottom) + '" y2="' + (height - margin.bottom) + '"></line><line class="chart-axis-line" x1="' + margin.left + '" x2="' + margin.left + '" y1="' + margin.top + '" y2="' + (height - margin.bottom) + '"></line>' + yGrid + xLabels + '<path class="progression-line" stroke="' + enhColor(driver.name) + '" d="' + enhSvgLine(points) + '"></path>' + points.map((point, index) => '<circle cx="' + point.x + '" cy="' + point.y + '" r="4" fill="' + enhColor(driver.name) + '"><title>' + escapeHtml(enhRoundLabel(complete[index]) + ': P' + complete[index].position) + '</title></circle>').join('') + '<text class="chart-axis" x="' + (margin.left + plotWidth / 2) + '" y="' + (height - 12) + '" text-anchor="middle">Race number in series</text><text class="chart-axis" transform="translate(16 ' + (margin.top + plotHeight / 2) + ') rotate(-90)" text-anchor="middle">Finishing position</text></svg></div></article></div>';
  }
  function renderRoundResults() {
    const sourceSeason = getSeason();
    const selected = getScheduleRounds(sourceSeason)[state.roundIndex];
    if (sourceSeason.scheduleOnly && !sourceSeason.drivers.some((driver) => enhResultHasFinish(driver.results[selected?.index]))) {
      const round = sourceSeason.races[state.roundIndex];
      if (!round) { elements.roundResults.innerHTML = '<p class="no-results">No round is selected.</p>'; return; }
      elements.roundResults.innerHTML = '<div class="round-results-header"><div><p class="round-label">' + escapeHtml(sourceSeason.name) + ' — Round ' + (state.roundIndex + 1) + ' · ' + escapeHtml(round.label || 'Race details unavailable') + '</p><h3>' + escapeHtml(round.name || 'TBC') + '</h3></div><p>Schedule only</p></div><p class="no-results">Results will appear after this round has been recorded.</p>';
      return;
    }
    const round = selected;
    if (!round) { elements.roundResults.innerHTML = '<p class="no-results">No round is selected.</p>'; return; }
    if(round.race.eventType==='time-trial'){
      const season=round.race.originalSeasonId?seasons.find(s=>s.id===round.race.originalSeasonId):sourceSeason;
      const index=round.race.originalRoundIndex??round.index;
      elements.roundResults.innerHTML=renderInlineTrackRounds([{season,seasonIndex:seasons.indexOf(season),race:season.races[index],roundIndex:index}],'all');return;
    }
    const classifiedRows = sourceSeason.drivers.map((driver) => {
      const result = driver.results[round.index] || {};
      return { name: driver.name, result: (sourceSeason.scoring||sourceSeason.aggregate) ? { ...result, points: raceChampionshipPoints({ ...result, roundIndex: round.index }, sourceSeason) } : result };
    })
      .filter((entry) => enhResultHasFinish(entry.result) || enhResultHasQualifying(entry.result))
      .sort((a, b) => (a.result.position || 999) - (b.result.position || 999) || (a.result.qualifyingPosition || 999) - (b.result.qualifyingPosition || 999) || a.name.localeCompare(b.name));
    const powerByDriver = new Map(getRacePowerRankings(sourceSeason, round).map((driver) => [driver.name, driver]));
    const sortedRows = enhSortRoundRows(classifiedRows, powerByDriver);
    const hasZayResult = classifiedRows.some((entry) => entry.name === 'Zay Smitty');
    const rows = hasZayResult || sourceSeason.historical || sourceSeason.aggregate ? sortedRows : sortedRows.concat({ name: 'Zay Smitty', result: { position: null, qualifyingPosition: null, points: 0, lapsLed: 0, pole: false, fastestLap: false }, dotdOnly: true });
    const indicators = (entry) => (entry.result.pole ? '<span class="result-badge pole-badge">Pole</span>' : '') + (entry.result.fastestLap ? '<span class="result-badge fl-badge">FL</span>' : '') + (hasInversion({ ...entry.result, roundIndex: round.index }, sourceSeason) ? '<span class="result-badge invert-badge">(Invert)</span>' : '') + (entry.name === 'Zay Smitty' ? '<span class="result-badge dotd-badge">DOTD</span>' : '');
    const sortControl = (label, key) => '<button class="sort-button" type="button" data-round-sort-key="' + key + '" aria-pressed="' + (state.roundSortKey === key) + '">' + label + ' <span class="sort-icon" aria-hidden="true">' + (state.roundSortKey === key ? (state.roundSortDirection === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button>';
    const sortControls = '<div class="result-sort-controls" aria-label="Sort race results"><span>Sort results</span><div>' + sortControl('Finish', 'position') + sortControl('Driver', 'name') + sortControl('Qualifying', 'qualifyingPosition') + sortControl('Laps led', 'lapsLed') + sortControl('Points', 'points') + sortControl('Power', 'powerRanking') + '</div></div>';
    const showTimes = classifiedRows.some(({ result }) => result.raceTimeGap);
    const timing = (result) => {
      if (!showTimes) return '';
      const value = result.raceTimeGap;
      const label = result.position === 1 ? 'Race time' : 'Gap to leader';
      return '<small class="result-indicators">' + label + ': ' + escapeHtml(value ?? '—') + '</small>';
    };
    const cards = rows.map((entry) => '<div class="result-row"><span class="result-position">' + position(entry.result.position) + '</span><div class="result-name">' + driverLink(entry.name, 'result-driver-link') + '<span class="result-indicators">' + indicators(entry) + '</span>' + timing(entry.result) + '</div><span class="result-qualifying">' + position(entry.result.qualifyingPosition) + '<small>Qualifying</small></span><span class="result-laps-led">' + (entry.result.lapsLed || '—') + '<span>Laps led</span></span><span class="result-points">' + (entry.dotdOnly ? '0' : (entry.result.points ?? '—')) + '<span>Points</span></span><span class="result-power-ranking">' + (entry.dotdOnly ? '—' : powerScore(powerByDriver.get(entry.name)?.overall)) + '<span>Power</span></span></div>').join('');
    elements.roundResults.innerHTML = '<div class="round-results-header"><div><p class="round-label">' + escapeHtml(sourceSeason.name) + ' — Round ' + (state.roundIndex + 1) + ' · ' + escapeHtml(round.race.label || 'Race details unavailable') + '</p><h3>' + escapeHtml(round.race.name || 'TBC') + '</h3>' + renderRaceReplayLinks(sourceSeason, round.index) + '</div><p>' + classifiedRows.length + ' driver result' + (classifiedRows.length === 1 ? '' : 's') + '</p></div>' + (round.race.fastestLapKnown===false ? '<p class="round-result-note">Fastest lap: Not tracked</p>' : '') + sortControls + '<div class="results-list">' + (cards || '<p class="no-results">No classified result recorded.</p>') + '</div>' + renderTeamRoundResults(sourceSeason, round);
  }
  function enhExtraTable(scope, title, note, columns, rows, limit) {
    if (scope === 'allRaceMoves' || scope === 'winnerStartDistribution') return '';
    const orderedColumns = columns.slice(); const seasonIndex = orderedColumns.findIndex((column) => column.key === 'season');
    if (seasonIndex >= 0 && seasonIndex !== orderedColumns.length - 1) orderedColumns.push(orderedColumns.splice(seasonIndex, 1)[0]);
    const defaultColumn = orderedColumns.find((column) => column.defaultSort) || orderedColumns[0];
    const sorted = enhExtraSortRows(scope, rows, orderedColumns); const displayed = limit ? sorted.slice(0, limit) : sorted;
    const sort = state.extraSorts[scope] || { key: defaultColumn.key, direction: defaultColumn.direction || 'desc' };
    const header = (column) => '<th><button class="sort-button" type="button" data-extra-sort-scope="' + scope + '" data-extra-sort-key="' + column.key + '" data-record-sort-direction="' + (column.direction || 'desc') + '" aria-pressed="' + (sort.key === column.key) + '">' + column.label + ' <span class="sort-icon" aria-hidden="true">' + (sort.key === column.key ? (sort.direction === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
    const cell = (row, column) => column.render ? column.render(row) : escapeHtml(row[column.key] === null || row[column.key] === undefined ? '—' : row[column.key]);
    return '<section class="record-panel"><div class="panel-title"><div><p class="eyebrow">Series record</p><h3>' + title + '</h3></div><p>' + note + '</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + orderedColumns.map(header).join('') + '</tr></thead><tbody>' + (displayed.map((row) => '<tr>' + orderedColumns.map((column) => '<td>' + cell(row, column) + '</td>').join('') + '</tr>').join('') || '<tr><td colspan="' + orderedColumns.length + '">No records are available.</td></tr>') + '</tbody></table></div></section>';
  }
  function enhWinnerStartChart(winningEntries) {
    const distribution = [...winningEntries.reduce((map, entry) => map.set(entry.result.qualifyingPosition, (map.get(entry.result.qualifyingPosition) || 0) + 1), new Map()).entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    if (state.winnerStartFilter === undefined) state.winnerStartFilter = distribution[0]?.[0] || null;
    const maximum = Math.max(...distribution.map(([, count]) => count), 1);
    const selected = winningEntries.filter((entry) => entry.result.qualifyingPosition === state.winnerStartFilter);
    return '<section class="record-panel"><div class="panel-title"><div><p class="eyebrow">Winner analysis</p><h3>Race winner starting-position distribution</h3></div><p>Select a starting position to see every win from that grid spot.</p></div><div class="winner-start-chart">' + distribution.map(([start, wins]) => '<button type="button" data-winner-start="' + start + '" aria-pressed="' + (start === state.winnerStartFilter) + '"><span>P' + start + '</span><i><b style="width:' + (wins / maximum * 100) + '%"></b></i><strong>' + wins + '</strong></button>').join('') + '</div><div class="mini-table-shell"><table class="profile-table"><thead><tr><th>Driver</th><th>Round</th><th>Event</th><th>Finish</th><th>Season</th></tr></thead><tbody>' + selected.map((entry) => '<tr><td>' + driverLink(entry.name, 'record-driver-link') + '</td><td>R' + (entry.roundIndex + 1) + '</td><td>' + escapeHtml(entry.race.name) + '</td><td>P1</td><td>' + escapeHtml(entry.season.name) + '</td></tr>').join('') + '</tbody></table></div></section>';
  }
  const renderSpecialRecordsBase = renderSpecialRecords;
  renderSpecialRecords = function renderSpecialRecordsClean() {
    renderSpecialRecordsBase();
    const dotdCard = elements.records.querySelector('.joke-record');
    dotdCard?.classList.remove('joke-record');
    dotdCard?.querySelector('p')?.remove();
    const recordItems = [...elements.records.querySelectorAll('.special-record-card, .record-panel')].map((item) => ({
      item, title: item.querySelector('h3')?.textContent.trim()
    })).filter((record) => record.title);
    const titles = [...new Set(recordItems.map((record) => record.title))];
    if (!titles.includes(state.specialRecordFilter)) state.specialRecordFilter = 'all';
    recordItems.forEach((record) => { record.item.hidden = state.specialRecordFilter !== 'all' && record.title !== state.specialRecordFilter; });
    const cardGroup = elements.records.querySelector('.special-records');
    if (cardGroup) cardGroup.hidden = state.specialRecordFilter !== 'all' && !recordItems.some((record) => record.item.classList.contains('special-record-card') && record.title === state.specialRecordFilter);
    elements.records.insertAdjacentHTML('afterbegin', '<div class="track-history-controls special-record-filter"><label class="track-picker">Choose record<select data-special-record-filter><option value="all"' + (state.specialRecordFilter === 'all' ? ' selected' : '') + '>All records</option>' + titles.map((title) => '<option value="' + escapeHtml(title) + '"' + (title === state.specialRecordFilter ? ' selected' : '') + '>' + escapeHtml(title) + '</option>').join('') + '</select></label></div>');
  };
  function enhDecorateCrownJewelNames(container) {
    container?.querySelectorAll('h3, .profile-jump-link, .track-race-result h4').forEach((element) => {
      element.classList.toggle('crown-jewel-name', enhIsCrownJewelRace(element.textContent));
      if (enhIsCrownJewelRace(element.textContent)) element.title = 'Crown Jewel race';
    });
  }
  const renderScheduleCrownBase = renderSchedule;
  renderSchedule = function renderScheduleWithCrownJewels() {
    renderScheduleCrownBase();
    enhDecorateCrownJewelNames(elements.raceCards);
  };
  const renderRoundResultsCrownBase = renderRoundResults;
  renderRoundResults = function renderRoundResultsWithCrownJewels() {
    renderRoundResultsCrownBase();
    enhDecorateCrownJewelNames(elements.roundResults);
  };
  const renderTrackHistoryCrownBase = renderTrackHistory;
  renderTrackHistory = function renderTrackHistoryWithCrownJewels() {
    renderTrackHistoryCrownBase();
    enhDecorateCrownJewelNames(elements.trackHistoryContent);
  };
  // Driver Profile now owns its complete render path below.  Keeping crown-jewel
  // decoration out of a render wrapper prevents multiple profile renderers from
  // wrapping and re-entering one another.
  // Season 5 predictions use archived performance plus recorded Season 5 form.
  // Forecasts use the simulated winner as a proxy for most laps led, and do not assume an elective invert.
  // They are estimates, not sportsbook lines or guarantees.
  const predictionSeasonId = '5';
  const predictionRetiredDrivers = new Set(['Trevor Levine', 'Nicholas Collier', 'YattMan']);
  const predictionRaceSimulationCache = new Map();
  const predictionHeadToHeadCache = new Map();
  const predictionClamp = (value, minimum = 0, maximum = 1) => Math.max(minimum, Math.min(maximum, value));
  const predictionMean = (values, fallback = 0.5) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : fallback;
  const predictionPercent = (value) => Number.isFinite(value) ? (value * 100).toFixed(1) + '%' : '—';
  const predictionRoundNumber = (round) => 'R' + (round.index + 1);
  function predictionSeason() { return seasons.find((season) => season.id === predictionSeasonId); }
  function predictionDrivers(season) {
    const names = [...new Set([...(season?.predictionDrivers || []), ...(season?.drivers || []).map((driver) => driver.name)])];
    const excluded = new Set(season?.predictionExcludedDrivers || []);
    return names.filter((name) => !predictionRetiredDrivers.has(name) && !excluded.has(name)).sort((a, b) => a.localeCompare(b));
  }
  function predictionEntries(name, season, includeCurrentSeason = true) {
    return enhEntriesForDriver(name,'all').filter(entry=>entry.race.eventType!=='time-trial').filter((entry) => includeCurrentSeason || entry.season.id !== season.id);
  }
  function predictionQualifyScore(position) { return Number.isFinite(position) ? predictionClamp((16 - position) / 15) : 0.5; }
  function predictionFinishScore(position) { return Number.isFinite(position) ? predictionClamp((16 - position) / 15) : 0.5; }
  function predictionMetricBundle(entries) {
    const completed = entries.filter((entry) => enhResultHasFinish(entry));
    const qualifying = entries.filter((entry) => enhResultHasQualifying(entry));
    const finishes = completed.map((entry) => entry.position);
    const qualifyingPositions = qualifying.map((entry) => entry.qualifyingPosition);
    const lapEntries = completed.filter((entry) => getRoundLaps(entry.race));
    const scheduledLaps = lapEntries.reduce((total, entry) => total + (getRoundLaps(entry.race) || 0), 0);
    const lapsLed = lapEntries.reduce((total, entry) => total + (entry.lapsLed || 0), 0);
    const movementScores = completed.map((entry) => {
      const starters = entry.season.drivers.filter((driver) => enhResultHasFinish(driver.results[entry.roundIndex])).length;
      return enhOvertakeDefendScore(entry, starters);
    }).filter((score) => Number.isFinite(score));
    const finish = predictionMean(finishes.map(predictionFinishScore));
    const qualifyingScore = predictionMean(qualifyingPositions.map(predictionQualifyScore));
    const wins = completed.length ? completed.filter((entry) => entry.position === 1).length / completed.length : 0;
    const podiums = completed.length ? completed.filter((entry) => entry.position <= 3).length / completed.length : 0;
    const topFive = completed.length ? completed.filter((entry) => entry.position <= 5).length / completed.length : 0;
    const fastestLapEntries = completed.filter(entry => entry.race.fastestLapKnown !== false && typeof entry.fastestLap === 'boolean');
    const fastestLaps = fastestLapEntries.length ? fastestLapEntries.filter(entry => entry.fastestLap).length / fastestLapEntries.length : null;
    const consistency = finishes.length > 1 ? 1 / (1 + (powerStandardDeviation(finishes) || 0)) : 0.5;
    return {
      starts: completed.length,
      averageFinish: finishes.length ? predictionMean(finishes) : null,
      averageQualifying: qualifyingPositions.length ? predictionMean(qualifyingPositions) : null,
      winsCount: completed.filter((entry) => entry.position === 1).length,
      podiumsCount: completed.filter((entry) => entry.position <= 3).length,
      fastestLapsCount: completed.filter((entry) => entry.fastestLap).length,
      finish,
      qualifying: qualifyingScore,
      wins,
      podiums,
      topFive,
      fastestLaps,
      lapsLed: scheduledLaps ? predictionClamp(lapsLed / scheduledLaps) : 0,
      movement: predictionMean(movementScores.map((score) => score / 100)),
      consistency
    };
  }
  // Career and recent form are broad performance ratings. Event-specific ratings below
  // deliberately use their own formulas so track and category specialists retain credit.
  function predictionWithFastestLap(otherScore, rate, weight) {
    return rate === null ? otherScore / (1 - weight) : otherScore + rate * weight;
  }
  function predictionComposite(bundle) {
    return predictionWithFastestLap(bundle.finish * 0.26 + bundle.qualifying * 0.14 + bundle.wins * 0.12 + bundle.podiums * 0.10 + bundle.topFive * 0.07 + bundle.lapsLed * 0.10 + bundle.movement * 0.08 + bundle.consistency * 0.07, bundle.fastestLaps, 0.06);
  }
  function predictionTrackScore(bundle) {
    return predictionWithFastestLap(bundle.finish * 0.40 + bundle.qualifying * 0.20 + bundle.wins * 0.15 + bundle.podiums * 0.10 + bundle.lapsLed * 0.10, bundle.fastestLaps, 0.05);
  }
  function predictionCarTypeScore(bundle) {
    return predictionWithFastestLap(bundle.finish * 0.45 + bundle.qualifying * 0.20 + bundle.wins * 0.15 + bundle.podiums * 0.10 + bundle.lapsLed * 0.05, bundle.fastestLaps, 0.05);
  }
  function predictionTwoWayFallbackWeights(starts) {
    if (starts >= 4) return { exact: 1, fallback: 0, recent: 0, career: 0 };
    if (starts === 3) return { exact: 0.88, fallback: 0.10, recent: 0.02, career: 0 };
    if (starts === 2) return { exact: 0.78, fallback: 0.19, recent: 0.03, career: 0 };
    if (starts === 1) return { exact: 0.65, fallback: 0.30, recent: 0.04, career: 0.01 };
    return { exact: 0, fallback: 0.85, recent: 0.10, career: 0.05 };
  }
  function predictionRawContext(entries, selector, scoreFunction) {
    const matched = entries.filter(selector).filter((entry) => enhResultHasFinish(entry));
    const bundle = predictionMetricBundle(matched);
    return { entries: matched, bundle, starts: bundle.starts, score: scoreFunction(bundle) };
  }
  function predictionIndependentFallback(entries, selector, overlapSelector, scoreFunction) {
    const raw = entries.filter(selector).filter((entry) => enhResultHasFinish(entry));
    const independent = raw.filter((entry) => !overlapSelector(entry));
    const rawBundle = predictionMetricBundle(raw);
    const overlapOnly = raw.length > 0 && independent.length === 0;
    const bundle = predictionMetricBundle(independent.length ? independent : raw);
    return {
      rawBundle,
      rawScore: scoreFunction(rawBundle),
      bundle,
      score: scoreFunction(bundle),
      starts: bundle.starts,
      rawStarts: rawBundle.starts,
      overlapStarts: rawBundle.starts - independent.length,
      overlapOnly,
      available: rawBundle.starts > 0
    };
  }
  function predictionBlendWeights(baseWeights, availability) {
    const weights = { ...baseWeights, neutral: 0 };
    const distribute = (amount, destinations) => {
      const availableDestinations = destinations.filter((key) => availability[key]);
      if (!availableDestinations.length) { weights.neutral += amount; return; }
      const basis = availableDestinations.reduce((total, key) => total + (baseWeights[key] || 1), 0);
      availableDestinations.forEach((key) => { weights[key] += amount * ((baseWeights[key] || 1) / basis); });
    };
    if (weights.fallback && !availability.fallback) { const amount = weights.fallback; weights.fallback = 0; distribute(amount, ['recent', 'career']); }
    if (weights.recent && !availability.recent) { const amount = weights.recent; weights.recent = 0; distribute(amount, ['career']); }
    if (weights.career && !availability.career) { const amount = weights.career; weights.career = 0; distribute(amount, ['recent']); }
    return weights;
  }
  function predictionRedistributeToRelevant(weights, amount, availability, baseWeights) {
    const targets = ['recent', 'career'].filter((key) => availability[key]);
    if (!targets.length) { weights.neutral += amount; return; }
    const basis = targets.reduce((total, key) => total + (baseWeights[key] || 0), 0);
    if (!basis) { weights[targets[0]] += amount; return; }
    targets.forEach((key) => { weights[key] += amount * (baseWeights[key] || 0) / basis; });
  }
  function predictionContextRating(exact, fallback, recent, all, careerScore) {
    const availability = {
      exact: exact.starts > 0,
      fallback: fallback.available,
      recent: recent.starts > 0,
      career: all.starts > 0
    };
    const baseWeights = predictionTwoWayFallbackWeights(exact.starts);
    const weights = predictionBlendWeights(baseWeights, availability);
    // If every fallback race overlaps the exact sample, retain the raw fallback
    // score but cap the combined exact evidence at one source's weight. The
    // released weight goes to recent/career form instead of counting the same race twice.
    if (fallback.overlapOnly && weights.exact && weights.fallback) {
      const combined = weights.exact + weights.fallback;
      const retained = Math.max(weights.exact, weights.fallback);
      const scale = retained / combined;
      weights.exact *= scale;
      weights.fallback *= scale;
      predictionRedistributeToRelevant(weights, combined - retained, availability, baseWeights);
    }
    const recentScore = predictionComposite(recent);
    const score = exact.score * weights.exact + fallback.score * weights.fallback + recentScore * weights.recent + careerScore * weights.career + 0.5 * weights.neutral;
    return { bundle: exact.bundle, starts: exact.starts, rawScore: exact.score, fallback, recent, all, score, sourceWeights: weights };
  }
  function predictionAvailableRate(inputs) {
    const available = inputs.filter(([value,weight]) => Number.isFinite(value) && weight > 0);
    const totalWeight = available.reduce((sum,[,weight]) => sum + weight,0);
    return totalWeight ? available.reduce((sum,[value,weight]) => sum + value*weight,0)/totalWeight : null;
  }
  function predictionContextMetric(context, key) {
    const weights = context.sourceWeights;
    if (key === 'fastestLaps') {
      return predictionAvailableRate([[context.bundle[key],weights.exact],[context.fallback.bundle[key],weights.fallback],[context.recent[key],weights.recent],[context.all[key],weights.career]]);
    }
    return context.bundle[key] * weights.exact + context.fallback.bundle[key] * weights.fallback + context.recent[key] * weights.recent + context.all[key] * weights.career + 0.5 * weights.neutral;
  }
  function predictionDriverRating(name, race, season, includeCurrentSeason = true) {
    const entries = predictionEntries(name, season, includeCurrentSeason);
    const started = entries.filter((entry) => enhResultHasFinish(entry));
    const all = predictionMetricBundle(started);
    const recent = predictionMetricBundle(started.slice(-5));
    const career = predictionComposite(all);
    const recentScore = predictionComposite(recent);
    const atTrack = (entry) => enhTrackName(entry.race) === enhTrackName(race);
    const inCarType = (entry) => getCarClass(entry.race) === getCarClass(race);
    const exactTrack = predictionRawContext(entries, atTrack, predictionTrackScore);
    const exactCarType = predictionRawContext(entries, inCarType, predictionCarTypeScore);
    // The fallback samples exclude race results already represented by the exact source.
    // The two final ratings only ever read these raw, independent samples, never each other.
    const trackFallback = predictionIndependentFallback(entries, inCarType, atTrack, predictionCarTypeScore);
    const carTypeFallback = predictionIndependentFallback(entries, atTrack, inCarType, predictionTrackScore);
    const track = predictionContextRating(exactTrack, trackFallback, recent, all, career);
    const carType = predictionContextRating(exactCarType, carTypeFallback, recent, all, career);
    const rating = (track.score * 0.40 + carType.score * 0.40 + recentScore * 0.10 + career * 0.10) * 100;
    const qualifyingSkill = predictionContextMetric(track, 'qualifying') * 0.40 + predictionContextMetric(carType, 'qualifying') * 0.40 + recent.qualifying * 0.10 + all.qualifying * 0.10;
    const fastestRate = predictionAvailableRate([[predictionContextMetric(track, 'fastestLaps'),0.40],[predictionContextMetric(carType, 'fastestLaps'),0.40],[recent.fastestLaps,0.10],[all.fastestLaps,0.10]]);
    const ledRate = predictionContextMetric(track, 'lapsLed') * 0.40 + predictionContextMetric(carType, 'lapsLed') * 0.40 + recent.lapsLed * 0.10 + all.lapsLed * 0.10;
    const fastestLapSkill = fastestRate === null ? ledRate : fastestRate * 0.72 + ledRate * 0.28;
    return {
      name,
      rating: predictionClamp(rating, 0, 100),
      all,
      recent,
      career,
      track,
      carType,
      trackName: enhTrackName(race),
      carTypeName: getCarClass(race),
      qualifyingSkill,
      fastestLapSkill,
      contributions: {
        track: track.score * 40,
        carType: carType.score * 40,
        recent: recentScore * 10,
        career: career * 10
      }
    };
  }
  function predictionRaceRows(season, round, includeCurrentSeason = true) {
    const rows = predictionDrivers(season).map((name) => predictionDriverRating(name, round.race, season, includeCurrentSeason));
    const averageRating = predictionMean(rows.map((row) => row.rating), 50);
    return rows.map((row) => ({
      ...row,
      weight: Math.exp((row.rating - averageRating) / 18),
      poleWeight: Math.exp((row.rating - averageRating) / 18 + (row.qualifyingSkill - 0.5) * 0.9),
      fastestLapWeight: Math.exp((row.rating - averageRating) / 18 + (row.fastestLapSkill - 0.24) * 0.9)
    }));
  }
  function predictionHash(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) { hash ^= value.charCodeAt(index); hash = Math.imul(hash, 16777619); }
    return hash >>> 0;
  }
  function predictionRandom(seedText) {
    let seed = predictionHash(seedText) || 1;
    return () => { seed += 0x6D2B79F5; let result = seed; result = Math.imul(result ^ result >>> 15, result | 1); result ^= result + Math.imul(result ^ result >>> 7, result | 61); return ((result ^ result >>> 14) >>> 0) / 4294967296; };
  }
  function predictionPick(pool, rows, random, weightKey = 'weight') {
    const total = pool.reduce((sum, index) => sum + rows[index][weightKey], 0);
    let marker = random() * total;
    for (const index of pool) { marker -= rows[index][weightKey]; if (marker <= 0) return index; }
    return pool[pool.length - 1];
  }
  function predictionNormal(random) {
    const first = Math.max(random(), Number.EPSILON); const second = random();
    return Math.sqrt(-2 * Math.log(first)) * Math.cos(2 * Math.PI * second);
  }
  function predictionSimulationRows(rows, random) {
    const sampled = rows.map((row) => ({ ...row, sampledRating: predictionClamp(row.rating + predictionNormal(random) * 4.5, 0, 100) }));
    const averageRating = predictionMean(sampled.map((row) => row.sampledRating), 50);
    return sampled.map((row) => ({
      ...row,
      weight: Math.exp((row.sampledRating - averageRating) / 18),
      poleWeight: Math.exp((row.sampledRating - averageRating) / 18 + (row.qualifyingSkill - 0.5) * 0.9 + predictionNormal(random) * 0.12),
      fastestLapWeight: Math.exp((row.sampledRating - averageRating) / 18 + (row.fastestLapSkill - 0.24) * 0.9 + predictionNormal(random) * 0.12)
    }));
  }
  function predictionDrawOrder(rows, random) {
    const pool = rows.map((_, index) => index); const order = [];
    while (pool.length) { const pick = predictionPick(pool, rows, random); order.push(pick); pool.splice(pool.indexOf(pick), 1); }
    return order;
  }
  function predictionRaceSimulationKey(season, round, includeCurrentSeason, rows) {
    return [season.id, round.index, includeCurrentSeason, ...rows.map((row) => row.name + ':' + row.rating.toFixed(6) + ':' + row.qualifyingSkill.toFixed(6) + ':' + row.fastestLapSkill.toFixed(6))].join('|');
  }
  function predictionRaceSimulationData(season, round, includeCurrentSeason = true) {
    const rows = predictionRaceRows(season, round, includeCurrentSeason);
    const cacheKey = predictionRaceSimulationKey(season, round, includeCurrentSeason, rows);
    if (predictionRaceSimulationCache.has(cacheKey)) return predictionRaceSimulationCache.get(cacheKey);
    const simulations = 7000; const counts = rows.map(() => ({ win: 0, topThree: 0, topFive: 0, pole: 0, fastestLap: 0 }));
    const finishingOrders = []; const poleWinners = []; const fastestLapWinners = [];
    const seed = [season.id, round.index, includeCurrentSeason, ...rows.map((row) => row.name + row.rating.toFixed(3))].join('|'); const random = predictionRandom(seed);
    for (let simulation = 0; simulation < simulations; simulation += 1) {
      const sampledRows = predictionSimulationRows(rows, random); const pool = sampledRows.map((_, index) => index);
      const finishingOrder = [];
      for (let place = 0; place < Math.min(5, pool.length); place += 1) {
        const pick = predictionPick(pool, sampledRows, random); finishingOrder.push(pick); counts[pick].win += place === 0 ? 1 : 0; counts[pick].topThree += place < 3 ? 1 : 0; counts[pick].topFive += 1; pool.splice(pool.indexOf(pick), 1);
      }
      const all = sampledRows.map((_, index) => index);
      const poleWinner = predictionPick(all, sampledRows, random, 'poleWeight');
      counts[poleWinner].pole += 1; poleWinners.push(poleWinner);
      const fastestLapWinner = predictionPick(all, sampledRows, random, 'fastestLapWeight');
      counts[fastestLapWinner].fastestLap += 1; fastestLapWinners.push(fastestLapWinner);
      // The original five finishing draws remain untouched, preserving the current
      // full-race forecast. A separate deterministic tail supplies the complete
      // order needed for head-to-head comparisons without changing those odds.
      const tailRandom = predictionRandom(seed + '|finish-order-tail|' + simulation);
      while (pool.length) { const pick = predictionPick(pool, sampledRows, tailRandom); finishingOrder.push(pick); pool.splice(pool.indexOf(pick), 1); }
      finishingOrders.push(finishingOrder);
    }
    const data = {
      cacheKey,
      rows,
      simulations,
      finishingOrders,
      poleWinners,
      fastestLapWinners,
      forecastRows: rows.map((row, index) => ({ ...row, winProbability: counts[index].win / simulations, topThreeProbability: counts[index].topThree / simulations, topFiveProbability: counts[index].topFive / simulations, poleProbability: counts[index].pole / simulations, fastestLapProbability: counts[index].fastestLap / simulations }))
    };
    predictionRaceSimulationCache.set(cacheKey, data);
    return data;
  }
  function predictionRaceForecast(season, round, includeCurrentSeason = true) {
    return predictionRaceSimulationData(season, round, includeCurrentSeason).forecastRows;
  }
  function predictionFairAmericanOdds(probability) {
    if (!Number.isFinite(probability)) return '—';
    if (Math.abs(probability - 0.5) < 1e-12) return '+100';
    const safeProbability = predictionClamp(probability, 0.001, 0.999);
    const raw = safeProbability > 0.5 ? -100 * safeProbability / (1 - safeProbability) : 100 * (1 - safeProbability) / safeProbability;
    return (raw < 0 ? '-' : '+') + Math.round(Math.abs(raw));
  }
  function predictionHeadToHeadData(season, round, includeCurrentSeason = true) {
    const simulationData = predictionRaceSimulationData(season, round, includeCurrentSeason);
    if (predictionHeadToHeadCache.has(simulationData.cacheKey)) return predictionHeadToHeadCache.get(simulationData.cacheKey);
    const matchups = [];
    for (let firstIndex = 0; firstIndex < simulationData.rows.length; firstIndex += 1) {
      for (let secondIndex = firstIndex + 1; secondIndex < simulationData.rows.length; secondIndex += 1) {
        let firstAhead = 0; let secondAhead = 0; let validSimulations = 0;
        simulationData.finishingOrders.forEach((order) => {
          const firstPosition = order.indexOf(firstIndex); const secondPosition = order.indexOf(secondIndex);
          if (firstPosition < 0 || secondPosition < 0 || firstPosition === secondPosition) return;
          validSimulations += 1;
          if (firstPosition < secondPosition) firstAhead += 1; else secondAhead += 1;
        });
        if (!validSimulations) continue;
        matchups.push({
          roundId: 'season-' + season.id + '-round-' + (round.index + 1),
          driverAName: simulationData.rows[firstIndex].name,
          driverAProbability: firstAhead / validSimulations,
          driverBName: simulationData.rows[secondIndex].name,
          driverBProbability: secondAhead / validSimulations,
          validSimulations,
          closeness: Math.abs(firstAhead / validSimulations - 0.5)
        });
      }
    }
    const data = { cacheKey: simulationData.cacheKey, rows: simulationData.rows, matchups };
    predictionHeadToHeadCache.set(simulationData.cacheKey, data);
    return data;
  }
  function predictionMatchupStatus(probability) {
    if (Math.abs(probability - 0.5) < 1e-12) return 'Even';
    return probability > 0.5 ? 'Favorite' : 'Underdog';
  }
  function predictionOrientMatchup(matchup, leftDriverName = null) {
    let first = { name: matchup.driverAName, probability: matchup.driverAProbability };
    let second = { name: matchup.driverBName, probability: matchup.driverBProbability };
    if (leftDriverName) {
      if (second.name === leftDriverName) { const swap = first; first = second; second = swap; }
    } else if (second.probability > first.probability || (Math.abs(second.probability - first.probability) < 1e-12 && second.name.localeCompare(first.name) < 0)) {
      const swap = first; first = second; second = swap;
    }
    return {
      ...matchup,
      driver1Name: first.name,
      driver1Probability: first.probability,
      driver1AmericanOdds: predictionFairAmericanOdds(first.probability),
      driver1Status: predictionMatchupStatus(first.probability),
      driver2Name: second.name,
      driver2Probability: second.probability,
      driver2AmericanOdds: predictionFairAmericanOdds(second.probability),
      driver2Status: predictionMatchupStatus(second.probability)
    };
  }
  function predictionAmericanOdds(probability) {
    if (!Number.isFinite(probability) || probability <= 0) return '—';
    const marketProbability = predictionClamp(probability * 1.055, 0.0025, 0.94);
    const raw = marketProbability >= 0.5 ? -100 * marketProbability / (1 - marketProbability) : 100 * (1 - marketProbability) / marketProbability;
    const rounded = Math.max(100, Math.round(Math.abs(raw) / 5) * 5);
    return (raw < 0 ? '-' : '+') + rounded;
  }
  function predictionCompletedRound(season, round) {
    return season.drivers.some((driver) => enhResultHasFinish(driver.results[round.index]));
  }
  function predictionCurrentTotals(season, names, includeRecorded = true) {
    const points = Object.fromEntries(names.map((name) => [name, 0])); const wins = Object.fromEntries(names.map((name) => [name, 0]));
    getScheduleRounds(season).forEach((round) => {
      if (!includeRecorded || !predictionCompletedRound(season, round)) return;
      season.drivers.forEach((driver) => {
        if (!(driver.name in points)) return;
        const result = driver.results[round.index] || {};
        points[driver.name] += raceChampionshipPoints({ ...result, roundIndex: round.index }, season);
        wins[driver.name] += result.position === 1 ? 1 : 0;
      });
    });
    return { points, wins };
  }
  function predictionChampionshipForecast(season, includeCurrentSeason = true) {
    const names = predictionDrivers(season); const starting = predictionCurrentTotals(season, names, includeCurrentSeason);
    const remaining = getScheduleRounds(season).filter((round) => !includeCurrentSeason || !predictionCompletedRound(season, round));
    const forecasts = remaining.map((round) => predictionRaceRows(season, round, includeCurrentSeason));
    const simulations = 5000; const totals = names.map(() => ({ championship: 0, topThree: 0, topFive: 0 }));
    const seed = [season.id, includeCurrentSeason, ...forecasts.flatMap((rows) => rows.map((row) => row.name + row.rating.toFixed(3)))].join('|'); const random = predictionRandom(seed);
    for (let simulation = 0; simulation < simulations; simulation += 1) {
      const points = { ...starting.points }; const wins = { ...starting.wins };
      forecasts.forEach((rows) => {
        // Every saved forecast represents this exact track and car category.
        // Sampling preserves those event-specific strengths in every simulation.
        const sampledRows = predictionSimulationRows(rows, random);
        const order = predictionDrawOrder(sampledRows, random);
        order.forEach((rowIndex, positionIndex) => { const name = rows[rowIndex].name; points[name] += finishingPoints(season, positionIndex + 1) + (positionIndex === 0 ? (season.scoring?.mostLapsLed || 0) : 0); wins[name] += positionIndex === 0 ? 1 : 0; });
        points[sampledRows[predictionPick(sampledRows.map((_, index) => index), sampledRows, random, 'poleWeight')].name] += 1;
        points[sampledRows[predictionPick(sampledRows.map((_, index) => index), sampledRows, random, 'fastestLapWeight')].name] += 1;
      });
      const order = names.slice().sort((a, b) => points[b] - points[a] || wins[b] - wins[a] || a.localeCompare(b));
      order.forEach((name, index) => { const target = totals[names.indexOf(name)]; target.championship += index === 0 ? 1 : 0; target.topThree += index < 3 ? 1 : 0; target.topFive += index < 5 ? 1 : 0; });
    }
    const scheduleRatings = getScheduleRounds(season).map((round) => predictionRaceRows(season, round, includeCurrentSeason));
    return names.map((name) => {
      const ratingValues = scheduleRatings.map((rows) => rows.find((row) => row.name === name)?.rating).filter(Number.isFinite);
      const tally = totals[names.indexOf(name)];
      return { name, currentPoints: starting.points[name], preseasonRating: predictionMean(ratingValues) * 100 / 100, championshipProbability: tally.championship / simulations, topThreeProbability: tally.topThree / simulations, topFiveProbability: tally.topFive / simulations };
    });
  }
  const predictionSortDefaults = { championship: 'desc', currentPoints: 'desc', preseasonRating: 'desc', rating: 'desc', winProbability: 'desc', topThreeProbability: 'desc', topFiveProbability: 'desc', poleProbability: 'desc', fastestLapProbability: 'desc', name: 'asc' };
  function predictionSortRows(rows) {
    const key = state.predictionSortKey; const direction = state.predictionSortDirection;
    return rows.slice().sort((a, b) => {
      const aValue = a[key]; const bValue = b[key]; const comparison = typeof aValue === 'string' ? aValue.localeCompare(bValue) : aValue - bValue;
      return comparison * (direction === 'asc' ? 1 : -1) || a.name.localeCompare(b.name);
    });
  }
  function predictionHeader(label, key) {
    const active = state.predictionSortKey === key;
    return '<th><button class="sort-button" type="button" data-prediction-sort-key="' + key + '" aria-pressed="' + active + '">' + label + ' <span class="sort-icon" aria-hidden="true">' + (active ? (state.predictionSortDirection === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
  }
  function predictionAveragePosition(value) { return Number.isFinite(value) ? value.toFixed(2) : '—'; }
  function predictionRatingDetails(row) {
    const track = row.track.bundle; const carType = row.carType.bundle; const recent = row.recent;
    return '<details class="prediction-explanation"><summary>Why this rating</summary><div class="prediction-explanation-copy">'
      + '<p><strong>Track (' + escapeHtml(row.trackName) + '):</strong> ' + track.starts + ' starts · avg finish ' + predictionAveragePosition(track.averageFinish) + ' · avg qualify ' + predictionAveragePosition(track.averageQualifying) + ' · ' + track.winsCount + ' wins, ' + track.podiumsCount + ' podiums</p>'
      + '<p><strong>Car type (' + escapeHtml(row.carTypeName) + '):</strong> ' + carType.starts + ' starts · avg finish ' + predictionAveragePosition(carType.averageFinish) + ' · avg qualify ' + predictionAveragePosition(carType.averageQualifying) + ' · ' + carType.winsCount + ' wins, ' + carType.podiumsCount + ' podiums</p>'
      + '<p><strong>Recent form:</strong> ' + recent.starts + ' starts · avg finish ' + predictionAveragePosition(recent.averageFinish) + '</p>'
      + '<p><strong>Rating contributions:</strong> Track ' + row.contributions.track.toFixed(1) + ' · Car type ' + row.contributions.carType.toFixed(1) + ' · Recent ' + row.contributions.recent.toFixed(1) + ' · Career ' + row.contributions.career.toFixed(1) + '</p>'
      + '<p><strong>Final event-specific rating:</strong> ' + row.rating.toFixed(1) + '</p></div></details>';
  }
  function predictionHeadToHeadCell(name, probability, odds, status) {
    return '<div class="prediction-h2h-driver"><strong>' + driverLink(name, 'record-driver-link') + '</strong><span class="prediction-h2h-mobile-metrics">' + predictionPercent(probability) + ' <b aria-hidden="true">&middot;</b> ' + odds + '</span><small>' + status + '</small></div>';
  }
  function predictionH2HDefaultDirection(key) {
    return key === 'driver1Name' || key === 'driver2Name' || key === 'closeness' ? 'asc' : 'desc';
  }
  function predictionH2HValue(matchup, key) {
    if (key === 'driver1AmericanOdds') return matchup.driver1Probability;
    if (key === 'driver2AmericanOdds') return matchup.driver2Probability;
    return matchup[key];
  }
  function predictionSortHeadToHeadRows(rows, view) {
    const key = view === 'all' ? state.predictionH2HAllSortKey : state.predictionH2HDriverSortKey;
    const direction = view === 'all' ? state.predictionH2HAllSortDirection : state.predictionH2HDriverSortDirection;
    return rows.slice().sort((first, second) => {
      const firstValue = predictionH2HValue(first, key); const secondValue = predictionH2HValue(second, key);
      const comparison = typeof firstValue === 'string' ? firstValue.localeCompare(secondValue) : firstValue - secondValue;
      return comparison * (direction === 'asc' ? 1 : -1) || first.driver1Name.localeCompare(second.driver1Name) || first.driver2Name.localeCompare(second.driver2Name);
    });
  }
  function predictionAllMatchups(headToHead) {
    return predictionSortHeadToHeadRows(headToHead.matchups.map((matchup) => predictionOrientMatchup(matchup)), 'all');
  }
  function predictionDriverMatchups(headToHead, selectedDriver) {
    return predictionSortHeadToHeadRows(headToHead.matchups.filter((matchup) => matchup.driverAName === selectedDriver || matchup.driverBName === selectedDriver).map((matchup) => predictionOrientMatchup(matchup, selectedDriver)), 'driver');
  }
  function predictionHeadToHeadSummary(selectedDriver, matchups) {
    if (!matchups.length) return '';
    const favored = matchups.filter((matchup) => matchup.driver1Probability > 0.5).length;
    const underdog = matchups.filter((matchup) => matchup.driver1Probability < 0.5).length;
    const even = matchups.length - favored - underdog;
    const closest = matchups.slice().sort((first, second) => first.closeness - second.closeness || first.driver2Name.localeCompare(second.driver2Name))[0];
    const strongest = matchups.slice().sort((first, second) => second.driver1Probability - first.driver1Probability || first.driver2Name.localeCompare(second.driver2Name))[0];
    const toughest = matchups.slice().sort((first, second) => first.driver1Probability - second.driver1Probability || first.driver2Name.localeCompare(second.driver2Name))[0];
    return '<div class="prediction-h2h-summary"><h4>' + driverLink(selectedDriver, 'record-driver-link') + ' - Head-to-Head Outlook</h4><div><span><b>Favored against:</b> ' + favored + ' drivers</span><span><b>Underdog against:</b> ' + underdog + ' drivers</span><span><b>Even with:</b> ' + even + ' drivers</span><span><b>Closest matchup:</b> ' + driverLabel(closest.driver2Name) + '</span><span><b>Strongest matchup:</b> ' + driverLabel(strongest.driver2Name) + '</span><span><b>Toughest matchup:</b> ' + driverLabel(toughest.driver2Name) + '</span></div></div>';
  }
  function predictionHeadToHeadHeader(label, key, view) {
    const activeKey = view === 'all' ? state.predictionH2HAllSortKey : state.predictionH2HDriverSortKey;
    const direction = view === 'all' ? state.predictionH2HAllSortDirection : state.predictionH2HDriverSortDirection;
    const active = activeKey === key;
    return '<th><button class="sort-button" type="button" data-prediction-h2h-sort-key="' + key + '" aria-pressed="' + active + '">' + label + ' <span class="sort-icon" aria-hidden="true">' + (active ? (direction === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
  }
  function predictionHeadToHeadSortMenu(view) {
    const key = view === 'all' ? state.predictionH2HAllSortKey : state.predictionH2HDriverSortKey;
    const firstLabel = view === 'all' ? 'Driver 1' : 'Selected Driver'; const secondLabel = view === 'all' ? 'Driver 2' : 'Opponent';
    const option = (value, label) => '<option value="' + value + '"' + (key === value ? ' selected' : '') + '>' + label + '</option>';
    return '<label><span>Sort table</span><select data-prediction-h2h-sort-select><option value="closeness"' + (key === 'closeness' ? ' selected' : '') + '>Most Even</option>' + option('driver1Name', firstLabel + ' Name') + option('driver1Probability', firstLabel + ' Probability') + option('driver1AmericanOdds', firstLabel + ' American Odds') + option('driver2Name', secondLabel + ' Name') + option('driver2Probability', secondLabel + ' Probability') + option('driver2AmericanOdds', secondLabel + ' American Odds') + '</select></label>';
  }
  function predictionHeadToHeadTable(matchups, ariaLabel, view) {
    const firstLabel = view === 'all' ? 'Driver 1' : 'Selected Driver'; const secondLabel = view === 'all' ? 'Driver 2' : 'Opponent';
    const headers = predictionHeadToHeadHeader(firstLabel, 'driver1Name', view) + predictionHeadToHeadHeader(firstLabel + ' %', 'driver1Probability', view) + predictionHeadToHeadHeader(firstLabel + ' odds', 'driver1AmericanOdds', view) + '<th class="prediction-h2h-vs-cell" scope="col">VS</th>' + predictionHeadToHeadHeader(secondLabel, 'driver2Name', view) + predictionHeadToHeadHeader(secondLabel + ' %', 'driver2Probability', view) + predictionHeadToHeadHeader(secondLabel + ' odds', 'driver2AmericanOdds', view);
    const rows = matchups.map((matchup) => '<tr><td class="prediction-h2h-name-cell">' + predictionHeadToHeadCell(matchup.driver1Name, matchup.driver1Probability, matchup.driver1AmericanOdds, matchup.driver1Status) + '</td><td class="prediction-h2h-prob-cell">' + predictionPercent(matchup.driver1Probability) + '</td><td class="prediction-h2h-odds-cell">' + matchup.driver1AmericanOdds + '</td><td class="prediction-h2h-vs-cell" aria-label="versus">VS</td><td class="prediction-h2h-name-cell">' + predictionHeadToHeadCell(matchup.driver2Name, matchup.driver2Probability, matchup.driver2AmericanOdds, matchup.driver2Status) + '</td><td class="prediction-h2h-prob-cell">' + predictionPercent(matchup.driver2Probability) + '</td><td class="prediction-h2h-odds-cell">' + matchup.driver2AmericanOdds + '</td></tr>').join('');
    return '<div class="table-shell prediction-h2h-table-shell"><table class="profile-table prediction-h2h-table" aria-label="' + ariaLabel + '"><thead><tr>' + headers + '</tr></thead><tbody>' + (rows || '<tr><td colspan="7">No eligible matchups are available.</td></tr>') + '</tbody></table></div>';
  }
  function renderPredictionHeadToHead(season, round) {
    const headToHead = predictionHeadToHeadData(season, round); const names = headToHead.rows.map((row) => row.name).sort((first, second) => first.localeCompare(second));
    const view = state.predictionH2HMode || 'all';
    if (!names.includes(state.predictionH2HDriver)) state.predictionH2HDriver = '';
    if (!names.includes(state.predictionH2HFilterDriver)) state.predictionH2HFilterDriver = '';
    const viewControls = '<div class="segmented-controls prediction-h2h-view-controls" aria-label="Head-to-head category"><button type="button" data-prediction-h2h-mode="all" aria-pressed="' + (view === 'all') + '">All Matchups</button><button type="button" data-prediction-h2h-mode="driver" aria-pressed="' + (view === 'driver') + '">By Driver</button></div>';
    const note = '<details class="prediction-h2h-note"><summary>How head-to-head odds work</summary><p>Head-to-head odds estimate which of two drivers is more likely to finish ahead in the selected race. They compare both drivers\' finishing positions across the race prediction simulations, not just each driver\'s chance of winning. A driver can have a low chance to win the race but still be favored against a specific opponent.</p></details>';
    if (view === 'all') {
      const filterDriver = state.predictionH2HFilterDriver || '';
      const all = predictionAllMatchups(headToHead); const filtered = all.filter((matchup) => !filterDriver || matchup.driver1Name === filterDriver || matchup.driver2Name === filterDriver);
      const visibleLimit = Math.max(25, state.predictionH2HVisible || 25); const visible = filtered.slice(0, visibleLimit);
      const toolbar = '<div class="prediction-h2h-toolbar"><label><span>Choose driver</span><select data-prediction-h2h-filter-driver><option value="">All drivers</option>' + names.map((name) => '<option value="' + escapeHtml(name) + '"' + (name === filterDriver ? ' selected' : '') + '>' + driverLabel(name) + '</option>').join('') + '</select></label>' + predictionHeadToHeadSortMenu('all') + '</div>';
      const count = '<p class="prediction-h2h-count">Showing ' + visible.length + ' of ' + filtered.length + ' matchups</p>';
      const showMore = filtered.length > visible.length ? '<button class="prediction-h2h-more" type="button" data-prediction-h2h-more>Show more matchups</button>' : '';
      return '<section class="prediction-panel prediction-h2h-panel"><div class="panel-title"><div><p class="eyebrow">Race forecast</p><h3>Head-to-Head Odds</h3></div><p>Every eligible driver pair is compared across the same 7,000 event-specific race simulations used for the full forecast. Click a column heading to sort.</p></div>' + viewControls + note + toolbar + count + predictionHeadToHeadTable(visible, 'All head-to-head matchups', 'all') + showMore + '</section>';
    }
    const selected = state.predictionH2HDriver; const driverRows = selected ? predictionDriverMatchups(headToHead, selected) : [];
    const toolbar = '<div class="prediction-h2h-toolbar prediction-h2h-driver-toolbar"><label><span>Choose driver</span><select data-prediction-h2h-driver><option value="">Choose driver</option>' + names.map((name) => '<option value="' + escapeHtml(name) + '"' + (name === selected ? ' selected' : '') + '>' + driverLabel(name) + '</option>').join('') + '</select></label>' + predictionHeadToHeadSortMenu('driver') + '</div>';
    const body = selected ? predictionHeadToHeadSummary(selected, driverRows) + predictionHeadToHeadTable(driverRows, driverLabel(selected) + ' head-to-head matchups', 'driver') : '<p class="no-profile">Choose a driver to compare their odds against every other eligible driver in this round.</p>';
    return '<section class="prediction-panel prediction-h2h-panel"><div class="panel-title"><div><p class="eyebrow">Race forecast</p><h3>Head-to-Head Odds</h3></div><p>Each matchup uses the selected round\'s track, car-category, recent-form, and career inputs. Click a column heading to sort.</p></div>' + viewControls + note + toolbar + body + '</section>';
  }
  function renderPredictions() {
    if (!elements.predictionsContent) return;
    const season = getSeason(); const predictionSeasonData = predictionSeason();
    if (season?.id !== predictionSeasonId || !predictionSeasonData) { elements.predictionsContent.innerHTML = '<p class="no-profile">Season 5 predictions appear when Season 5 is selected.</p>'; return; }
    const rounds = getScheduleRounds(season);
    if (!Number.isInteger(state.predictionRoundIndex) || !rounds[state.predictionRoundIndex]) state.predictionRoundIndex = rounds.findIndex((round) => !predictionCompletedRound(season, round));
    if (state.predictionRoundIndex < 0) state.predictionRoundIndex = 0;
    const mode = state.predictionMode || 'championship'; const raceView = state.predictionRaceView || 'full';
    const controls = '<div class="prediction-controls"><div class="segmented-controls" aria-label="Prediction view"><button type="button" data-prediction-mode="championship" aria-pressed="' + (mode === 'championship') + '">Championship predictions</button><button type="button" data-prediction-mode="race" aria-pressed="' + (mode === 'race') + '">Race predictions</button></div>' + (mode === 'race' ? '<label class="round-picker prediction-round-picker"><span>Choose round</span><select data-prediction-round-select>' + rounds.map((round, index) => '<option value="' + index + '"' + (index === state.predictionRoundIndex ? ' selected' : '') + '>Round ' + (index + 1) + ' — ' + escapeHtml(round.race.name || 'TBC') + (predictionCompletedRound(season, round) ? ' (complete)' : '') + '</option>').join('') + '</select></label><div class="segmented-controls prediction-race-view-controls" aria-label="Race prediction display"><button type="button" data-prediction-race-view="full" aria-pressed="' + (raceView === 'full') + '">Full Race Predictions</button><button type="button" data-prediction-race-view="head-to-head" aria-pressed="' + (raceView === 'head-to-head') + '">Head to Head</button></div>' : '') + '</div>';
    const retired = '<p class="prediction-disclaimer">Event ratings use track history (40%), car-type history (40%), recent form from the last five completed starts (10%), and career performance (10%). Low-sample track and car ratings lean first on the other raw, non-overlapping event history; missing data then shifts to recent form and career only when needed. Trevor Levine, Nick Collier, and YattMan are excluded. American odds are model-style displays, not betting lines.</p>';
    if (mode === 'race') {
      const round = rounds[state.predictionRoundIndex];
      if (predictionCompletedRound(season, round)) {
        elements.predictionsContent.innerHTML = controls + '<section class="prediction-panel"><div class="panel-title"><div><p class="eyebrow">Completed round</p><h3>' + escapeHtml(season.name) + ' — ' + predictionRoundNumber(round) + '</h3></div><p>This result is now included in the odds for the remaining Season 5 races and championship.</p></div><p class="no-profile">This round is complete. View the final order in Race Results.</p></section>' + retired;
        return;
      }
      if (raceView === 'head-to-head') {
        elements.predictionsContent.innerHTML = controls + renderPredictionHeadToHead(season, round) + retired;
        return;
      }
      const rows = predictionSortRows(predictionRaceForecast(season, round));
      elements.predictionsContent.innerHTML = controls + '<section class="prediction-panel"><div class="panel-title"><div><p class="eyebrow">Race forecast</p><h3>' + escapeHtml(season.name) + ' — ' + predictionRoundNumber(round) + ' · ' + escapeHtml(round.race.name) + '</h3></div><p>Each probability is based on 7,000 event-specific simulations with moderate race-to-race performance variance. Open “Why this rating” beside any driver to inspect the inputs.</p></div><div class="table-shell prediction-table-shell"><table class="profile-table prediction-table"><thead><tr>' + predictionHeader('Driver', 'name') + predictionHeader('Model rating', 'rating') + predictionHeader('Win %', 'winProbability') + '<th>Win odds</th>' + predictionHeader('Top 3 %', 'topThreeProbability') + '<th>Top 3 odds</th>' + predictionHeader('Top 5 %', 'topFiveProbability') + '<th>Top 5 odds</th>' + predictionHeader('Pole %', 'poleProbability') + '<th>Pole odds</th>' + predictionHeader('Fastest lap %', 'fastestLapProbability') + '<th>Fastest lap odds</th><th>DOTD</th></tr></thead><tbody>' + rows.map((row) => '<tr><td>' + driverLink(row.name, 'record-driver-link') + predictionRatingDetails(row) + '</td><td class="prediction-rating">' + row.rating.toFixed(1) + '</td><td>' + predictionPercent(row.winProbability) + '</td><td>' + predictionAmericanOdds(row.winProbability) + '</td><td>' + predictionPercent(row.topThreeProbability) + '</td><td>' + predictionAmericanOdds(row.topThreeProbability) + '</td><td>' + predictionPercent(row.topFiveProbability) + '</td><td>' + predictionAmericanOdds(row.topFiveProbability) + '</td><td>' + predictionPercent(row.poleProbability) + '</td><td>' + predictionAmericanOdds(row.poleProbability) + '</td><td>' + predictionPercent(row.fastestLapProbability) + '</td><td>' + predictionAmericanOdds(row.fastestLapProbability) + '</td><td>' + (row.name === 'Zay Smitty' ? 'Yes' : '—') + '</td></tr>').join('') + '</tbody></table></div></section>' + renderTeamRacePredictions(season, round) + retired;
      return;
    }
    const championshipRows = predictionSortRows(predictionChampionshipForecast(season));
    const preseasonRows = predictionChampionshipForecast(season, false).slice().sort((a, b) => b.championshipProbability - a.championshipProbability || b.preseasonRating - a.preseasonRating || a.name.localeCompare(b.name));
    elements.predictionsContent.innerHTML = controls + '<section class="prediction-panel"><div class="panel-title"><div><p class="eyebrow">Live title outlook</p><h3>Season 5 championship predictions</h3></div><p>5,000 full-season simulations use current points and every remaining scheduled race. Each scheduled round uses its own track/car-specific field rating; pole and fastest-lap bonus points are modeled for unrecorded rounds.</p></div><div class="table-shell prediction-table-shell"><table class="profile-table prediction-table"><thead><tr>' + predictionHeader('Driver', 'name') + predictionHeader('Current points', 'currentPoints') + predictionHeader('Model rating', 'preseasonRating') + predictionHeader('Championship %', 'championshipProbability') + '<th>Title odds</th>' + predictionHeader('Top 3 %', 'topThreeProbability') + predictionHeader('Top 5 %', 'topFiveProbability') + '</tr></thead><tbody>' + championshipRows.map((row) => '<tr><td>' + driverLink(row.name, 'record-driver-link') + '</td><td>' + number.format(row.currentPoints) + '</td><td class="prediction-rating">' + row.preseasonRating.toFixed(1) + '</td><td>' + predictionPercent(row.championshipProbability) + '</td><td>' + predictionAmericanOdds(row.championshipProbability) + '</td><td>' + predictionPercent(row.topThreeProbability) + '</td><td>' + predictionPercent(row.topFiveProbability) + '</td></tr>').join('') + '</tbody></table></div></section>' + renderTeamChampionshipPredictions(season) + '<section class="prediction-panel preseason-panel"><div class="panel-title"><div><p class="eyebrow">Historical baseline</p><h3>Pre-season rankings</h3></div><p>These stay based only on Seasons 1–4, preserving the outlook before any Season 5 results were recorded.</p></div><div class="table-shell prediction-table-shell"><table class="profile-table prediction-table"><thead><tr><th>Rank</th><th>Driver</th><th>Pre-season rating</th><th>Championship %</th><th>Title odds</th></tr></thead><tbody>' + preseasonRows.map((row, index) => '<tr><td class="standing-rank ' + (index < 3 ? 'top-three' : '') + '">' + String(index + 1).padStart(2, '0') + '</td><td>' + driverLink(row.name, 'record-driver-link') + '</td><td class="prediction-rating">' + row.preseasonRating.toFixed(1) + '</td><td>' + predictionPercent(row.championshipProbability) + '</td><td>' + predictionAmericanOdds(row.championshipProbability) + '</td></tr>').join('') + '</tbody></table></div></section>' + retired;
  }
  // Teams are deliberately read from one roster source. Season 4 is a
  // retrospective version of the Season 5 roster; later rosters can be added
  // to constructorsTeamsBySeason without changing profile or prediction code.
  const teamVisuals = {
    chr: { initials: 'CHR', primary: '#ff5d36', secondary: '#13171e' },
    jnga: { initials: 'JNGA', primary: '#236ee8', secondary: '#071b3b' },
    'clr-honda': { initials: 'OLR', primary: '#e2b10c', secondary: '#25211a' },
    bbamm: { initials: 'BB', primary: '#8e4de8', secondary: '#21143d' }
  };
  const teamChampionshipPredictionCache = new Map();
  const teamTableDefaults = { name: 'asc', position: 'asc', starts: 'desc', points: 'desc', averagePoints: 'desc', seasonPoints: 'desc', wins: 'desc', podiums: 'desc', poles: 'desc', fastestLaps: 'desc', lapsLed: 'desc', avgFinish: 'asc', avgQualifying: 'asc', bestFinish: 'asc', bestQualifying: 'asc', round: 'asc', teamRank: 'asc', totalPoints: 'desc' };
  function teamVisual(team) { return teamVisuals[team.id] || { initials: team.name.slice(0, 3).toUpperCase(), primary: '#2774e8', secondary: '#12213e' }; }
  function teamLogo(team, compact = false) { const visual = teamVisual(team); return '<span class="team-logo' + (compact ? ' is-compact' : '') + '" style="--team-primary:' + visual.primary + ';--team-secondary:' + visual.secondary + '" aria-hidden="true">' + escapeHtml(visual.initials) + '</span>'; }
  function teamLink(team, className = 'team-link') { return '<button type="button" class="' + className + '" data-team-profile-id="' + escapeHtml(team.id) + '">' + escapeHtml(team.name) + '</button>'; }
  function teamSeasonOptions() { return seasons.filter((season) => constructorsTeamsBySeason[season.id]); }
  function teamSeason() {
    const allowed = teamSeasonOptions();
    if (!allowed.some((season) => season.id === state.teamSeason)) state.teamSeason = constructorsTeamsBySeason[getSeason().id] ? getSeason().id : (allowed[allowed.length - 1]?.id || '5');
    return seasons.find((season) => season.id === state.teamSeason) || allowed[allowed.length - 1];
  }
  function teamSeasonData(season = teamSeason()) { return season ? constructorsSeasonStandings(season) : { definition: null, teams: [] }; }
  function teamById(teamId, season = teamSeason()) { return teamSeasonData(season).teams.find((team) => team.id === teamId) || null; }
  function teamRoundMetric(team, season, round) {
    const entries = team.drivers.map((name) => {
      const driver = season.drivers.find((item) => item.name === name); const result = driver?.results[round.index] || null;
      if (!result || !enhResultHasFinish(result)) return null;
      return { name, result, points: raceChampionshipPoints({ ...result, race: round.race, roundIndex: round.index }, season) };
    }).filter(Boolean);
    const finishes = entries.map((entry) => entry.result.position); const qualifying = entries.map((entry) => entry.result.qualifyingPosition).filter(Number.isFinite);
    const totalPoints = entries.reduce((total, entry) => total + entry.points, 0);
    return {
      round, entries, starters: entries.length, totalPoints,
      averagePoints: entries.length ? totalPoints / entries.length : 0,
      avgFinish: finishes.length ? finishes.reduce((total, value) => total + value, 0) / finishes.length : null,
      avgQualifying: qualifying.length ? qualifying.reduce((total, value) => total + value, 0) / qualifying.length : null,
      lapsLed: entries.reduce((total, entry) => total + (entry.result.lapsLed || 0), 0)
    };
  }
  function teamRoundRankings(season, round) {
    const data = constructorsSeasonStandings(season);
    return data.teams.map((team) => ({ team, ...teamRoundMetric(team, season, round) })).filter((row) => row.starters)
      .sort((first, second) => first.avgFinish - second.avgFinish || second.averagePoints - first.averagePoints || first.team.name.localeCompare(second.team.name))
      .map((row, index) => ({ ...row, teamRank: index + 1 }));
  }
  function teamCombinedStats(teamId, scope = 'career') {
    const selected = scope === 'career' ? teamSeasonOptions() : [seasons.find((season) => season.id === scope)].filter(Boolean);
    const rows = selected.map((season) => ({ season, team: teamById(teamId, season) })).filter((row) => row.team);
    const weighted = (key) => {
      const applicable = rows.filter((row) => Number.isFinite(row.team[key]) && row.team.starts);
      return applicable.length ? applicable.reduce((total, row) => total + row.team[key] * row.team.starts, 0) / applicable.reduce((total, row) => total + row.team.starts, 0) : null;
    };
    return {
      id: teamId, team: rows[0]?.team || null,
      seasons: rows, starts: rows.reduce((total, row) => total + row.team.starts, 0),
      points: rows.reduce((total, row) => total + row.team.totalDriverPoints, 0),
      seasonPoints: rows.reduce((total, row) => total + row.team.seasonPoints, 0),
      scoringRounds: rows.reduce((total, row) => total + row.team.scoringRounds.length, 0),
      averagePoints: (() => { const totals = rows.reduce((total, row) => total + row.team.seasonPoints, 0); const races = rows.reduce((total, row) => total + row.team.scoringRounds.length, 0); return races ? totals / races : null; })(),
      wins: rows.reduce((total, row) => total + row.team.wins, 0), podiums: rows.reduce((total, row) => total + row.team.podiums, 0), poles: rows.reduce((total, row) => total + row.team.poles, 0), fastestLaps: rows.reduce((total, row) => total + row.team.fastestLaps, 0), lapsLed: rows.reduce((total, row) => total + row.team.lapsLed, 0),
      avgFinish: weighted('avgFinish'), avgQualifying: weighted('avgQualifying'),
      bestFinish: Math.min(...rows.map((row) => row.team.bestFinish).filter(Number.isFinite), Infinity),
      bestQualifying: Math.min(...rows.map((row) => row.team.bestQualifying).filter(Number.isFinite), Infinity),
      championships: rows.filter((row) => row.team.position === 1).length
    };
  }
  function teamRosterEntries(driverName) {
    return teamSeasonOptions().flatMap((season) => {
      const definition = constructorsTeamsBySeason[season.id]; const team = definition.teams.find((item) => item.drivers.includes(driverName));
      const driver = season.drivers.find((item) => item.name === driverName);
      if (!team || !driver) return [];
      return getArchiveRounds(season).map((round) => ({ season, team, round, result: driver.results[round.index] || {} })).filter((entry) => enhResultHasFinish(entry.result));
    });
  }
  function driverCurrentTeamCard(name) {
    const season = constructorsTeamsBySeason[getSeason().id] ? getSeason() : teamSeasonOptions()[teamSeasonOptions().length - 1];
    const team = constructorsTeamsBySeason[season?.id]?.teams.find((item) => item.drivers.includes(name));
    if (!team) return '';
    const standing = teamById(team.id, season);
    return '<section class="driver-team-card"><div>' + teamLogo(team, true) + '<div><p class="eyebrow">Current team</p>' + teamLink(team, 'team-link') + '<p>Constructors position ' + (standing ? 'P' + standing.position : '—') + ' · ' + (standing ? constructorsPoints(standing.seasonPoints) + ' constructors points' : 'Team stats pending') + '</p></div></div><span class="team-color-swatches" aria-label="Team colors"><i style="background:' + teamVisual(team).primary + '"></i><i style="background:' + teamVisual(team).secondary + '"></i></span></section>';
  }
  function renderDriverTeamStatistics(name) {
    const entries = teamRosterEntries(name); const stats = getStats(entries.map((entry) => entry.result));
    const teams = [...new Map(entries.map((entry) => [entry.team.id, entry.team])).values()];
    const teamNames = teams.map((team) => teamLink(team, 'team-link')).join(', ') || 'No team roster data';
    const byTeam = teams.map((team) => {
      const results = entries.filter((entry) => entry.team.id === team.id).map((entry) => entry.result); const own = getStats(results); const teamRows = teamSeasonOptions().filter((season) => constructorsTeamsBySeason[season.id].teams.some((item) => item.id === team.id && item.drivers.includes(name))).map((season) => teamById(team.id, season));
      return { team, starts: own.completed.length, wins: own.wins, podiums: own.podiums, poles: own.poles, fastestLaps: own.fastestLaps, avgFinish: own.avgFinish, teamWins: teamRows.reduce((total, row) => total + (row?.wins || 0), 0) };
    });
    return '<section class="profile-panel team-driver-statistics"><div class="panel-title"><div><p class="eyebrow">Constructor connection</p><h3>Team statistics</h3></div><p>Team-based totals only include seasons where this driver was listed on the roster.</p></div><p class="team-roster-note">Current roster: ' + teamNames + '</p><div class="team-stat-grid"><article><strong>' + stats.wins + '</strong><span>Driver wins while rostered</span></article><article><strong>' + stats.podiums + '</strong><span>Driver podiums while rostered</span></article><article><strong>' + stats.poles + '</strong><span>Driver poles while rostered</span></article><article><strong>' + stats.fastestLaps + '</strong><span>Fastest laps while rostered</span></article><article><strong>' + average(stats.avgFinish) + '</strong><span>Average finish while rostered</span></article></div><div class="mini-table-shell"><table class="profile-table"><thead><tr><th>Team</th><th>Starts</th><th>Wins</th><th>Podiums</th><th>Poles</th><th>Fastest laps</th><th>Avg. finish</th><th>Team wins while rostered</th></tr></thead><tbody>' + (byTeam.map((row) => '<tr><td>' + teamLogo(row.team, true) + teamLink(row.team, 'team-link') + '</td><td>' + row.starts + '</td><td>' + row.wins + '</td><td>' + row.podiums + '</td><td>' + row.poles + '</td><td>' + row.fastestLaps + '</td><td>' + average(row.avgFinish) + '</td><td>' + row.teamWins + '</td></tr>').join('') || '<tr><td colspan="8">No rostered team starts are recorded.</td></tr>') + '</tbody></table></div></section>';
  }
  function teamSortHeader(label, key, scope) {
    const current = state.teamSorts?.[scope] || { key: teamTableDefaults[key] ? key : 'name', direction: teamTableDefaults[key] || 'asc' };
    const active = current.key === key;
    return '<th><button class="sort-button" type="button" data-team-sort-scope="' + scope + '" data-team-sort-key="' + key + '" aria-pressed="' + active + '">' + label + ' <span class="sort-icon" aria-hidden="true">' + (active ? (current.direction === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
  }
  function teamSortRows(rows, scope, fallback = 'name') {
    const sort = state.teamSorts?.[scope] || { key: fallback, direction: teamTableDefaults[fallback] || 'asc' };
    return rows.slice().sort((first, second) => {
      const a = first[sort.key]; const b = second[sort.key];
      if (a === null || a === undefined || !Number.isFinite(a) && typeof a !== 'string') return 1;
      if (b === null || b === undefined || !Number.isFinite(b) && typeof b !== 'string') return -1;
      return (typeof a === 'string' ? a.localeCompare(b) : a - b) * (sort.direction === 'asc' ? 1 : -1) || String(first.name || first.driver || '').localeCompare(String(second.name || second.driver || ''));
    });
  }
  function teamMetricCards(team) {
    const card = (label, value) => '<article><strong>' + value + '</strong><span>' + label + '</span></article>';
    return '<div class="team-stat-grid team-season-summary">' + card('Constructors position', 'P' + team.position) + card('Constructors points', constructorsPoints(team.seasonPoints)) + card('Average points', constructorsPoints(team.averagePoints)) + card('Total driver points', number.format(team.totalDriverPoints)) + card('Wins', team.wins) + card('Podiums', team.podiums) + card('Poles', team.poles) + card('Fastest laps', team.fastestLaps) + card('Laps led', team.lapsLed) + card('Average finish', average(team.avgFinish)) + card('Average qualifying', average(team.avgQualifying)) + card('Best finish', position(team.bestFinish)) + card('Best qualifying', position(team.bestQualifying)) + '</div>';
  }
  function renderTeamProgression(season, selectedTeamId) {
    const { teams } = teamSeasonData(season);
    const rounds = getArchiveRounds(season).filter(({ index }) => season.drivers.some((driver) => enhResultHasFinish(driver.results[index])));
    if (!rounds.length || !teams.length) return '<p class="no-profile">No completed team rounds are available for a progression graph.</p>';
    const metric = state.teamProgressionMetric || 'points';
    const selected = state.teamProgressionMode === 'select';
    const totals = new Map(teams.map((team) => [team.id, 0]));
    const results = new Map(teams.map((team) => [team.id, []]));
    rounds.forEach((round) => {
      teams.forEach((team) => {
        const score = team.roundAverages.find((entry) => entry.index === round.index)?.averagePoints || 0;
        totals.set(team.id, totals.get(team.id) + score);
      });
      teams.slice().sort((a, b) => totals.get(b.id) - totals.get(a.id) || a.name.localeCompare(b.name)).forEach((team, index) => {
        results.get(team.id).push(metric === 'points' ? totals.get(team.id) : index + 1);
      });
    });
    const visible = (id) => !selected || (state.teamProgressionSelected.size ? state.teamProgressionSelected.has(id) : id === selectedTeamId);
    const legend = teams.map((team) => '<button type="button" data-team-progression-driver="' + team.id + '" aria-pressed="' + visible(team.id) + '"><i style="background:' + teamVisual(team).primary + '"></i>' + escapeHtml(team.name) + '</button>').join('');
    return '<div class="team-progression-controls">' + enhProgressionMetricControls('team', metric) +
      '<div class="segmented-controls" role="group" aria-label="Teams to show"><button type="button" data-team-progression-mode="all" aria-pressed="' + !selected + '">All Teams</button><button type="button" data-team-progression-mode="select" aria-pressed="' + selected + '">Select Teams</button></div><div class="team-progression-legend" aria-label="Toggle team lines">' + legend + '</div></div>' +
      enhStandingsChart(rounds, teams.map((team) => ({ name: team.name, color: teamVisual(team).primary, visible: visible(team.id), values: results.get(team.id) })), metric, 'Constructors');
  }
  function renderTeamProfile(team, season) {
    const data = teamSeasonData(season); const contributors = teamSortRows(team.active.map((member) => ({ name: member.name, driver: member.driver, starts: member.driver.completed.length, points: member.driver.points, averagePoints: member.driver.completed.length ? member.driver.points / member.driver.completed.length : null, wins: member.driver.wins, podiums: member.driver.podiums, poles: member.driver.poles, fastestLaps: member.driver.fastestLaps, lapsLed: member.driver.lapsLed, avgFinish: member.driver.avgFinish, avgQualifying: member.driver.avgQualifying })), 'team-contributions', 'points');
    const rounds = getArchiveRounds(season); const raceRows = teamSortRows(rounds.map((round) => { const metric = teamRoundMetric(team, season, round); const rank = teamRoundRankings(season, round).find((row) => row.team.id === team.id)?.teamRank || null; return { round: round.index + 1, track: enhTrackName(round.race), event: round.race.name || 'TBC', avgFinish: metric.avgFinish, averagePoints: metric.averagePoints, lapsLed: metric.lapsLed, teamRank: rank, entries: metric.entries, seasonIndex: seasons.indexOf(season), roundIndex: getArchiveRounds(season).findIndex((item) => item.index === round.index) }; }).filter((row) => row.entries.length), 'team-race-log', 'round');
    const roster = team.members.map((member) => member.driver ? '<article class="team-roster-card"><div>' + teamLogo(team, true) + '<div><h4>' + driverLink(member.name, 'record-driver-link') + '</h4><p>P' + member.driver.championshipPosition + ' · ' + number.format(member.driver.points) + ' pts</p></div></div><dl><div><dt>Avg finish</dt><dd>' + average(member.driver.avgFinish) + '</dd></div><div><dt>Wins</dt><dd>' + member.driver.wins + '</dd></div><div><dt>Podiums</dt><dd>' + member.driver.podiums + '</dd></div><div><dt>Poles</dt><dd>' + member.driver.poles + '</dd></div><div><dt>Fastest laps</dt><dd>' + member.driver.fastestLaps + '</dd></div></dl></article>' : '<article class="team-roster-card is-inactive"><div>' + teamLogo(team, true) + '<div><h4>' + driverLabel(member.name) + '</h4><p>Did not compete in ' + escapeHtml(season.name) + '</p></div></div></article>').join('');
    const contributionRows = contributors.map((row) => '<tr><td>' + driverLink(row.name, 'record-driver-link') + '</td><td>' + row.starts + '</td><td>' + number.format(row.points) + '</td><td>' + average(row.averagePoints) + '</td><td>' + row.wins + '</td><td>' + row.podiums + '</td><td>' + row.poles + '</td><td>' + row.fastestLaps + '</td><td>' + row.lapsLed + '</td><td>' + average(row.avgFinish) + '</td><td>' + average(row.avgQualifying) + '</td></tr>').join('');
    const raceLogRows = raceRows.map((row) => '<tr><td>R' + row.round + '</td><td><button type="button" class="profile-jump-link" data-team-race-season-index="' + row.seasonIndex + '" data-team-race-round-index="' + row.roundIndex + '">' + escapeHtml(row.event) + '</button><small>' + escapeHtml(row.track) + '</small></td><td>' + average(row.avgFinish) + '</td><td>' + constructorsPoints(row.averagePoints) + '</td><td>' + row.entries.map((entry) => driverLink(entry.name, 'record-driver-link') + ' ' + position(entry.result.position)).join(' · ') + '</td><td>' + row.entries.map((entry) => driverLink(entry.name, 'record-driver-link') + ' ' + position(entry.result.qualifyingPosition)).join(' · ') + '</td><td>' + (row.lapsLed || '—') + '</td><td>' + (row.teamRank ? 'P' + row.teamRank : '—') + '</td></tr>').join('');
    return '<section class="team-profile"><article class="team-profile-hero" style="--team-primary:' + teamVisual(team).primary + ';--team-secondary:' + teamVisual(team).secondary + '"><div class="team-profile-title">' + teamLogo(team) + '<div><p class="eyebrow">' + (data.definition.kind === 'hypothetical' ? 'Hypothetical constructors profile' : 'Official constructors profile') + '</p><h3>' + escapeHtml(team.name) + '</h3><p>P' + team.position + ' in constructors · ' + constructorsPoints(team.averagePoints) + ' average points · ' + team.drivers.length + ' drivers</p></div></div><div class="team-color-key"><span>Team colors</span><i></i><i></i></div></article><section class="team-roster-section"><div class="panel-title"><div><p class="eyebrow">Current roster</p><h3>Team roster</h3></div><p>Driver names open their complete Driver Profile.</p></div><div class="team-roster-grid">' + roster + '</div></section><section class="team-summary-section"><div class="panel-title"><div><p class="eyebrow">' + escapeHtml(season.name) + '</p><h3>Team season summary</h3></div><p>Constructors points are added from each round’s active-driver average.</p></div>' + teamMetricCards(team) + '</section><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Every driver</p><h3>Driver contributions</h3></div><p>Click a heading to sort.</p></div><div class="mini-table-shell"><table class="profile-table team-contributions-table"><thead><tr>' + teamSortHeader('Driver', 'name', 'team-contributions') + teamSortHeader('Starts', 'starts', 'team-contributions') + teamSortHeader('Points', 'points', 'team-contributions') + teamSortHeader('Avg. points', 'averagePoints', 'team-contributions') + teamSortHeader('Wins', 'wins', 'team-contributions') + teamSortHeader('Podiums', 'podiums', 'team-contributions') + teamSortHeader('Poles', 'poles', 'team-contributions') + teamSortHeader('Fastest laps', 'fastestLaps', 'team-contributions') + teamSortHeader('Laps led', 'lapsLed', 'team-contributions') + teamSortHeader('Avg. finish', 'avgFinish', 'team-contributions') + teamSortHeader('Avg. qualifying', 'avgQualifying', 'team-contributions') + '</tr></thead><tbody>' + (contributionRows || '<tr><td colspan="11">No active driver contributions are recorded.</td></tr>') + '</tbody></table></div></section><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Round by round</p><h3>Team race results</h3></div><p>Race names jump directly to Race Results. Click a heading to sort.</p></div><div class="mini-table-shell"><table class="profile-table team-race-log"><thead><tr>' + teamSortHeader('Round', 'round', 'team-race-log') + teamSortHeader('Track', 'track', 'team-race-log') + teamSortHeader('Avg. finish', 'avgFinish', 'team-race-log') + teamSortHeader('Avg. points', 'averagePoints', 'team-race-log') + '<th>Individual finishes</th><th>Individual qualifying</th>' + teamSortHeader('Laps led', 'lapsLed', 'team-race-log') + teamSortHeader('Team rank', 'teamRank', 'team-race-log') + '</tr></thead><tbody>' + (raceLogRows || '<tr><td colspan="8">No team race results are recorded.</td></tr>') + '</tbody></table></div></section><section class="profile-panel team-progression-panel"><div class="panel-title"><div><p class="eyebrow">Round by round</p><h3>Constructors Championship Progression</h3></div><p>Switch between constructors position and running points after each completed race.</p></div>' + renderTeamProgression(season, team.id) + '</section></section>';
  }
  function teamH2HRaceData(teamA, teamB, scope) {
    const seasonsToUse = scope === 'career' ? teamSeasonOptions() : [seasons.find((season) => season.id === scope)].filter(Boolean); const results = [];
    seasonsToUse.forEach((season) => getArchiveRounds(season).forEach((round) => { const a = teamRoundMetric(teamA, season, round); const b = teamRoundMetric(teamB, season, round); if (a.starters && b.starters) results.push({ season, round, a, b, outcome: a.avgFinish < b.avgFinish ? 'a' : a.avgFinish > b.avgFinish ? 'b' : 'tie' }); }));
    const streak = (key) => { let longest = 0; let current = 0; let start = null; let longestStart = null; let longestEnd = null; results.forEach((row) => { if (row.outcome === key) { if (!current) start = row; current += 1; if (current > longest) { longest = current; longestStart = start; longestEnd = row; } } else current = 0; }); return { length: longest, start: longestStart, end: longestEnd }; };
    const current = (() => { let outcome = results[results.length - 1]?.outcome; if (!outcome || outcome === 'tie') return { outcome: 'tie', length: 0 }; let length = 0; for (let index = results.length - 1; index >= 0 && results[index].outcome === outcome; index -= 1) length += 1; return { outcome, length }; })();
    return { results, aWins: results.filter((row) => row.outcome === 'a').length, bWins: results.filter((row) => row.outcome === 'b').length, ties: results.filter((row) => row.outcome === 'tie').length, aStreak: streak('a'), bStreak: streak('b'), current };
  }
  function teamH2HPeriod(streak) { return streak.length ? escapeHtml(streak.start.season.name + ' R' + (streak.start.round.index + 1) + ' – ' + streak.end.season.name + ' R' + (streak.end.round.index + 1)) : '—'; }
  function renderTeamHeadToHead(season) {
    const data = teamSeasonData(season); const scope = state.teamH2HScope || season.id; if (!data.teams.some((team) => team.id === state.teamH2HA)) state.teamH2HA = data.teams[0]?.id; if (!data.teams.some((team) => team.id === state.teamH2HB) || state.teamH2HB === state.teamH2HA) state.teamH2HB = data.teams.find((team) => team.id !== state.teamH2HA)?.id;
    const first = data.teams.find((team) => team.id === state.teamH2HA); const second = data.teams.find((team) => team.id === state.teamH2HB); if (!first || !second) return '<p class="no-profile">At least two teams are needed for a team comparison.</p>';
    const a = teamCombinedStats(first.id, scope); const b = teamCombinedStats(second.id, scope); const h2h = teamH2HRaceData(first, second, scope); const metricRows = [['Wins', 'wins'], ['Podiums', 'podiums'], ['Poles', 'poles'], ['Fastest laps', 'fastestLaps'], ['Laps led', 'lapsLed'], ['Average finish', 'avgFinish'], ['Average qualifying', 'avgQualifying'], ['Average points', 'averagePoints'], ['Constructors championships', 'championships'], ['Race wins', 'wins'], ['Best finish', 'bestFinish'], ['Best qualifying', 'bestQualifying']]; const lowWins = new Set(['avgFinish', 'avgQualifying', 'bestFinish', 'bestQualifying']);
    const comparison = metricRows.map(([label, key]) => { const left = a[key] === Infinity ? null : a[key]; const right = b[key] === Infinity ? null : b[key]; const leftLead = Number.isFinite(left) && Number.isFinite(right) && (lowWins.has(key) ? left < right : left > right); const rightLead = Number.isFinite(left) && Number.isFinite(right) && (lowWins.has(key) ? right < left : right > left); const display = (value, metric) => ['avgFinish', 'avgQualifying', 'averagePoints'].includes(metric) ? average(value) : ['bestFinish', 'bestQualifying'].includes(metric) ? position(value) : number.format(value || 0); return '<tr><th scope="row">' + label + '</th><td class="' + (leftLead ? 'team-leading-cell' : '') + '">' + display(left, key) + '</td><td class="' + (rightLead ? 'team-leading-cell' : '') + '">' + display(right, key) + '</td></tr>'; }).join('');
    const options = data.teams.map((team) => '<option value="' + team.id + '">' + escapeHtml(team.name) + '</option>').join('');
    return '<section class="team-h2h-panel"><div class="team-comparison-controls"><label><span>Compare</span><select data-team-h2h="a">' + options.replace('value="' + first.id + '"', 'value="' + first.id + '" selected') + '</select></label><label><span>With</span><select data-team-h2h="b">' + options.replace('value="' + second.id + '"', 'value="' + second.id + '" selected') + '</select></label><label><span>View</span><select data-team-h2h-scope><option value="career"' + (scope === 'career' ? ' selected' : '') + '>Career</option>' + teamSeasonOptions().map((item) => '<option value="' + item.id + '"' + (scope === item.id ? ' selected' : '') + '>' + escapeHtml(item.name) + '</option>').join('') + '</select></label></div><div class="team-comparison-header"><div>' + teamLogo(first, true) + teamLink(first) + '</div><span>VS</span><div>' + teamLogo(second, true) + teamLink(second) + '</div></div><div class="mini-table-shell"><table class="profile-table team-h2h-table"><thead><tr><th>Statistic</th><th>' + escapeHtml(first.name) + '</th><th>' + escapeHtml(second.name) + '</th></tr></thead><tbody>' + comparison + '</tbody></table></div><div class="team-h2h-results"><article><span>Race Head-to-Head</span><strong>' + escapeHtml(first.name) + ' ' + h2h.aWins + '–' + h2h.bWins + ' ' + escapeHtml(second.name) + (h2h.ties ? ' (' + h2h.ties + ' ties)' : '') + '</strong><small>Lower team average finishing position wins each shared round.</small></article><article><span>Largest winning streak</span><strong>' + escapeHtml(first.name) + ': ' + h2h.aStreak.length + ' · ' + escapeHtml(second.name) + ': ' + h2h.bStreak.length + '</strong><small>' + teamH2HPeriod(h2h.aStreak) + ' · ' + teamH2HPeriod(h2h.bStreak) + '</small></article><article><span>Current streak</span><strong>' + (h2h.current.outcome === 'tie' ? 'No active streak' : escapeHtml(h2h.current.outcome === 'a' ? first.name : second.name) + ' · ' + h2h.current.length) + '</strong><small>Only races both teams started are counted.</small></article></div></section>';
  }
  function teamLongestSeasonStreak(team, season, predicate) { let best = 0; let current = 0; getArchiveRounds(season).forEach((round) => { const metric = teamRoundMetric(team, season, round); if (metric.starters && predicate(metric)) { current += 1; best = Math.max(best, current); } else current = 0; }); return best; }
  function renderTeamRecords(season) {
    const careerRows = teamSeasonData(season).teams.map((team) => ({ ...teamCombinedStats(team.id, 'career'), name: team.name })); const seasonRows = teamSeasonOptions().flatMap((item) => teamSeasonData(item).teams.map((team) => ({ ...team, name: team.name, season: item.name, consecutiveWins: teamLongestSeasonStreak(team, item, (metric) => metric.entries.some((entry) => entry.result.position === 1)), consecutivePodiums: teamLongestSeasonStreak(team, item, (metric) => metric.entries.some((entry) => entry.result.position <= 3)) }))); const raceRows = teamSeasonOptions().flatMap((item) => getArchiveRounds(item).flatMap((round) => teamRoundRankings(item, round).map((row, index, all) => ({ name: row.team.name, team: row.team, season: item.name, round: round.index + 1, lapsLed: row.lapsLed, avgFinish: row.avgFinish, topFive: row.entries.filter((entry) => entry.result.position <= 5).length, topTen: row.entries.filter((entry) => entry.result.position <= 10).length, margin: index === 0 && all[1] ? all[1].avgFinish - row.avgFinish : null }))));
    const table = (scope, title, rows, columns, fallback) => '<section class="profile-panel team-record-panel"><div class="panel-title"><div><p class="eyebrow">Team records</p><h3>' + title + '</h3></div><p>Click a heading to sort.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + columns.map((column) => teamSortHeader(column.label, column.key, scope)).join('') + '</tr></thead><tbody>' + teamSortRows(rows, scope, fallback).map((row) => '<tr>' + columns.map((column) => '<td>' + (column.render ? column.render(row) : escapeHtml(row[column.key] ?? '—')) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div></section>';
    const name = (row) => row.team ? teamLink(row.team, 'team-link') : escapeHtml(row.name); const value = (key) => (row) => key.includes('avg') ? average(row[key]) : key === 'seasonPoints' || key === 'averagePoints' ? constructorsPoints(row[key]) : number.format(row[key] || 0);
    return '<div class="team-records-grid">' + table('team-career-records', 'Career records', careerRows, [{ label: 'Team', key: 'name', render: name }, { label: 'Championships', key: 'championships', render: value('championships') }, { label: 'Wins', key: 'wins', render: value('wins') }, { label: 'Podiums', key: 'podiums', render: value('podiums') }, { label: 'Poles', key: 'poles', render: value('poles') }, { label: 'Fastest laps', key: 'fastestLaps', render: value('fastestLaps') }, { label: 'Laps led', key: 'lapsLed', render: value('lapsLed') }, { label: 'Avg. finish', key: 'avgFinish', render: value('avgFinish') }, { label: 'Avg. qualifying', key: 'avgQualifying', render: value('avgQualifying') }], 'wins') + table('team-season-records', 'Season records', seasonRows, [{ label: 'Team', key: 'name', render: name }, { label: 'Season', key: 'season' }, { label: 'Constructors points', key: 'seasonPoints', render: value('seasonPoints') }, { label: 'Wins', key: 'wins', render: value('wins') }, { label: 'Podiums', key: 'podiums', render: value('podiums') }, { label: 'Poles', key: 'poles', render: value('poles') }, { label: 'Fastest laps', key: 'fastestLaps', render: value('fastestLaps') }, { label: 'Laps led', key: 'lapsLed', render: value('lapsLed') }, { label: 'Avg. finish', key: 'avgFinish', render: value('avgFinish') }, { label: 'Consecutive wins', key: 'consecutiveWins', render: value('consecutiveWins') }, { label: 'Consecutive podiums', key: 'consecutivePodiums', render: value('consecutivePodiums') }], 'seasonPoints') + table('team-race-records', 'Race records', raceRows, [{ label: 'Team', key: 'name', render: name }, { label: 'Season', key: 'season' }, { label: 'Round', key: 'round' }, { label: 'Margin over second', key: 'margin', render: (row) => Number.isFinite(row.margin) ? row.margin.toFixed(2) : '—' }, { label: 'Laps led', key: 'lapsLed', render: value('lapsLed') }, { label: 'Avg. finish', key: 'avgFinish', render: value('avgFinish') }, { label: 'Drivers in Top 5', key: 'topFive', render: value('topFive') }, { label: 'Drivers in Top 10', key: 'topTen', render: value('topTen') }], 'margin') + '</div>';
  }
  function renderTeams() {
    const season = teamSeason(); const data = teamSeasonData(season); const container = elements.teamsContent; if (!container || !data.definition) return;
    if (!data.teams.some((team) => team.id === state.selectedTeamId)) state.selectedTeamId = data.teams[0]?.id || '';
    const view = state.teamsView || 'profile'; const selected = data.teams.find((team) => team.id === state.selectedTeamId); const controls = '<div class="teams-controls"><div class="segmented-controls" aria-label="Teams views"><button type="button" data-teams-view="profile" aria-pressed="' + (view === 'profile') + '">Team Profile</button><button type="button" data-teams-view="head-to-head" aria-pressed="' + (view === 'head-to-head') + '">Team vs Team</button><button type="button" data-teams-view="records" aria-pressed="' + (view === 'records') + '">Team Records</button></div><label><span>Season</span><select data-team-season>' + teamSeasonOptions().map((item) => '<option value="' + item.id + '"' + (item.id === season.id ? ' selected' : '') + '>' + escapeHtml(item.name) + (constructorsTeamsBySeason[item.id].kind === 'hypothetical' ? ' (hypothetical)' : '') + '</option>').join('') + '</select></label></div>';
    const chooser = '<div class="team-chooser" aria-label="Choose a team">' + data.teams.map((team) => '<button type="button" data-team-select="' + team.id + '" aria-pressed="' + (team.id === selected?.id) + '">' + teamLogo(team, true) + '<span>' + escapeHtml(team.name) + '</span><small>P' + team.position + ' · ' + constructorsPoints(team.seasonPoints) + ' pts</small></button>').join('') + '</div>';
    const body = view === 'head-to-head' ? renderTeamHeadToHead(season) : view === 'records' ? renderTeamRecords(season) : selected ? renderTeamProfile(selected, season) : '<p class="no-profile">No team data is available.</p>';
    container.innerHTML = controls + (view === 'profile' ? chooser : '') + body;
  }
  function openTeam(teamId, seasonId = getSeason().id, scroll = true) {
    state.teamSeason = constructorsTeamsBySeason[seasonId] ? seasonId : teamSeasonOptions()[teamSeasonOptions().length - 1]?.id;
    state.selectedTeamId = teamId; state.teamsView = 'profile'; renderTeams();
    if (scroll) previewGo('teams');
  }
  function setupTeams() {
    Object.assign(state, { teamsView: 'profile', teamSeason: constructorsTeamsBySeason[getSeason().id] ? getSeason().id : '5', selectedTeamId: '', teamSorts: {}, teamProgressionMode: 'all', teamProgressionSelected: new Set(), teamH2HA: '', teamH2HB: '', teamH2HScope: '' });
    elements.teamsContent = document.querySelector('#teams-content');
    document.addEventListener('click', (event) => { const team = event.target.closest('[data-team-profile-id]'); if (team) { openTeam(team.dataset.teamProfileId); } });
    elements.teamsContent?.addEventListener('click', (event) => {
      const view = event.target.closest('[data-teams-view]'); const select = event.target.closest('[data-team-select]'); const sort = event.target.closest('[data-team-sort-scope]'); const mode = event.target.closest('[data-team-progression-mode]'); const line = event.target.closest('[data-team-progression-driver]'); const race = event.target.closest('[data-team-race-season-index]');
      if (view) { state.teamsView = view.dataset.teamsView; renderTeams(); return; }
      if (select) { state.selectedTeamId = select.dataset.teamSelect; renderTeams(); return; }
      if (sort) { const scope = sort.dataset.teamSortScope; const key = sort.dataset.teamSortKey; const current = state.teamSorts[scope]; state.teamSorts[scope] = current?.key === key ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' } : { key, direction: teamTableDefaults[key] || 'asc' }; renderTeams(); return; }
      const metric = event.target.closest('[data-team-progression-metric]');
      if (metric) {
        state.teamProgressionMetric = metric.dataset.teamProgressionMetric;
        const panel = metric.closest('.team-progression-panel');
        panel.querySelector('.team-progression-controls').remove();
        panel.querySelector('.championship-progression-chart').remove();
        panel.insertAdjacentHTML('beforeend', renderTeamProgression(teamSeason(), state.selectedTeamId));
        panel.querySelector('[data-team-progression-metric][aria-pressed="true"]')?.focus({ preventScroll: true });
        return;
      }
      if (mode) { state.teamProgressionMode = mode.dataset.teamProgressionMode; if (state.teamProgressionMode === 'select' && !state.teamProgressionSelected.size && state.selectedTeamId) state.teamProgressionSelected.add(state.selectedTeamId); renderTeams(); return; }
      if (line) { state.teamProgressionMode = 'select'; const id = line.dataset.teamProgressionDriver; state.teamProgressionSelected.has(id) ? state.teamProgressionSelected.delete(id) : state.teamProgressionSelected.add(id); renderTeams(); return; }
      if (race) { selectPreviewSeason(Number(race.dataset.teamRaceSeasonIndex)); state.roundIndex = Number(race.dataset.teamRaceRoundIndex); renderSeason(); previewGo('results'); }
    });
    elements.teamsContent?.addEventListener('change', (event) => { if (event.target.matches('[data-team-season]')) { state.teamSeason = event.target.value; state.teamH2HScope = event.target.value; renderTeams(); } if (event.target.matches('[data-team-h2h]')) { if (event.target.dataset.teamH2h === 'a') state.teamH2HA = event.target.value; else state.teamH2HB = event.target.value; renderTeams(); } if (event.target.matches('[data-team-h2h-scope]')) { state.teamH2HScope = event.target.value; renderTeams(); } });
  }
  function teamRacePrediction(season, round) {
    const data = predictionRaceSimulationData(season, round); const teams = constructorsTeamsBySeason[season.id]?.teams || []; const tallies = teams.map(() => ({ win: 0, podium: 0, finish: 0, points: 0, count: 0 }));
    data.finishingOrders.forEach((order, simulation) => {
      const scored = teams.map((team, teamIndex) => { const members = team.drivers.map((name) => data.rows.findIndex((row) => row.name === name)).filter((index) => index >= 0); const positions = members.map((index) => order.indexOf(index) + 1).filter((position) => position > 0); const pole = data.rows[data.poleWinners[simulation]]?.name; const fastest = data.rows[data.fastestLapWinners?.[simulation]]?.name; const points = members.reduce((total, index) => { const name = data.rows[index].name; return total + finishingPoints(season, order.indexOf(index) + 1) + (order[0] === index ? (season.scoring?.mostLapsLed || 0) : 0) + (name === pole ? 1 : 0) + (name === fastest ? 1 : 0); }, 0); return { team, teamIndex, averageFinish: positions.length ? positions.reduce((total, value) => total + value, 0) / positions.length : Infinity, averagePoints: members.length ? points / members.length : 0 }; }).filter((row) => Number.isFinite(row.averageFinish)).sort((a, b) => a.averageFinish - b.averageFinish || b.averagePoints - a.averagePoints);
      scored.forEach((row, rank) => { const tally = tallies[row.teamIndex]; tally.count += 1; tally.finish += row.averageFinish; tally.points += row.averagePoints; tally.win += rank === 0 ? 1 : 0; tally.podium += rank < 3 ? 1 : 0; });
    });
    return teams.map((team, index) => { const tally = tallies[index]; return { team, name: team.name, winProbability: tally.count ? tally.win / tally.count : 0, podiumProbability: tally.count ? tally.podium / tally.count : 0, expectedAvgFinish: tally.count ? tally.finish / tally.count : null, expectedAveragePoints: tally.count ? tally.points / tally.count : null }; }).sort((a, b) => a.expectedAvgFinish - b.expectedAvgFinish || b.winProbability - a.winProbability);
  }
  function renderTeamRacePredictions(season, round) { const rows = teamRacePrediction(season, round); return '<section class="prediction-panel team-predictions-panel"><div class="panel-title"><div><p class="eyebrow">Constructors forecast</p><h3>Team Predictions</h3></div><p>Calculated from the exact driver-level simulations above, then scored as an average among each team’s entered drivers.</p></div><div class="table-shell"><table class="profile-table team-predictions-table"><thead><tr><th>Predicted order</th><th>Team</th><th>Win probability</th><th>Podium probability</th><th>Expected avg. finish</th><th>Expected avg. points</th></tr></thead><tbody>' + rows.map((row, index) => '<tr><td>P' + (index + 1) + '</td><td>' + teamLogo(row.team, true) + teamLink(row.team, 'team-link') + '</td><td>' + predictionPercent(row.winProbability) + '</td><td>' + predictionPercent(row.podiumProbability) + '</td><td>' + average(row.expectedAvgFinish) + '</td><td>' + constructorsPoints(row.expectedAveragePoints) + '</td></tr>').join('') + '</tbody></table></div></section>'; }
  function teamChampionshipPrediction(season) {
    const teams = constructorsTeamsBySeason[season.id]?.teams || []; const rounds = getScheduleRounds(season).filter((round) => !predictionCompletedRound(season, round)); const forecasts = rounds.map((round) => ({ round, rows: predictionRaceRows(season, round) })); const starting = constructorsSeasonStandings(season).teams; const cacheKey = [season.id, ...forecasts.flatMap(({ round, rows }) => rows.map((row) => round.index + ':' + row.name + ':' + row.rating.toFixed(5))), ...starting.map((team) => team.id + ':' + team.seasonPoints.toFixed(6))].join('|'); if (teamChampionshipPredictionCache.has(cacheKey)) return teamChampionshipPredictionCache.get(cacheKey); const tallies = teams.map(() => ({ champion: 0, position: 0, points: 0 })); const simulations = 750; const seed = 'team-championship|' + cacheKey; const random = predictionRandom(seed);
    for (let simulation = 0; simulation < simulations; simulation += 1) { const totals = Object.fromEntries(teams.map((team) => [team.id, starting.find((row) => row.id === team.id)?.seasonPoints || 0])); forecasts.forEach(({ rows: forecast }) => { const sampled = predictionSimulationRows(forecast, random); const order = predictionDrawOrder(sampled, random); const pole = sampled[predictionPick(sampled.map((_, index) => index), sampled, random, 'poleWeight')]?.name; const fastest = sampled[predictionPick(sampled.map((_, index) => index), sampled, random, 'fastestLapWeight')]?.name; teams.forEach((team) => { const members = team.drivers.map((name) => forecast.findIndex((row) => row.name === name)).filter((index) => index >= 0); const points = members.reduce((sum, index) => { const name = forecast[index].name; return sum + finishingPoints(season, order.indexOf(index) + 1) + (order[0] === index ? (season.scoring?.mostLapsLed || 0) : 0) + (name === pole ? 1 : 0) + (name === fastest ? 1 : 0); }, 0); if (members.length) totals[team.id] += points / members.length; }); }); const order = teams.slice().sort((a, b) => totals[b.id] - totals[a.id] || a.name.localeCompare(b.name)); order.forEach((team, index) => { tallies[teams.indexOf(team)].champion += index === 0 ? 1 : 0; tallies[teams.indexOf(team)].position += index + 1; tallies[teams.indexOf(team)].points += totals[team.id]; }); }
    const forecast = teams.map((team, index) => ({ team, championshipProbability: tallies[index].champion / simulations, expectedPosition: tallies[index].position / simulations, expectedPoints: tallies[index].points / simulations })).sort((a, b) => b.championshipProbability - a.championshipProbability || a.expectedPosition - b.expectedPosition);
    teamChampionshipPredictionCache.set(cacheKey, forecast); return forecast;
  }
  function renderTeamChampionshipPredictions(season) { const rows = teamChampionshipPrediction(season); return '<section class="prediction-panel team-predictions-panel"><div class="panel-title"><div><p class="eyebrow">Constructors forecast</p><h3>Constructors Championship Probability</h3></div><p>Every remaining race is simulated with its own driver-level event ratings before team points are averaged.</p></div><div class="table-shell"><table class="profile-table team-predictions-table"><thead><tr><th>Team</th><th>Championship probability</th><th>Expected finishing position</th><th>Expected average points</th></tr></thead><tbody>' + rows.map((row) => '<tr><td>' + teamLogo(row.team, true) + teamLink(row.team, 'team-link') + '</td><td>' + predictionPercent(row.championshipProbability) + '</td><td>' + row.expectedPosition.toFixed(2) + '</td><td>' + constructorsPoints(row.expectedPoints) + '</td></tr>').join('') + '</tbody></table></div></section>'; }
  const renderSeasonPredictionBase = renderSeason;
  renderSeason = function renderSeasonWithPredictions() { renderSeasonPredictionBase(); renderPredictions(); renderTeams(); };
  setupEnhancedArchive();
  Object.assign(state, {
    predictionMode: 'championship', predictionRoundIndex: 0, predictionSortKey: 'championshipProbability', predictionSortDirection: 'desc',
    predictionRaceView: 'full', predictionH2HMode: 'all', predictionH2HAllSortKey: 'closeness', predictionH2HAllSortDirection: 'asc', predictionH2HDriverSortKey: 'closeness', predictionH2HDriverSortDirection: 'asc', predictionH2HDriver: '', predictionH2HFilterDriver: '', predictionH2HVisible: 25
  });
  elements.predictionsContent = document.querySelector('#predictions-content');
  elements.predictionsContent?.addEventListener('click', (event) => {
    const mode = event.target.closest('[data-prediction-mode]'); const raceView = event.target.closest('[data-prediction-race-view]'); const headToHeadMode = event.target.closest('[data-prediction-h2h-mode]'); const headToHeadSort = event.target.closest('[data-prediction-h2h-sort-key]'); const showMore = event.target.closest('[data-prediction-h2h-more]'); const sort = event.target.closest('[data-prediction-sort-key]');
    if (mode) { state.predictionMode = mode.dataset.predictionMode; state.predictionSortKey = mode.dataset.predictionMode === 'race' ? 'winProbability' : 'championshipProbability'; state.predictionSortDirection = 'desc'; renderPredictions(); return; }
    if (raceView) { state.predictionRaceView = raceView.dataset.predictionRaceView; renderPredictions(); return; }
    if (headToHeadMode) { state.predictionH2HMode = headToHeadMode.dataset.predictionH2hMode; renderPredictions(); return; }
    if (headToHeadSort) {
      const key = headToHeadSort.dataset.predictionH2hSortKey; const isAll = state.predictionH2HMode === 'all'; const currentKey = isAll ? state.predictionH2HAllSortKey : state.predictionH2HDriverSortKey; const currentDirection = isAll ? state.predictionH2HAllSortDirection : state.predictionH2HDriverSortDirection;
      const direction = currentKey === key ? (currentDirection === 'asc' ? 'desc' : 'asc') : predictionH2HDefaultDirection(key);
      if (isAll) { state.predictionH2HAllSortKey = key; state.predictionH2HAllSortDirection = direction; state.predictionH2HVisible = 25; } else { state.predictionH2HDriverSortKey = key; state.predictionH2HDriverSortDirection = direction; }
      renderPredictions(); return;
    }
    if (showMore) { state.predictionH2HVisible = (state.predictionH2HVisible || 25) + 25; renderPredictions(); return; }
    if (!sort) return;
    const key = sort.dataset.predictionSortKey;
    if (state.predictionSortKey === key) state.predictionSortDirection = state.predictionSortDirection === 'asc' ? 'desc' : 'asc'; else { state.predictionSortKey = key; state.predictionSortDirection = predictionSortDefaults[key] || 'desc'; }
    renderPredictions();
  });
  elements.predictionsContent?.addEventListener('change', (event) => {
    const season = getSeason();
    if (event.target.matches('[data-prediction-round-select]')) {
      state.predictionRoundIndex = Number(event.target.value); state.predictionSortKey = 'winProbability'; state.predictionSortDirection = 'desc'; state.predictionH2HAllSortKey = 'closeness'; state.predictionH2HAllSortDirection = 'asc'; state.predictionH2HDriverSortKey = 'closeness'; state.predictionH2HDriverSortDirection = 'asc'; state.predictionH2HFilterDriver = ''; state.predictionH2HVisible = 25;
      const eligible = predictionDrivers(season); if (!eligible.includes(state.predictionH2HDriver)) state.predictionH2HDriver = '';
      renderPredictions(); return;
    }
    if (event.target.matches('[data-prediction-h2h-filter-driver]')) { state.predictionH2HFilterDriver = event.target.value; state.predictionH2HVisible = 25; renderPredictions(); return; }
    if (event.target.matches('[data-prediction-h2h-sort-select]')) {
      const key = event.target.value; const isAll = state.predictionH2HMode === 'all';
      if (isAll) { state.predictionH2HAllSortKey = key; state.predictionH2HAllSortDirection = predictionH2HDefaultDirection(key); state.predictionH2HVisible = 25; } else { state.predictionH2HDriverSortKey = key; state.predictionH2HDriverSortDirection = predictionH2HDefaultDirection(key); }
      renderPredictions(); return;
    }
    if (event.target.matches('[data-prediction-h2h-driver]')) { state.predictionH2HDriver = event.target.value; state.predictionH2HDriverSortKey = 'closeness'; state.predictionH2HDriverSortDirection = 'asc'; renderPredictions(); }
  });
  /*
   * Driver Profile controller
   * -------------------------
   * This is intentionally the single active implementation of the Driver
   * Profile. Legacy profile declarations above are intentionally unreachable;
   * this controller is the only active profile navigation and rendering path.
   * It keeps a private, data-derived
   * profile id, view state, URL state, and event surface.
   */
  const driverProfileController = (() => {
    const profileState = {
      driverId: null,
      tab: 'overview',
      raceSeason: 'all',
      sorts: {
        summary: { key: 'seasonIndex', direction: 'desc' },
        h2h: { key: 'raceMeetings', direction: 'desc' },
        car: { key: 'avgFinish', direction: 'asc' },
        log: { key: 'seasonIndex', direction: 'desc' },
        tracks: { key: 'track', direction: 'asc' }
      }
    };
    const sortDirections = {
      summary: { seasonIndex: 'desc', championshipPosition: 'asc', starts: 'desc', points: 'desc', wins: 'desc', podiums: 'desc', poles: 'desc', avgFinish: 'asc' },
      h2h: { opponent: 'asc', raceWins: 'desc', raceMeetings: 'desc', qualWins: 'desc', qualMeetings: 'desc' },
      car: { carClass: 'asc', starts: 'desc', avgFinish: 'asc', avgQualifying: 'asc', wins: 'desc', podiums: 'desc', points: 'desc' },
      log: { seasonIndex: 'desc', roundIndex: 'asc', event: 'asc', position: 'asc', qualifyingPosition: 'asc', positionChange: 'desc', points: 'desc', lapsLed: 'desc', notes: 'desc' },
      tracks: { track: 'asc', starts: 'desc', wins: 'desc', podiums: 'desc', poles: 'desc', fastestLaps: 'desc', lapsLed: 'desc', avgFinish: 'asc', avgQualifying: 'asc' }
    };
    let catalog = null;

    const hasValue = (value) => value !== null && value !== undefined && value !== '';
    const stableProfileId = (name) => 'driver:' + encodeURIComponent(normalizeDriverName(name));
    const valueFor = (row, key) => {
      if (key === 'opponent') return row.opponent?.name || '';
      if (key === 'event') return row.race?.name || '';
      if (key === 'notes') return Number(Boolean(row.pole)) + Number(Boolean(row.fastestLap));
      return row[key];
    };
    const compareRows = (scope, rows) => {
      const sort = profileState.sorts[scope] || { key: Object.keys(sortDirections[scope])[0], direction: 'asc' };
      return rows.slice().sort((first, second) => {
        const a = valueFor(first, sort.key); const b = valueFor(second, sort.key);
        const aMissing = !hasValue(a) || (typeof a === 'number' && !Number.isFinite(a));
        const bMissing = !hasValue(b) || (typeof b === 'number' && !Number.isFinite(b));
        if (aMissing || bMissing) return aMissing === bMissing ? 0 : (aMissing ? 1 : -1);
        const order = typeof a === 'string' ? a.localeCompare(String(b)) : Number(a) - Number(b);
        const tie = String(first.name || first.carClass || first.track || first.opponent?.name || '').localeCompare(String(second.name || second.carClass || second.track || second.opponent?.name || ''));
        return (order || tie) * (sort.direction === 'asc' ? 1 : -1);
      });
    };
    const catalogFor = () => {
      if (catalog) return catalog;
      const records = getCareerDrivers().map((driver) => ({ ...driver, profileId: stableProfileId(driver.name) }));
      catalog = {
        records,
        byId: new Map(records.map((driver) => [driver.profileId, driver])),
        byName: new Map(records.map((driver) => [normalizeDriverName(driver.name), driver]))
      };
      return catalog;
    };
    const resolve = (value) => {
      if (!hasValue(value)) return null;
      const lookup = catalogFor(); const candidate = ['nick collier','driver:nick%20collier'].includes(String(value).toLowerCase())?'Nicholas Collier':String(value);
      return lookup.byId.get(candidate) || lookup.byName.get(normalizeDriverName(candidate) === 'dmitri franco' ? 'gt4' : normalizeDriverName(candidate)) || null;
    };
    const current = () => {
      const lookup = catalogFor();
      const selected = lookup.byId.get(profileState.driverId);
      if (selected) return selected;
      const fallback = lookup.records[0] || null;
      profileState.driverId = fallback?.profileId || null;
      state.selectedDriver = fallback?.name || null;
      return fallback;
    };
    const latestSeason = (driver) => driver?.seasons?.slice().sort((a, b) => b.seasonIndex - a.seasonIndex)[0]?.season?.id || 'all';
    const selectRecord = (candidate, { resetView = false } = {}) => {
      const driver = resolve(candidate) || catalogFor().records[0] || null;
      if (!driver) { profileState.driverId = null; state.selectedDriver = null; return null; }
      const changed = profileState.driverId !== driver.profileId;
      profileState.driverId = driver.profileId;
      state.selectedDriver = driver.name;
      if (changed || resetView) {
        profileState.tab = 'overview';
        profileState.raceSeason = latestSeason(driver);
      }
      if (profileState.raceSeason !== 'all' && !driver.seasons.some((item) => seasonMatchesScope(item.season,profileState.raceSeason))) profileState.raceSeason = latestSeason(driver);
      return driver;
    };
    const syncUrl = (driver) => { if(driver) { previewShow('driver-profile'); previewSave('driver-profile'); } };
    const selectFromUrl = () => {
      const requested = new URLSearchParams(window.location.search).get('driver');
      return selectRecord(requested || profileState.driverId || state.selectedDriver, { resetView: false });
    };
    const metric = (label, value, className = '') => '<div' + (className ? ' class="' + className + '"' : '') + '><strong>' + value + '</strong><span>' + label + '</span></div>';
    const sortHeader = (scope, label, key) => {
      const sort = profileState.sorts[scope]; const active = sort.key === key;
      return '<th><button class="sort-button" type="button" data-driver-profile-sort-scope="' + scope + '" data-driver-profile-sort-key="' + key + '" aria-pressed="' + active + '">' + label + ' <span class="sort-icon" aria-hidden="true">' + (active ? (sort.direction === 'asc' ? '↑' : '↓') : '↕︎') + '</span></button></th>';
    };
    const tabs = () => '<div class="profile-data-tabs" role="tablist" aria-label="Driver profile views">' + [['overview', 'Overview'], ['tracks', 'Tracks'], ['team', 'Team'], ['charts', 'Charts']].map(([id, label]) => '<button type="button" role="tab" data-driver-profile-tab="' + id + '" aria-selected="' + (profileState.tab === id) + '">' + label + '</button>').join('') + '</div>';
    const safeStats = (entries) => getStats(Array.isArray(entries) ? entries : []);
    const summaryRows = (driver) => compareRows('summary', driver.seasons.map(({ season, seasonIndex, entries }) => {
      const stats = safeStats(entries); const standing = getChampionshipFinishingStandings(season).find((entry) => entry.name === driver.name);
      return { season, seasonIndex, championshipPosition: season.eventType==='time-trial'?null:standing?.championshipPosition ?? null, starts: stats.completed.length, points: stats.points, wins: stats.wins, podiums: stats.podiums, poles: stats.poles, avgFinish: stats.avgFinish };
    }));
    const carRows = (driver) => compareRows('car', getCareerCarClasses().map((carClass) => {
      const stats = safeStats(driver.entries.filter((entry) => getCarClass(entry.race || {}) === carClass));
      return { carClass, starts: stats.completed.length, avgFinish: stats.avgFinish, avgQualifying: stats.avgQualifying, wins: stats.wins, podiums: stats.podiums, points: stats.points };
    }).filter((row) => row.starts));
    const raceRows = (driver) => compareRows('log', driver.entries.filter((entry) => enhResultHasFinish(entry) || enhResultHasQualifying(entry)).filter((entry) => seasonMatchesScope(entry.season,profileState.raceSeason)));
    const trackRows = (driver) => {
      const grouped = new Map();
      driver.entries.filter((entry) => enhResultHasFinish(entry) || enhResultHasQualifying(entry)).forEach((entry) => {
        const track = trackHistoryName(entry.race);
        if (!grouped.has(track)) grouped.set(track, []);
        grouped.get(track).push(entry);
      });
      return compareRows('tracks', [...grouped.entries()].map(([track, entries]) => {
        const stats = safeStats(entries); return { track, starts: stats.completed.length, wins: stats.wins, podiums: stats.podiums, poles: stats.poles, fastestLaps: stats.fastestLaps, lapsLed: stats.lapsLed, avgFinish: stats.avgFinish, avgQualifying: stats.avgQualifying };
      }));
    };
    const hero = (driver) => {
      const bests = enhCareerBests(driver.name);
      return '<article class="profile-hero"><div><p class="eyebrow">'+escapeHtml(state.archiveScope==='all'?'Career at a glance':scopeLabel(state.archiveScope))+'</p><h3>' + escapeHtml(displayDriverName(driver.name)) + '</h3><p>' + driver.seasons.length + ' season' + (driver.seasons.length === 1 ? '' : 's') + ' · ' + driver.completed.length + ' race start' + (driver.completed.length === 1 ? '' : 's') + ' · ' + number.format(driver.points) + ' career points</p></div><div class="profile-metrics">' + metric('Wins', driver.wins) + metric('Podiums', driver.podiums) + metric('Poles', driver.poles) + metric('Fastest laps', driver.fastestLaps) + metric('Laps led', driver.lapsLed) + metric('Crown Jewel wins', enhCrownJewelWins(driver.name), 'crown-jewel-metric') + '</div></article>' + driverCurrentTeamCard(driver.name) + enhCareerBestsBox(bests) + tabs();
    };
    const overview = (driver) => {
      const summaries = summaryRows(driver); const cars = carRows(driver); const h2h = compareRows('h2h', getHeadToHead(driver.name)); const races = raceRows(driver);
      const seasonOptions = scopeOptions(profileState.raceSeason);
      return '<div class="profile-layout"><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Season by season</p><h3>Championship summary</h3></div><p>Click a heading to sort.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + sortHeader('summary', 'Season', 'seasonIndex') + sortHeader('summary', 'Finish', 'championshipPosition') + sortHeader('summary', 'Starts', 'starts') + sortHeader('summary', 'Points', 'points') + sortHeader('summary', 'Wins', 'wins') + sortHeader('summary', 'Podiums', 'podiums') + sortHeader('summary', 'Poles', 'poles') + sortHeader('summary', 'Avg. finish', 'avgFinish') + '</tr></thead><tbody>' + (summaries.map((row) => '<tr><td>' + escapeHtml(row.season.name) + '</td><td>' + position(row.championshipPosition) + '</td><td>' + row.starts + '</td><td>' + number.format(row.points) + '</td><td>' + (row.wins || '—') + '</td><td>' + (row.podiums || '—') + '</td><td>' + (row.poles || '—') + '</td><td>' + average(row.avgFinish) + '</td></tr>').join('') || '<tr><td colspan="8">No season results are available.</td></tr>') + '</tbody></table></div></section><section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Against the field</p><h3>Head-to-head</h3></div><p>W-L-T uses shared results only.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + sortHeader('h2h', 'Opponent', 'opponent') + sortHeader('h2h', 'Race W-L-T', 'raceWins') + sortHeader('h2h', 'Races', 'raceMeetings') + sortHeader('h2h', 'Qual. W-L-T', 'qualWins') + sortHeader('h2h', 'Qual.', 'qualMeetings') + '</tr></thead><tbody>' + (h2h.map((row) => '<tr><td>' + driverLink(row.opponent.name, 'record-driver-link') + '</td><td>' + (row.raceMeetings ? recordString(row.raceWins, row.raceLosses, row.raceTies) : '—') + '</td><td>' + (row.raceMeetings || '—') + '</td><td>' + (row.qualMeetings ? recordString(row.qualWins, row.qualLosses, row.qualTies) : '—') + '</td><td>' + (row.qualMeetings || '—') + '</td></tr>').join('') || '<tr><td colspan="5">No shared results recorded.</td></tr>') + '</tbody></table></div></section></div><section class="profile-panel car-average-panel"><div class="panel-title"><div><p class="eyebrow">By car type</p><h3>Average finish by class</h3></div><p>Career results across every archived season.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + sortHeader('car', 'Car class', 'carClass') + sortHeader('car', 'Starts', 'starts') + sortHeader('car', 'Avg. finish', 'avgFinish') + sortHeader('car', 'Avg. qualifying', 'avgQualifying') + sortHeader('car', 'Wins', 'wins') + sortHeader('car', 'Podiums', 'podiums') + sortHeader('car', 'Points', 'points') + '</tr></thead><tbody>' + (cars.map((row) => '<tr><td><strong>' + escapeHtml(row.carClass) + '</strong></td><td>' + row.starts + '</td><td>' + average(row.avgFinish) + '</td><td>' + average(row.avgQualifying) + '</td><td>' + (row.wins || '—') + '</td><td>' + (row.podiums || '—') + '</td><td>' + number.format(row.points) + '</td></tr>').join('') || '<tr><td colspan="7">No classified class results recorded.</td></tr>') + '</tbody></table></div></section><section class="profile-panel race-log-panel"><div class="panel-title"><div><p class="eyebrow">Every race result</p><h3>Complete race log</h3></div><label class="profile-season-filter">Season <select data-driver-profile-season>' + seasonOptions + '</select></label></div><p class="profile-filter-note">Choose a season to view only those races. New seasons appear automatically.</p><div class="mini-table-shell"><table class="profile-table race-log"><thead><tr>' + sortHeader('log', 'Season', 'seasonIndex') + sortHeader('log', 'Round', 'roundIndex') + sortHeader('log', 'Event', 'event') + sortHeader('log', 'Finish', 'position') + sortHeader('log', 'Qual.', 'qualifyingPosition') + sortHeader('log', 'Change', 'positionChange') + sortHeader('log', 'Points', 'points') + sortHeader('log', 'Led', 'lapsLed') + sortHeader('log', 'Notes', 'notes') + '</tr></thead><tbody>' + (races.map((entry) => '<tr><td>' + escapeHtml(entry.season?.name || '—') + '</td><td>R' + (Number(entry.roundIndex) + 1) + '</td><td><button type="button" class="profile-jump-link" data-driver-profile-race-season-index="' + entry.seasonIndex + '" data-driver-profile-race-round-index="' + entry.roundIndex + '">' + escapeHtml(entry.race?.name || 'TBC') + '</button><small>' + escapeHtml(entry.race?.label || 'Round details unavailable') + '</small></td><td>' + position(entry.position) + '</td><td>' + position(entry.qualifyingPosition) + '</td><td class="' + (enhPositionChange(entry) > 0 ? 'movement-positive' : enhPositionChange(entry) < 0 ? 'movement-negative' : '') + '">' + enhChange(enhPositionChange(entry)) + '</td><td>' + (entry.points || '—') + '</td><td>' + (entry.lapsLed || '—') + '</td><td class="race-log-notes">' + (entry.pole ? '<span>Pole</span>' : '') + (entry.fastestLap ? '<span>Fastest lap</span>' : '') + (!entry.pole && !entry.fastestLap ? '—' : '') + '</td></tr>').join('') || '<tr><td colspan="9">No round-by-round results recorded for this filter.</td></tr>') + '</tbody></table></div></section>';
    };
    const tracks = (driver) => {
      const rows = trackRows(driver);
      return '<section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">Track record</p><h3>Results by track</h3></div><p>Click a heading to sort.</p></div><div class="mini-table-shell"><table class="profile-table"><thead><tr>' + sortHeader('tracks', 'Track', 'track') + sortHeader('tracks', 'Starts', 'starts') + sortHeader('tracks', 'Wins', 'wins') + sortHeader('tracks', 'Podiums', 'podiums') + sortHeader('tracks', 'Poles', 'poles') + sortHeader('tracks', 'Fastest laps', 'fastestLaps') + sortHeader('tracks', 'Laps led', 'lapsLed') + sortHeader('tracks', 'Avg. finish', 'avgFinish') + sortHeader('tracks', 'Avg. qualifying', 'avgQualifying') + '</tr></thead><tbody>' + (rows.map((row) => '<tr><td><button type="button" class="profile-jump-link" data-driver-profile-track="' + escapeHtml(row.track) + '">' + escapeHtml(row.track) + '</button></td><td>' + row.starts + '</td><td>' + (row.wins || '—') + '</td><td>' + (row.podiums || '—') + '</td><td>' + (row.poles || '—') + '</td><td>' + (row.fastestLaps || '—') + '</td><td>' + (row.lapsLed || '—') + '</td><td>' + average(row.avgFinish) + '</td><td>' + average(row.avgQualifying) + '</td></tr>').join('') || '<tr><td colspan="9">No track history is available.</td></tr>') + '</tbody></table></div></section>';
    };
    const render = () => {
      const full=current();
      const driver=full&&state.archiveScope!=='all'?{...full,entries:full.entries.filter(e=>seasonMatchesScope(e.season,state.archiveScope)),seasons:full.seasons.filter(x=>seasonMatchesScope(x.season,state.archiveScope)),...getStats(full.entries.filter(e=>seasonMatchesScope(e.season,state.archiveScope)))}:full;
      if (!driver) { elements.driverProfile.innerHTML = '<p class="no-profile">No driver history is available.</p>'; return; }
      if(!driver.completed.length&&state.archiveScope!=='all'){elements.driverProfile.innerHTML='<p class="no-profile">'+driverLabel(driver.name)+' has no recorded starts in '+escapeHtml(scopeLabel(state.archiveScope))+'. Select All seasons for their full profile.</p>';return;}
      if(profileState.raceSeason!=='all'&&!driver.seasons.some(x=>seasonMatchesScope(x.season,profileState.raceSeason)))profileState.raceSeason='all';
      const body = profileState.tab === 'tracks' ? tracks(driver) : profileState.tab === 'team' ? renderDriverTeamStatistics(driver.name) : profileState.tab === 'charts' ? enhProfileChartSvg(driver, enhEntriesWithResult(driver.entries)) : overview(driver);
      elements.driverProfile.innerHTML = hero(driver) + body;
      enhDecorateCrownJewelNames(elements.driverProfile);
    };
    const renderSelector = () => {
      const driver = current();
      elements.driverSelect.innerHTML = catalogFor().records.map((record) => '<option value="' + escapeHtml(record.profileId) + '" data-driver-name="' + escapeHtml(record.name) + '"' + (record.profileId === driver?.profileId ? ' selected' : '') + '>' + escapeHtml(displayDriverName(record.name)) + '</option>').join('');
      elements.driverSelect.value = driver?.profileId || '';
    };
    const open = (value, scroll = true, updateUrl = true) => {
      const found = resolve(value);
      const driver = selectRecord(value, { resetView: Boolean(found && found.profileId !== profileState.driverId) });
      renderSelector(); render();
      if (found && updateUrl) syncUrl(driver);
      if (scroll) previewGo('driver-profile');
      return Boolean(found);
    };
    const onChange = (event) => {
      if (!event.target.matches('[data-driver-profile-season]')) return;
      profileState.raceSeason = event.target.value;
      render();
    };
    const onClick = (event) => {
      const tab = event.target.closest('[data-driver-profile-tab]');
      if (tab) { profileState.tab = tab.dataset.driverProfileTab; render(); return; }
      const sort = event.target.closest('[data-driver-profile-sort-scope]');
      if (sort) {
        const scope = sort.dataset.driverProfileSortScope; const key = sort.dataset.driverProfileSortKey; const currentSort = profileState.sorts[scope];
        if (!currentSort || !sortDirections[scope]?.[key]) return;
        profileState.sorts[scope] = currentSort.key === key ? { key, direction: currentSort.direction === 'asc' ? 'desc' : 'asc' } : { key, direction: sortDirections[scope][key] };
        render(); return;
      }
      const race = event.target.closest('[data-driver-profile-race-season-index]');
      if (race) {
        selectPreviewSeason(Number(race.dataset.driverProfileRaceSeasonIndex));
        const archiveIndex = getScheduleRounds(getSeason()).findIndex((round) => round.index === Number(race.dataset.driverProfileRaceRoundIndex));
        if (archiveIndex >= 0) { state.roundIndex = archiveIndex; renderSeason(); previewGo('results'); }
        return;
      }
      const track = event.target.closest('[data-driver-profile-track]');
      if (track) openTrackDetails(track.dataset.driverProfileTrack);
    };
    elements.driverProfile.addEventListener('change', onChange);
    elements.driverProfile.addEventListener('click', onClick);
    window.addEventListener('popstate', () => { selectFromUrl(); renderSelector(); render(); });
    return { open, render, renderSelector, selectFromUrl, current };
  })();
  function renderProfileSelector() { driverProfileController.renderSelector(); }
  function renderDriverProfile() { driverProfileController.render(); }
  function openDriver(value, scroll = true) { return driverProfileController.open(value, scroll, true); }

  setupTeams();
  window.GTO_LEAGUE = {
    displayDriverName,
    seasons,
    pointsSystem,
    raceChampionshipPoints,
    getArchiveRounds,
    getScheduleRounds,
    calculateStandings,
    getCarClass,
    getRoundLaps,
    predictionDrivers,
    predictionRaceForecast,
    predictionRaceSimulationData,
    predictionHeadToHeadData,
    predictionChampionshipForecast,
    teamRacePrediction,
    teamChampionshipPrediction,
    constructorsSeasonStandings,
    constructorsTeamsBySeason,
    predictionAmericanOdds,
    predictionSeasonId
  };
  // Fantasy renders saved driver keys asynchronously. Apply public labels to
  // its visible text only, leaving pick values, links and stored identities intact.
  const fantasyContent = document.getElementById('fantasy-content');
  if (fantasyContent) {
    const relabelFantasyText = (node) => {
      const relabel = (text) => {
        if (text.parentElement?.closest('script,style,pre,code,textarea')) return;
        const label = text.nodeValue;
        const next = normalizeDriverName(label) === 'gt4'
          ? label.replace(/gt4/i, displayDriverName('GT4'))
          : label.replace(/(\bT[123]:\s*)GT4(?=\s*\()/gi, '$1' + displayDriverName('GT4'));
        if (next !== label) text.nodeValue = next;
      };
      if (node.nodeType === Node.TEXT_NODE) return relabel(node);
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const tree = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      for (let text; (text = tree.nextNode());) relabel(text);
    };
    new MutationObserver((changes) => {
      for (const change of changes) {
        if (change.type === 'characterData') relabelFantasyText(change.target);
        for (const node of change.addedNodes) relabelFantasyText(node);
      }
    }).observe(fantasyContent, { childList: true, subtree: true, characterData: true });
    relabelFantasyText(fantasyContent);
  }
  function buildDriverH2H(seasons,getRounds,scope='all',kind='race',label=name=>name){
    const field=kind==='qualifying'?'qualifyingPosition':'position';
    const selected=seasons.filter(s=>scope==='all'||String(s.id)===String(scope)||s.era===scope||s.series===scope);
    const drivers=new Map(),pairs=new Map();
    const valid=v=>Number.isInteger(Number(v))&&Number(v)>0;
    const ensure=name=>{if(!drivers.has(name))drivers.set(name,{name,label:label(name),starts:0});return drivers.get(name)};
    const key=(a,b)=>JSON.stringify([a,b].sort());
    for(const season of selected)for(const {race,index} of getRounds(season)){
      const rows=season.drivers.flatMap(d=>{
        const r=d.results[index];
        if(!r)return [];
        if(valid(r.position))ensure(d.name).starts++;
        if(!valid(r[field]))return [];
        ensure(d.name);
        return [{name:d.name,position:Number(r[field])}];
      });
      for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
        const a=rows[i],b=rows[j],id=key(a.name,b.name);
        if(!pairs.has(id)){const names=[a.name,b.name].sort();pairs.set(id,{names,wins:[0,0],ties:0,rounds:[]})}
        const p=pairs.get(id),positions=p.names[0]===a.name?[a.position,b.position]:[b.position,a.position];
        if(positions[0]===positions[1])p.ties++;
        else p.wins[positions[0]<positions[1]?0:1]++;
        p.rounds.push({seasonId:String(season.id),season:season.name,round:index+1,race:race.name,positions});
      }
    }
    const names=[...drivers.values()].sort((a,b)=>b.starts-a.starts||a.label.localeCompare(b.label));
    function match(a,b){
      const p=pairs.get(key(a,b));
      if(!p)return null;
      const flipped=p.names[0]!==a;
      return {wins:p.wins[flipped?1:0],losses:p.wins[flipped?0:1],ties:p.ties,meetings:p.rounds.length,
        rounds:p.rounds.map(r=>({...r,positions:flipped?r.positions.slice().reverse():r.positions.slice()}))};
    }
    return {drivers:names,match};
  }
  // Full-field driver matrix. Both axes use the identical start-ranked order.
  let driverH2HScope='all',driverH2HKind='race',driverH2HSelected=null,driverH2HModel=null;
  const driverH2HHost=document.getElementById('driver-h2h-content');
  const driverH2HCache=new Map();
  function driverH2HDetail(){
    const host=document.getElementById('driver-h2h-detail');
    if(!host)return;
    if(!driverH2HSelected){host.innerHTML='<p class="section-note">Select a matchup in the grid to see every shared result.</p>';return;}
    const [a,b]=driverH2HSelected;
    const m=driverH2HModel.match(a,b);
    if(!m){host.innerHTML='';return;}
    const left=driverLabel(a),right=driverLabel(b);
    host.innerHTML=`<section class="profile-panel"><div class="panel-title"><div><p class="eyebrow">${driverH2HKind==='race'?'Race finishes':'Qualifying'}</p><h3>${left} vs ${right}</h3></div><button type="button" class="button" data-driver-h2h-close>Close</button></div>
      <p class="driver-h2h-record">${left} <strong>${m.wins}–${m.losses}</strong> ${right}${m.ties?' · '+m.ties+' tied':''} · ${m.meetings} shared results</p>
      <div class="mini-table-shell"><table class="profile-table"><thead><tr><th>Season / Round</th><th>Race</th><th>${left}</th><th>${right}</th><th>Ahead</th></tr></thead><tbody>
      ${m.rounds.slice().reverse().map(r=>`<tr><td>${escapeHtml(r.season)} · R${r.round}</td><td><a class="profile-jump-link" href="?season=${encodeURIComponent(r.seasonId)}&amp;round=${r.round}#results">${escapeHtml(r.race)}</a></td><td>P${r.positions[0]}</td><td>P${r.positions[1]}</td><td>${r.positions[0]===r.positions[1]?'Tied':r.positions[0]<r.positions[1]?left:right}</td></tr>`).join('')}
      </tbody></table></div></section>`;
  }
  function renderDriverH2H(){
    if(!driverH2HHost)return;
    const cacheKey=driverH2HScope+'|'+driverH2HKind;
    if(!driverH2HCache.has(cacheKey))driverH2HCache.set(cacheKey,buildDriverH2H(seasons,getArchiveRounds,driverH2HScope,driverH2HKind,displayDriverName));
    driverH2HModel=driverH2HCache.get(cacheKey);
    const {drivers,match}=driverH2HModel;
    driverH2HHost.innerHTML=`<div class="driver-h2h-controls"><div class="segmented-controls" aria-label="Head-to-head metric">
      <button type="button" data-driver-h2h-kind="race" aria-pressed="${driverH2HKind==='race'}">Race finishes</button>
      <button type="button" data-driver-h2h-kind="qualifying" aria-pressed="${driverH2HKind==='qualifying'}">Qualifying</button></div>
      <label class="profile-season-filter">Season <select data-driver-h2h-scope>${scopeOptions(driverH2HScope)}</select></label></div>
      <p class="section-note">Read each row against the driver's column. Records show wins–losses (ties if any), using only shared ${driverH2HKind==='race'?'classified race finishes':'qualifying sessions'}. Both axes are ordered by race starts. Tap a matchup for its results.</p>
      <div class="driver-h2h-legend"><span class="h2h-ahead">Winning record</span><span class="h2h-behind">Losing record</span><span class="h2h-even">Tied record</span><span>— No meetings</span></div>
      <div class="driver-h2h-scroll" role="region" aria-label="Driver head-to-head grid" tabindex="0"><table class="driver-h2h-grid" aria-label="Head to head by race starts"><thead><tr><th scope="col" class="driver-h2h-name">Driver / Starts</th>${drivers.map(d=>`<th scope="col" title="${escapeHtml(d.label)} · ${d.starts} starts"><span>${escapeHtml(d.label.split(' ')[0])}</span><small>${d.starts}</small></th>`).join('')}</tr></thead><tbody>
      ${drivers.map(a=>`<tr><th scope="row" class="driver-h2h-name">${driverLink(a.name,'record-driver-link')}<small>${a.starts} starts</small></th>${drivers.map(b=>{
        if(a.name===b.name)return '<td class="h2h-self" aria-label="Same driver">—</td>';
        const m=match(a.name,b.name);
        if(!m)return '<td class="h2h-empty" aria-label="No shared results">—</td>';
        const record=recordString(m.wins,m.losses,m.ties),style=m.wins>m.losses?'h2h-ahead':m.wins<m.losses?'h2h-behind':'h2h-even';
        return `<td class="${style}"><button type="button" data-driver-h2h-a="${escapeHtml(a.name)}" data-driver-h2h-b="${escapeHtml(b.name)}" aria-label="${escapeHtml(a.label+' versus '+b.label+': '+record+', '+m.meetings+' shared results')}" aria-pressed="${driverH2HSelected?.[0]===a.name&&driverH2HSelected?.[1]===b.name}">${record}</button></td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div>
      <div id="driver-h2h-detail" aria-live="polite"></div>`;
    driverH2HDetail();
  }
  if(driverH2HHost){
    driverH2HHost.addEventListener('click',event=>{
      const mode=event.target.closest('[data-driver-h2h-kind]');
      if(mode){driverH2HKind=mode.dataset.driverH2hKind;driverH2HSelected=null;renderDriverH2H();return;}
      const cell=event.target.closest('[data-driver-h2h-a]');
      if(cell){
        driverH2HSelected=[cell.dataset.driverH2hA,cell.dataset.driverH2hB];
        driverH2HHost.querySelectorAll('[data-driver-h2h-a]').forEach(button=>button.setAttribute('aria-pressed',String(button===cell)));
        driverH2HDetail();document.getElementById('driver-h2h-detail')?.scrollIntoView({block:'nearest',behavior:'smooth'});return;
      }
      if(event.target.closest('[data-driver-h2h-close]')){driverH2HSelected=null;driverH2HHost.querySelectorAll('[data-driver-h2h-a]').forEach(button=>button.setAttribute('aria-pressed','false'));driverH2HDetail();}
    });
    driverH2HHost.addEventListener('change',event=>{if(event.target.matches('[data-driver-h2h-scope]')){driverH2HScope=event.target.value;driverH2HSelected=null;renderDriverH2H();}});
  }
  // Recent form uses the last N completed league rounds, not individual-driver starts.
  function buildDriverForm(seasons,getRounds,span=5,label=name=>name,kind='finish'){
    const valid=v=>Number.isInteger(Number(v))&&Number(v)>0;
    const rounds=seasons.flatMap(season=>getRounds(season).filter(({index})=>season.drivers.some(d=>valid(d.results[index]?.position))).map(({race,index})=>({season,race,index})));
    const recent=rounds.slice(-span),past=rounds.slice(0,Math.max(0,rounds.length-span));
    const mean=values=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
    const entries=(name,rounds)=>rounds.flatMap(({season,race,index})=>{
      const r=season.drivers.find(d=>d.name===name)?.results[index];
      return valid(r?.position)||valid(r?.qualifyingPosition)?[{seasonId:String(season.id),season:season.name,round:index+1,race:race.name,finish:valid(r.position)?Number(r.position):null,qualifying:valid(r.qualifyingPosition)?Number(r.qualifyingPosition):null}]:[];
    });
    const field=kind==='qualifying'?'qualifying':'finish';
    const metric=kind==='qualifying'?'avgQualifying':'avgFinish';
    const names=[...new Set(recent.flatMap(({season})=>season.drivers.map(d=>d.name)))];
    const rows=names.flatMap(name=>{
      const latest=entries(name,recent),history=entries(name,past);
      const active=latest.filter(r=>r[field]!==null),priorActive=history.filter(r=>r[field]!==null);
      if(!active.length)return [];
      const finishes=latest.filter(r=>r.finish!==null),qualifications=latest.filter(r=>r.qualifying!==null);
      const avgFinish=mean(finishes.map(r=>r.finish)),avgQualifying=mean(qualifications.map(r=>r.qualifying));
      const prior=mean(priorActive.map(r=>r[field])),current=kind==='qualifying'?avgQualifying:avgFinish;
      return [{name,label:label(name),starts:active.length,avgFinish,avgQualifying,prior,priorStarts:priorActive.length,change:prior===null?null:prior-current,
        wins:finishes.filter(r=>r.finish===1).length,podiums:finishes.filter(r=>r.finish<=3).length,
        poles:qualifications.filter(r=>r.qualifying===1).length,top3:qualifications.filter(r=>r.qualifying<=3).length,
        recent:latest}];
    }).sort((a,b)=>a[metric]-b[metric]||b.starts-a.starts||a.label.localeCompare(b.label));
    return {rows,recent:recent.map(({season,race,index})=>({season:season.name,round:index+1,race:race.name}))};
  }
  const driverFormHost=document.getElementById('driver-form-content');
  let formSpan=5,formKind='finish',formSort='avgFinish',formDirection=1,formSelected=null;
  const formCache=new Map();
  function driverFormColumns(kind){
    const q=kind==='qualifying';
    return [['label','Driver',1],['starts',q?'Sessions':'Starts',-1],[q?'avgQualifying':'avgFinish',q?'Avg. qualifying':'Avg. finish',1],['prior','Prior career avg.',1],['change','Form change',-1],[q?'poles':'wins',q?'Poles':'Wins',-1],[q?'top3':'podiums',q?'Top 3 starts':'Podiums',-1],[q?'avgFinish':'avgQualifying',q?'Avg. finish':'Avg. qualifying',1]];
  }
  function renderDriverForm(){
    if(!driverFormHost)return;
    const q=formKind==='qualifying',metric=q?'avgQualifying':'avgFinish',columns=driverFormColumns(formKind);
    const cacheKey=state.archiveScope+'|'+formSpan+'|'+formKind;
    if(!formCache.has(cacheKey))formCache.set(cacheKey,buildDriverForm(scopedSeasons(),getArchiveRounds,formSpan,displayDriverName,formKind));
    const model=formCache.get(cacheKey),ranked=model.rows;
    const sorted=ranked.slice().sort((a,b)=>{
      const av=a[formSort],bv=b[formSort];
      if(av===null||bv===null)return av===bv?0:av===null?1:-1;
      return (typeof av==='string'?av.localeCompare(bv):av-bv)*formDirection||b.starts-a.starts||a.label.localeCompare(b.label);
    });
    const fmt=v=>v===null?'—':v.toFixed(2);
    const delta=v=>v===null?'—':Math.abs(v)<0.005?'0.00':(v>0?'+':'−')+Math.abs(v).toFixed(2);
    const trendClass=v=>v===null||Math.abs(v)<0.005?'form-neutral':v>0?'form-positive':'form-negative';
    const eligible=ranked.filter(r=>r.starts>=2&&r.priorStarts>=2);
    const improved=eligible.slice().sort((a,b)=>b.change-a.change)[0],first=model.recent[0],last=model.recent.at(-1);
    const countLabel=q?'sessions':'starts';
    const avgCell=(r,key)=>{
      const k=key==='avgQualifying'?'qualifying':'finish',name=k==='qualifying'?'qualifying':'finishing';
      if(r[key]===null)return '—';
      const opened=formSelected?.name===r.name&&formSelected?.key===k;
      return `<button type="button" class="form-average-button" data-form-detail="${escapeHtml(r.name)}" data-form-detail-key="${k}" aria-expanded="${opened}" aria-label="${driverLabel(r.name)}: average ${name} position ${fmt(r[key])}, show recent ${name} positions"><strong>${fmt(r[key])}</strong><span aria-hidden="true">${opened?'▴':'▾'}</span></button>`;
    };
    driverFormHost.innerHTML=`
      <div class="driver-form-controls"><div class="segmented-controls" aria-label="Driver form metric">${[['finish','Finishing'],['qualifying','Qualifying']].map(([key,label])=>`<button type="button" data-form-kind="${key}" aria-pressed="${formKind===key}">${label}</button>`).join('')}</div><div class="segmented-controls" aria-label="Recent races">${[3,5,10].map(n=>`<button type="button" data-form-span="${n}" aria-pressed="${n===formSpan}">Last ${n} races</button>`).join('')}</div><p class="section-note">${first?escapeHtml(first.season+' R'+first.round+' to '+last.season+' R'+last.round):'No completed races'}</p></div>
      <p class="section-note driver-form-explain">Form uses the last ${model.recent.length} completed league races across all seasons. Prior career average excludes those races. Positive change means an improved average ${q?'qualifying':'finishing'} position. Missing results are excluded from averages. Select either average for its recent positions.</p>
      <div class="driver-form-highlights"><article><small>Best recent average ${q?'qualifying':'finish'}</small><strong>${ranked[0]?driverLabel(ranked[0].name):'—'}</strong><span>${ranked[0]?fmt(ranked[0][metric])+' · '+ranked[0].starts+'/'+model.recent.length+' '+countLabel:'No results'}</span></article><article><small>Most improved ${q?'qualifier':'finisher'}</small><strong>${improved?.change>0?driverLabel(improved.name):'—'}</strong><span class="form-positive">${improved?.change>0?delta(improved.change)+' positions · '+improved.starts+' '+countLabel:'No positive change with 2+ recorded positions in both periods'}</span></article></div>
      <div class="table-shell driver-form-shell"><table class="profile-table driver-form-table"><thead><tr><th scope="col">Form rank</th>${columns.map(([key,label])=>`<th scope="col" aria-sort="${formSort===key?(formDirection===1?'ascending':'descending'):'none'}"><button type="button" class="sort-button" data-form-sort="${key}">${label} <span aria-hidden="true">${formSort===key?(formDirection===1?'↑':'↓'):'↕'}</span></button></th>`).join('')}</tr></thead><tbody>
      ${sorted.map(r=>{
        const rank=ranked.findIndex(x=>x[metric]===r[metric])+1;
        const values=columns.map(([key])=>{
          if(key==='label')return `<th scope="row">${driverLink(r.name,'record-driver-link')}</th>`;
          if(key==='starts')return `<td>${r.starts}/${model.recent.length}</td>`;
          if(key==='avgFinish'||key==='avgQualifying')return `<td>${avgCell(r,key)}</td>`;
          if(key==='prior')return `<td>${fmt(r.prior)}<small>${r.priorStarts} ${countLabel}</small></td>`;
          if(key==='change')return `<td class="${trendClass(r.change)}"><strong>${delta(r.change)}</strong></td>`;
          return `<td>${r[key]}</td>`;
        }).join('');
        const k=formSelected?.name===r.name?formSelected.key:null;
        const detail=k?`<tr class="form-detail-row"><td colspan="9"><div><strong>${driverLabel(r.name)} · ${k==='qualifying'?'Qualifying':'Finishing'} positions (newest first)</strong><ul>${r.recent.slice().reverse().map(x=>`<li><a class="profile-jump-link" href="?season=${encodeURIComponent(x.seasonId)}&amp;round=${x.round}#results">${escapeHtml(x.season+' · R'+x.round+' · '+x.race)}</a><span>${x[k]===null?'Not recorded':'P'+x[k]}</span></li>`).join('')}</ul></div></td></tr>`:'';
        return `<tr><td>${rank}</td>${values}</tr>${detail}`;
      }).join('')||'<tr><td colspan="9">No completed race results.</td></tr>'}</tbody></table></div>`;
  }
  if(driverFormHost)driverFormHost.addEventListener('click',event=>{
    const span=event.target.closest('[data-form-span]'),kind=event.target.closest('[data-form-kind]'),sort=event.target.closest('[data-form-sort]'),detail=event.target.closest('[data-form-detail]');
    if(span){formSpan=Number(span.dataset.formSpan);formSelected=null;}
    else if(kind){formKind=kind.dataset.formKind;formSort=formKind==='qualifying'?'avgQualifying':'avgFinish';formDirection=1;formSelected=null;}
    else if(sort){const key=sort.dataset.formSort;if(key===formSort)formDirection=-formDirection;else{formSort=key;formDirection=driverFormColumns(formKind).find(c=>c[0]===key)[2];}}
    else if(detail){const {formDetail:name,formDetailKey:key}=detail.dataset;formSelected=formSelected?.name===name&&formSelected?.key===key?null:{name,key};}
    else return;
    renderDriverForm();
    const selector=span?'[data-form-span="'+formSpan+'"]':kind?'[data-form-kind="'+formKind+'"]':sort?'[data-form-sort="'+formSort+'"]':null;
    if(selector)driverFormHost.querySelector(selector)?.focus({preventScroll:true});
    if(detail)Array.from(driverFormHost.querySelectorAll('[data-form-detail]')).find(b=>b.dataset.formDetail===detail.dataset.formDetail&&b.dataset.formDetailKey===detail.dataset.formDetailKey)?.focus({preventScroll:true});
  });

  // Route the archive panels without changing Fantasy account state.
  const previewGroups={
    top:[['top','Home']],
    'daily-games':[['daily-games','Daily Games']],
    standings:[['standings','Standings']],
    results:[['results','Results'],['schedule','Schedule'],['all-races','All Races']],
    'track-history':[['track-history','Track History']],
    'car-stats':[['car-stats','Car Stats']],
    'driver-profile':[['driver-profile','Profiles'],['comparison','Compare'],['driver-head-to-head','Head to Head'],['driver-form','Driver Form']],
    teams:[['teams','Teams']],
    'power-rankings':[['power-rankings','Power Rankings'],['predictions','Predictions']],
    records:[['records','Records']],
    'fantasy-league':[['fantasy-league','Fantasy']]
  };
  const previewPanels=new Map(Object.entries(previewGroups).flatMap(([group,views])=>views.map(([id])=>[id,group])));
  const previewSubnav=document.getElementById('preview-subnav');
  const previewNav=document.querySelector('.site-header nav');
  const previewHome=document.getElementById('preview-home-cards');
  let previewCurrent='top';
  const escape=escapeHtml;
  const previewLabel = (race)=> String(race?.name||'Track TBD');
  // Career targets are recalculated from classified results, never predictions.
  function buildRecordWatch(seasons, getArchive, getSchedule, label=name=>name, limit=6) {
    const sorted=seasons.slice().sort((a,b)=>(a.archiveIndex??Number(a.id))-(b.archiveIndex??Number(b.id)));
    const latestSeason=sorted.at(-1);
    const completed=sorted.flatMap(season=>getArchive(season).map(({race,index})=>({
      season,race,index,entries:season.drivers.map(d=>({name:d.name,r:d.results[index]}))
        .filter(({r})=>Number.isInteger(Number(r?.position))&&Number(r?.position)>0)
    })).filter(e=>e.entries.length));
    const latest=completed.at(-1);
    const upcoming=latestSeason?getSchedule(latestSeason).find(({index})=>!completed.some(e=>e.season.id===latestSeason.id&&e.index===index)):null;
    const next=upcoming?{seasonId:String(latestSeason.id),season:latestSeason.name,round:upcoming.index+1,race:upcoming.race.name}:null;
    if(!latest||!next)return {next,items:[]};
    const metrics=[
      {key:'wins',one:'win',many:'wins',max:2,step:5,min:3},
      {key:'podiums',one:'podium',many:'podiums',max:2,step:5,min:5},
      {key:'poles',one:'pole',many:'poles',max:2,step:5,min:3},
      {key:'fastest',one:'fastest lap',many:'fastest laps',max:2,step:5,min:3},
      {key:'led',one:'lap led',many:'laps led',max:10,step:50,min:30}
    ];
    const totals=new Map();
    completed.forEach(event=>event.entries.forEach(({name,r})=>{
      const t=totals.get(name)||{name,starts:0,wins:0,podiums:0,poles:0,fastest:0,led:0,streak:0,bestStreak:0};
      t.starts++;t.wins+=Number(Number(r.position)===1);t.podiums+=Number(Number(r.position)<=3);
      t.poles+=Number(Boolean(r.pole));t.fastest+=Number(Boolean(r.fastestLap));
      t.led+=Math.max(0,Number(r.lapsLed)||0);
      t.streak=Number(r.position)<=3?t.streak+1:0;t.bestStreak=Math.max(t.bestStreak,t.streak);
      totals.set(name,t);
    }));
    // Watch drivers in the latest five completed league rounds. Participation next round isn't assumed.
    const active=new Set(completed.slice(-5).flatMap(event=>event.entries.map(e=>e.name)));
    const latestDrivers=new Set(latest.entries.map(e=>e.name));
    const ordinal=n=>n===1?'1st':n===2?'2nd':n===3?'3rd':n+'th';
    const asList=names=>names.length===1?label(names[0]):names.length===2?names.map(label).join(' and '):names.length+' drivers';
    const values=[...totals.values()],candidates=[];
    const add=(driver,metric,type,current,target,title,detail,priority,more={})=>{
      const gap=target-current;
      if(gap<=0)return;
      candidates.push({name:driver.name,driver:label(driver.name),metric,type,current,target,gap,title,detail,priority:priority+(latestDrivers.has(driver.name)?2:0),...more});
    };
    for(const m of metrics){
      const board=values.filter(t=>t[m.key]>0).sort((a,b)=>b[m.key]-a[m.key]);
      const rank=x=>1+board.filter(t=>t[m.key]>x).length;
      for(const t of values.filter(t=>active.has(t.name)&&t[m.key]>=m.min)){
        const current=t[m.key],person=label(t.name);
        const higher=board.find(t=>t[m.key]===Math.min(...board.filter(x=>x[m.key]>current).map(x=>x[m.key])));
        if(higher){
          const target=higher[m.key],place=rank(target),gap=target-current;
          if(place<=5&&gap<=m.max){
            const names=board.filter(x=>x[m.key]===target).map(x=>x.name),noun=gap===1?m.one:m.many;
            add(t,m.key,place===1?'Record chase':'Top-five chase',current,target,
              person+' is '+gap+' '+noun+' away from tying '+(place===1?'the all-time record':'for '+ordinal(place)+' all-time'),
              asList(names)+' '+(names.length===1?'has':'have')+' '+target+' career '+m.many+'. '+(gap===1||m.key==='led'?'Could tie with enough in the next race.':'Needs '+gap+' more across future races.'),
              (place===1?95:72)-gap*5-place+(m.key==='wins'?5:0),{place,holders:names});
          }
        }
        // Round career totals are milestones, not claims of rank or first-ever achievement.
        const target=(Math.floor(current/m.step)+1)*m.step,gap=target-current;
        if(gap<=m.max&&rank(target)<=5){
          add(t,m.key,'Career milestone',current,target,person+' is '+gap+' '+(gap===1?m.one:m.many)+' away from '+target+' career '+m.many,
            'A career milestone. '+(gap===1||m.key==='led'?'Could reach it with enough in the next race.':'Requires '+gap+' more across future races.'),50-gap*3,{place:rank(target)});
        }
      }
    }
    const streakRecord=Math.max(0,...values.map(t=>t.bestStreak));
    if(streakRecord>=3){
      for(const t of values.filter(t=>active.has(t.name)&&t.streak>0&&t.streak>=streakRecord-2)){
        const current=t.streak,target=current===streakRecord?streakRecord+1:streakRecord,gap=target-current;
        const holders=values.filter(x=>x.bestStreak===streakRecord).map(x=>x.name);
        add(t,'streak',target>streakRecord?'Record extension':'Streak chase',current,target,
          label(t.name)+(target>streakRecord?' can extend the consecutive-podium record to '+target: ' is '+gap+' podium'+(gap===1?'':'s')+' away from tying the consecutive-podium record'),
          'Current record: '+streakRecord+' straight podiums by '+asList(holders)+'. '+(gap===1?'A podium on their next start is enough.':'Needs '+gap+' straight podiums in their next starts.'),target>streakRecord?110:88-gap*4,{holders});
      }
    }
    candidates.sort((a,b)=>b.priority-a.priority||a.gap-b.gap||a.title.localeCompare(b.title));
    const chosen=[],names=new Set(),groups=new Set();
    // Prefer variety across drivers and record categories before using another target by the same driver.
    for(const passes of [0,1,2])for(const item of candidates){
      const key=item.name+'|'+item.metric;
      if(chosen.length>=limit)break;
      if(chosen.includes(item)||groups.has(key)||(passes===0&&(names.has(item.name)||chosen.some(other=>other.metric===item.metric)))||(passes===1&&names.has(item.name)))continue;
      chosen.push(item);names.add(item.name);groups.add(key);
    }
    return {next,items:chosen};
  }
  function renderRecordWatch(){
    const host=document.getElementById('record-watch-list'),context=document.getElementById('record-watch-race');
    if(!host||!context)return;
    const {next,items}=buildRecordWatch(seasons,getArchiveRounds,getScheduleRounds,displayDriverName);
    context.innerHTML=next?`<a class="record-watch-schedule" href="?season=${encodeURIComponent(next.seasonId)}#schedule">${escapeHtml(next.season)} · R${next.round} · ${escapeHtml(next.race)}</a>`:'No upcoming race scheduled';
    host.innerHTML=items.length?items.map(item=>`<li class="records-update-card record-watch-card"><div class="record-watch-card-top"><p class="eyebrow">${escapeHtml(item.type)}</p><span class="record-watch-gap">${item.gap} AWAY</span></div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.detail)}</p><div class="record-watch-progress"><div><strong>${item.current}</strong><span> / ${item.target} target</span></div><progress value="${item.current}" max="${item.target}" aria-label="${escapeHtml(item.driver+' progress toward target')}"></progress></div><button type="button" class="record-driver-link record-watch-driver" data-driver-name="${escapeHtml(item.name)}">Driver profile</button></li>`).join(''):`<li class="records-update-card">${next?'No nearby top-five records or milestones for recent drivers.':'Record Watch will return when the next round is scheduled.'}</li>`;
  }

  function renderRecordsUpdate() {
    const list = document.getElementById('records-update-list');
    if (!list) return;
    const updates = window.GTO_RECORDS_UPDATE.collect(seasons, trackHistoryName, 6, displayDriverName);
    const latest = enhAllRounds('all').at(-1);
    if (latest) document.getElementById('records-update-race').textContent = latest.season.name + ' · R' + (latest.roundIndex + 1) + ' · ' + latest.race.name;
    list.innerHTML = updates.map(item => {
      const season = seasons.find(({ id }) => id === item.seasonId);
      const scheduleIndex = getScheduleRounds(season).findIndex(({ index }) => index === item.round - 1);
      return '<li class="records-update-card"><p class="eyebrow">' + escapeHtml(item.category) + '</p><h3>' +
        escapeHtml(item.title) + '</h3><p>' + escapeHtml(item.detail) + '</p><a href="?season=' +
        encodeURIComponent(item.seasonId) + '&amp;round=' + (scheduleIndex + 1) + '#results">' +
        escapeHtml(item.season + ' · R' + item.round + ' · ' + item.race) + '</a></li>';
    }).join('');
    if (!updates.length) list.innerHTML = '<li class="records-update-card">No top-five updates from this race.</li>';
  }
  function previewRenderHome(){
    const season=getSeason();
    const finished=getArchiveRounds(season).filter(({index})=>season.drivers.some(d=>+d.results[index]?.position>0));
    const last=finished.at(-1);
    const next=getScheduleRounds(season).find(({index})=>!finished.some(r=>r.index===index));
    const drops=getStandingsUsePointDrops(season);
    const homeSummaryLimit=5;
    const leaders=calculateStandings(season,{applyChampionshipPointDrops:drops,applyChampionshipBonusPoints:true}).slice(0,homeSummaryLimit);
    const card=(title,tag,body)=>'<article class="preview-card"><header><h2>'+title+'</h2><small>'+tag+'</small></header><div class="preview-card-body">'+body+'</div></article>';
    const finishers=last?season.drivers.map(d=>({name:d.name,position:d.results[last.index]?.position})).filter(d=>d.position>=1&&d.position<=homeSummaryLimit).sort((a,b)=>a.position-b.position):[];
    const results=last?card(season.id==='4'?'Season 4 finale':'Latest results',escape(previewLabel(last.race)),
      '<ol>'+finishers.map(d=>'<li class="preview-card-row"><b>P'+d.position+'</b> '+driverLabel(d.name)+'</li>').join('')+'</ol><a href="#results" data-preview-round="'+getScheduleRounds(season).findIndex(r=>r.index===last.index)+'">Full race results</a>'):'';
    const championship=leaders.length?card(season.aggregate?'Combined standings':season.eventType==='time-trial'?'Time Trial standings':next?'Championship standings':'Final championship',drops?'With drops':'Full points',
      '<ol>'+leaders.map(d=>'<li class="preview-card-row"><b>P'+d.championshipPosition+'</b> '+driverLabel(d.name)+'<span class="score">'+number.format(d.points)+'</span></li>').join('')+'</ol><a href="#standings">Full standings</a>'):'';
    const upcoming=next?card('Next race','Round '+(next.index+1),'<div class="preview-card-row">'+escape(previewLabel(next.race))+'</div><p>Time TBD</p><a href="#schedule">Full season schedule</a>'):'';
    previewHome.innerHTML=upcoming+results+championship+(!last?card('Results','Not posted','<p>Race results and championship standings will appear once rounds are recorded.</p><a href="#results">Open Race Center</a>'):'');
  }
  function setupAllRaces() {
    const list = document.getElementById('all-races-list');
    const rounds = enhAllRounds()
      .filter(({ season, roundIndex }) => season.drivers.some(({ results }) => enhResultHasFinish(results[roundIndex])))
      .sort((a, b) => b.seasonIndex - a.seasonIndex || b.roundIndex - a.roundIndex);
    document.getElementById('all-races-count').textContent = rounds.length +
      ' completed events · '+rounds.filter(r=>r.race.eventType!=='time-trial').length+' races, '+rounds.filter(r=>r.race.eventType==='time-trial').length+' time trials · Newest first';
    list.innerHTML = rounds.map(({ season, race, roundIndex }, index) =>
      '<details class="all-races-entry" data-archive-index="' + index + '"><summary>' +
      '<span class="all-races-round">' + escapeHtml(season.name) + ' · R' + (roundIndex + 1) + '</span> ' +
      '<span class="all-races-name">' + escapeHtml(race.name) + '</span></summary>' +
      '<div class="all-races-result"></div></details>'
    ).join('') || '<p>No completed races have been recorded.</p>';
    if(list._archiveToggle)list.removeEventListener('toggle',list._archiveToggle,true);
    list._archiveToggle=(event) => {
      const details = event.target;
      if (!details.matches('details[data-archive-index]') || !details.open) return;
      const content = details.querySelector('.all-races-result');
      const round = rounds[Number(details.dataset.archiveIndex)];
      if (!round || content.firstElementChild) return;
      content.innerHTML = renderInlineTrackRounds([round], 'all');
      enhDecorateCrownJewelNames(content);
    };list.addEventListener('toggle',list._archiveToggle,true);
  }
  function randomRaceCandidate(rounds, last, random = Math.random) {
    if (!rounds.length) return null;
    const alternatives = rounds.filter(round => round !== last);
    const pool = alternatives.length ? alternatives : rounds;
    return pool[Math.floor(random() * pool.length)];
  }
  function setupRandomRacePicker() {
    const resultsButton = document.getElementById('random-race-results');
    const replayButton = document.getElementById('random-race-replay');
    const status = document.getElementById('random-race-status');
    const rounds = enhAllRounds('all').filter(({ season, roundIndex }) =>
      season.drivers.some(({ results }) => enhResultHasFinish(results[roundIndex])));
    const replayIds = ({ season, roundIndex }) => raceReplayIds[season.id + ':' + (roundIndex + 1)] || [];
    const replayRounds = rounds.filter(round => replayIds(round).length);
    const describe = ({ season, race, roundIndex }) =>
      season.name + ' · R' + (roundIndex + 1) + ' · ' + race.name;
    const url = new URL(location.href);
    const season = seasons.find(s => s.id === url.searchParams.get('season')) || getSeason();
    const initialIndex = getScheduleRounds(season)[Number(url.searchParams.get('round') || 1) - 1]?.index;
    let lastResult = rounds.find(round => round.season === season && round.roundIndex === initialIndex);
    const replayStorageKey = 'gto.lastRandomReplay';
    const replayKey = ({ season, roundIndex }) => season.id + ':' + roundIndex;
    // The random controls explore the entire completed archive, independently
    // of the current standings/results archive period (Season 5 by default).
    const openedReplayStorageKey = 'gto.lastOpenedRandomReplay';
    let lastReplayKey, lastOpenedReplayKey;
    try {
      lastReplayKey = localStorage.getItem(replayStorageKey);
      lastOpenedReplayKey = localStorage.getItem(openedReplayStorageKey);
    } catch {}
    function refreshReplayLink() {
      const alternatives = replayRounds.filter(round => replayKey(round) !== lastOpenedReplayKey);
      const pool = alternatives.length ? alternatives : replayRounds;
      const chosen = randomRaceCandidate(pool, pool.find(round => replayKey(round) === lastReplayKey));
      if (!chosen) return;
      lastReplayKey = replayKey(chosen);
      replayButton.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(replayIds(chosen)[0]);
      try { localStorage.setItem(replayStorageKey, lastReplayKey); } catch {}
    }
    refreshReplayLink();
    // Keep a genuine direct YouTube link for iOS app handoff. If a second
    // tap occurs without leaving the page, choose a different race first.
    replayButton.addEventListener('click', () => {
      if (lastReplayKey === lastOpenedReplayKey) refreshReplayLink();
      lastOpenedReplayKey = lastReplayKey;
      try { localStorage.setItem(openedReplayStorageKey, lastOpenedReplayKey); } catch {}
    });
    let lastResume = -Infinity;
    function refreshOnResume() {
      if (Date.now() - lastResume < 250) return;
      lastResume = Date.now();
      refreshReplayLink();
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refreshOnResume();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) refreshOnResume();
    });
    resultsButton.disabled = !rounds.length;
    resultsButton.addEventListener('click', () => {
      const chosen = randomRaceCandidate(rounds, lastResult);
      if (!chosen) return;
      lastResult = chosen;
      window.GTO_LEAGUE.openArchiveSection('results', { season: chosen.season.id, roundIndex: chosen.roundIndex });
      status.textContent = 'Showing ' + describe(chosen);
    });
  }
  function previewShow(id){
    previewCurrent=id=previewPanels.has(id)?id:'top';
    const group=previewPanels.get(id);
    document.getElementById('random-race-picker').hidden=group!=='results';
    for(const [key] of previewPanels){const panel=document.getElementById(key);if(panel)panel.hidden=key!==id;}
    for(const el of document.querySelectorAll('#main-content>.snapshot,#main-content>.did-you-know-wrap'))el.hidden=true;
    document.querySelector('#main-content>.scoring').hidden=id!=='standings';
    document.querySelector('#main-content>.season-picker').hidden=group==='daily-games'||group==='fantasy-league'||group==='teams'||group==='predictions';
    for(const el of previewNav.querySelectorAll('a')){
      if(el.hash==='#'+group)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
    }
    const views=previewGroups[group].filter(([key,,hidden])=>!hidden||key===id);
    previewSubnav.hidden=views.length<2;
    if(id==='driver-head-to-head'&&!driverH2HModel)renderDriverH2H();
    if(id==='driver-form'&&!driverFormHost?.hasChildNodes())renderDriverForm();
    window.GTO_DAILY?.setActive(id==='daily-games');
    previewSubnav.innerHTML=views.map(([key,label])=>'<a href="#'+key+'"'+(key===id?' aria-current="page"':'')+'>'+label+'</a>').join('');
  }
  function previewSave(id, replace=false){
    const url=new URL(location.href);
    url.hash=id==='top'?'':id;
    if (state.explicitSeason&&!scopeIsAggregate()) url.searchParams.set('season',seasons[state.seasonIndex].id);
    else url.searchParams.delete('season');
    url.searchParams.set('scope',state.archiveScope);
    if (id==='results') url.searchParams.set('round',String(state.roundIndex+1)); else url.searchParams.delete('round');
    if(id==='records'&&state.recordType==='espn')url.searchParams.set('record','espn');else url.searchParams.delete('record');
    if (id==='track-history' && state.trackDetailExplicit && state.selectedTrack) url.searchParams.set('track',state.selectedTrack); else url.searchParams.delete('track');
    if (id==='driver-profile'){const selected=driverProfileController.current();if(selected)url.searchParams.set('driver',selected.profileId);}
    else url.searchParams.delete('driver');
    if (url.href!==location.href) history[replace?'replaceState':'pushState']({},'',url);
  }
  function previewGo(id,{focus=false}={}){
    previewShow(id);previewSave(previewCurrent);
    if(focus){const el=document.getElementById(previewCurrent);const heading=el.querySelector('h1,h2')||el;heading.tabIndex=-1;heading.focus({preventScroll:true});}
    window.scrollTo(0,0);
  }
  // Fantasy retains its live backend and device identity; only cross-section links use this routing.
  window.GTO_LEAGUE.openArchiveSection = (section, options = {}) => {
    if (section === 'driver-profile') {
      openDriver(options.driver);
      return;
    }
    if (section === 'results') {
      const seasonIndex = seasons.findIndex(({id}) => id === String(options.season));
      if (seasonIndex < 0) return;
      const roundIndex = getScheduleRounds(seasons[seasonIndex]).findIndex(({index}) => index === Number(options.roundIndex));
      if (roundIndex < 0) return;
      state.seasonIndex = seasonIndex;
      state.archiveScope=seasons[seasonIndex].id;
      state.explicitSeason = true;
      state.roundIndex = roundIndex;
      state.standingsMode = seasonHasPointDrops(getSeason()) ? 'drops' : 'full';
      renderSeason();
    }
    if (previewPanels.has(section)) previewGo(section, {focus:true});
  };
  function previewRead(){
    const url=new URL(location.href);
    const id=url.hash.slice(1)||'top';
    if(id==='records'&&url.searchParams.get('record')==='espn')state.recordType='espn';
    const found=seasons.findIndex(s=>s.id===url.searchParams.get('season'));
    state.seasonIndex=found>=0?found:getDefaultSeasonIndex();
    state.explicitSeason=found>=0;
    const requestedScope=url.searchParams.get('scope');state.archiveScope=requestedScope&&(requestedScope==='all'||archiveGroups.some(g=>g.id===requestedScope)||seasons.some(s=>s.id===requestedScope))?requestedScope:seasons[state.seasonIndex].id;
    if(seasons.some(s=>s.id===state.archiveScope))state.seasonIndex=seasons.findIndex(s=>s.id===state.archiveScope);
    const rounds=getScheduleRounds(getSeason());
    const round=Number(url.searchParams.get('round')||1);
    state.roundIndex=Number.isInteger(round)&&round>=1&&round<=rounds.length?round-1:0;
    state.trackDetailExplicit=id==='track-history'&&url.searchParams.has('track');
    if(state.trackDetailExplicit) state.selectedTrack=window.GTO_TRACK_STATS.trackName({name:url.searchParams.get('track')});
    state.standingsMode=seasonHasPointDrops(getSeason())?'drops':'full';
    previewShow(id);
    renderSeason();
    driverProfileController.selectFromUrl();renderProfileSelector();renderDriverProfile();
    previewSave(previewCurrent,true);
    window.scrollTo(0,0);
  }
  const originalPreviewRender=renderSeason;
  let lastRenderedScope=null;
  renderSeason=function(){
    if(lastRenderedScope!==state.archiveScope){
      lastRenderedScope=state.archiveScope;espnBoards=null;state.leadPeriod='overall';
      state.trackArchiveSeason='all';state.compareSeason=state.archiveScope;
      trackArchive=window.GTO_TRACK_STATS.withOverall(window.GTO_TRACK_STATS.build(scopedSeasons(),getRoundLaps),getRacePowerRankings,getParticipationFactor);
      driverH2HScope=state.archiveScope;driverH2HSelected=null;driverH2HModel=null;
      renderTrackLeaderboards();setupAllRaces();renderRecords();renderDriverForm();
      if(previewCurrent==='driver-head-to-head')renderDriverH2H();
    }
    originalPreviewRender();renderPointsSystem();renderBonusBreakdown();previewRenderHome();if(previewCurrent==='driver-profile'){renderProfileSelector();renderDriverProfile();}
  };
  trackArchive=window.GTO_TRACK_STATS.withOverall(trackArchive,getRacePowerRankings,getParticipationFactor);
  renderTrackLeaderboards();
  renderBonusBreakdown(seasons.find(s => s.id === '5'), 'home-bonus-breakdown');
  setupAllRaces();
  setupRandomRacePicker();
  renderRecordsUpdate();
  renderRecordWatch();
  previewRead();renderRecords();
  // Freeze the first two standings columns without assuming their width.
  const standingsTable = elements.standings.closest('table');
  const updateFrozenStandings = () => {
    const first = elements.standingsHeaders.querySelector('tr > th:first-child');
    if(first && first.offsetWidth) standingsTable.style.setProperty('--standings-pos-width',first.offsetWidth+'px');
  };
  let observedRankHeader;
  const frozenResize = typeof ResizeObserver === 'function' ? new ResizeObserver(updateFrozenStandings) : null;
  const watchFrozenStandings = () => {
    const first = elements.standingsHeaders.querySelector('tr > th:first-child');
    if(first !== observedRankHeader){
      if(observedRankHeader) frozenResize?.unobserve(observedRankHeader);
      observedRankHeader=first; if(first) frozenResize?.observe(first);
    }
    updateFrozenStandings();
  };
  new MutationObserver(watchFrozenStandings).observe(elements.standingsHeaders,{childList:true,subtree:true});
  frozenResize?.observe(standingsTable);
  window.addEventListener('resize',updateFrozenStandings);
  watchFrozenStandings();

  window.addEventListener('popstate',previewRead);
  window.addEventListener('hashchange',()=>{const id=location.hash.slice(1)||'top';if(previewPanels.has(id)&&id!==previewCurrent)previewRead();});
  document.getElementById('archive-scope')?.addEventListener('change',event=>{
    const scope=event.target.value;state.archiveScope=scope;
    const index=seasons.findIndex(s=>s.id===scope);
    if(index>=0){state.seasonIndex=index;state.explicitSeason=true;}
    else{state.explicitSeason=false;if(scope==='all')state.seasonIndex=getDefaultSeasonIndex();}
    state.roundIndex=0;state.standingsMode=seasonHasPointDrops(getSeason())?'drops':'full';
    renderSeason();renderDriverProfile();previewSave(previewCurrent);
  });
  elements.tabs.addEventListener('click',event=>{if(event.target.closest('[data-season-index]'))previewSave(previewCurrent);});
  elements.roundSelect.addEventListener('change',()=>{if(previewCurrent==='results')previewSave('results');});
  document.addEventListener('click',event=>{
    const inlineSort = event.target.closest('[data-inline-race-sort]');
    if (inlineSort) { sortInlineRaceTable(inlineSort); return; }
    const a=event.target.closest('a[href^="#"]');
    if(!a||event.defaultPrevented||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const id=a.hash.slice(1);
    if(!previewPanels.has(id))return;
    event.preventDefault();
    if(a.hasAttribute('data-preview-round')){state.roundIndex=Number(a.dataset.previewRound);renderSeason();}
    previewGo(id,{focus:true});
  });
  // Build the search index only on the first question. Reuse the archive's scoring rules.
  window.mountGtoQuestions?.(() => enhAllRounds('all').flatMap(({season,roundIndex,race},order)=>{
    const track=enhTrackName(race), kind=getCarClass(race);
    const car=kind==='One-off'?(race.name.match(/\(([^)]+)\)/)?.[1]||kind):kind;
    const rows=season.drivers.filter(d=>Number(d.results[roundIndex]?.position)>0);
    const ratings=getRacePowerRankings(season,{race,index:roundIndex},{includeFastestLap:!['Daytona 50.0','Route X','Blue Moon'].includes(track)});
    return rows.map(d=>{
      const r={...d.results[roundIndex],roundIndex};
      const q=Number(r.qualifyingPosition)||null,f=Number(r.position);
      const led=Number(r.lapsLed)||0;
      return {driver:displayDriverName(d.name),track,car,category:kind,order,season:season.name,seasonId:season.id,era:season.era,series:season.series,eventType:race.eventType||'race',year:Number(season.id)||0,round:roundIndex+1,
        team:constructorsTeamsBySeason[season.id]?.teams.find(t=>t.drivers.includes(d.name))?.name,
        crown:enhIsCrownJewelRace(race),q,f,led,move:q?q-f:null,pole:+!!r.pole,fl:+!!r.fastestLap,
        mll:+(led>0&&led===mostLapsLed(season,roundIndex)),invert:+hasInversion(r,season),last:rows.length,
        pts:raceChampionshipPoints(r,season),bonus:getChampionshipBonus(r,season).totalBonusPoints,
        power:ratings.find(x=>x.name===d.name)?.overall??null,
        laps:getRoundLaps(race),race:season.name+' R'+(roundIndex+1)+' · '+track}
    })
  }));

})();
