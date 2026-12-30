(() => {
  'use strict';
  const positive = n => Number.isFinite(n) && n > 0;
  const mean = values => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  const noFastestLap = new Set(['daytona500', 'routex', 'specialstageroutex', 'bluemoon', 'bluemoonbayspeedway']);
  const excludesFastestLap = track => noFastestLap.has(track.toLowerCase().replace(/[^a-z0-9]+/g, ''));

  function trackName(race) {
    const title = String(race?.historyTrack || race?.name || 'Unknown track').trim();
    const raw = title.replace(/\s*\([^)]+\)\s*$/, '').trim();
    const key = raw.toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (['lemans','houratlemans','houroflemans'].includes(key)) return 'Le Mans';
    if (['daytonarc','daytonaroadcourse'].includes(key)) return 'Daytona Road Course';
    if (['bathurst','mountpanorama'].includes(key)) return 'Mount Panorama';
    if (['alsace','alasce'].includes(key)) return 'Alsace';
    if (key === 'sardegna') {
      if (/\(dirt\)/i.test(title)) return 'Sardegna Windmills';
      if (/\(gr\.?\s*3\)/i.test(title)) return 'Sardegna Road Track';
    }
    if (/^gr\.?\s*3\s+n.rburgring$/i.test(raw) || /^n.rburgring$/i.test(raw)) return 'Nürburgring';
    return raw;
  }

  function build(seasons, raceLaps) {
    const byTrack = new Map(), byDriver = new Map();
    for (const [seasonIndex, season] of seasons.entries()) {
      season.races.forEach((race, roundIndex) => {
        const entries = season.drivers.map(d => ({ name:d.name, result:d.results?.[roundIndex] ?? {} }));
        const field = entries.filter(({ result }) => positive(result.position)).length;
        if (!field) return; // Ignore schedule-only rounds and placeholder races.
        const name = trackName(race), laps = raceLaps(race);
        if (!byTrack.has(name)) byTrack.set(name, {name, rounds:[], totalLaps:0, recordedLapRounds:0, fieldSizes:[], driverEntries:new Map()});
        const track = byTrack.get(name);
        track.rounds.push({ season, seasonIndex:season.archiveIndex??seasonIndex, race, roundIndex });
        track.fieldSizes.push(field);
        if (positive(laps)) { track.totalLaps += laps; track.recordedLapRounds++; }
        for (const {name:driver, result} of entries) {
          const {position} = result;
          if (!positive(position)) continue;
          if (position===1) track.driverEntries.set(driver,(track.driverEntries.get(driver) ?? 0)+1);
          if (!byDriver.has(driver)) byDriver.set(driver, new Set());
          byDriver.get(driver).add(name);
        }
      });
    }
    const trackRows = [...byTrack.values()].map(track => {
      const mostWins = Math.max(0,...track.driverEntries.values());
      const winLeaders = [...track.driverEntries].filter(([,wins])=>wins===mostWins).map(([driver])=>driver).sort((a,b)=>a.localeCompare(b));
      return {name:track.name, races:track.rounds.length, raceCount:track.rounds.filter(r=>r.race.eventType!=='time-trial').length, trialCount:track.rounds.filter(r=>r.race.eventType==='time-trial').length, rounds:track.rounds,
        laps:track.recordedLapRounds ? track.totalLaps : null,
        recordedLapRounds:track.recordedLapRounds, field:mean(track.fieldSizes), mostWins, winLeaders};
    });
    const driverRows = [...byDriver].map(([name, tracks]) => ({name, raced:tracks.size}));
    return {trackRows, driverRows};
  }

  function rankOverall(rounds, getRacePowerRankings, getParticipationFactor) {
    const byDriver = new Map();
    for (const {season, race, roundIndex} of rounds) {
      const includeFastestLap = !excludesFastestLap(trackName(race));
      const results = getRacePowerRankings(season, {race, index:roundIndex}, {includeFastestLap});
      for (const {name, overall, metrics} of results) {
        if (!positive(metrics.finish) || !Number.isFinite(overall)) continue;
        if (!byDriver.has(name)) byDriver.set(name, []);
        byDriver.get(name).push({season, race, roundIndex, rating:overall});
      }
    }
    return [...byDriver].map(([name, ratings]) => {
      const starts = ratings.length;
      const factor = getParticipationFactor(starts, rounds.length);
      return {name, starts, factor, ratings, score:mean(ratings.map(row => row.rating)) * factor};
    }).sort((a, b) => b.score - a.score || b.starts - a.starts || a.name.localeCompare(b.name));
  }

  function withOverall(archive, getRacePowerRankings, getParticipationFactor) {
    const trackRows=archive.trackRows.map(track=>{
      const overallStandings = rankOverall(track.rounds, getRacePowerRankings, getParticipationFactor);
      const overallLeaders = overallStandings.slice(0, 5);
      return {...track, overall:overallLeaders[0]?.score??null, overallStandings, overallLeaders,
        fastestLapExcluded:excludesFastestLap(track.name)};
    });
    const byDriver = new Map(archive.driverRows.map(driver => [
      driver.name, {...driver, led:0, top3:0, top5:0}
    ]));
    for (const track of trackRows) {
      track.overallLeaders.forEach(({name}, index) => {
        const driver = byDriver.get(name);
        driver.top5++;
        if (index < 3) driver.top3++;
        if (index === 0) driver.led++;
      });
    }
    return {...archive,trackRows,driverRows:[...byDriver.values()]};
  }
  window.GTO_TRACK_STATS = {trackName, build, rankOverall, withOverall};
})();
