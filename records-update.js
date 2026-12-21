(() => {
  'use strict';
  const ordinal = n => ['','1st','2nd','3rd','4th','5th'][n] || n + 'th';
  const rank = (value, values) => 1 + values.filter(other => other > value).length;
  const collect = (seasons, trackName, limit = 6, displayDriverName = name => name) => {
    const races = seasons.flatMap(season => season.races.map((race, roundIndex) => ({
      season, race, roundIndex,
      drivers: season.drivers.map(driver => ({name:displayDriverName(driver.name), ...driver.results[roundIndex]}))
        .filter(entry => Number.isInteger(entry.position) && entry.position > 0)
    })).filter(event => event.drivers.length));
    const latest = races.at(-1);
    if (!latest) return [];
    const circuitPodiums = new Map();
    const boards = [
      {key:'wins', noun:'wins', min:3, milestones:[5,10,15,20,25], value:d=>Number(d.position===1)},
      {key:'podiums', noun:'podiums', min:5, milestones:[5,10,15,20,25,30,35,40], value:d=>Number(d.position<=3)},
      {key:'poles', noun:'poles', min:3, milestones:[5,10,15,20,25], value:d=>Number(Boolean(d.pole))},
      {key:'fastest', noun:'fastest laps', min:3, milestones:[5,10,15,20,25], value:d=>Number(Boolean(d.fastestLap))},
      {key:'led', noun:'laps led', min:20, milestones:[50,100,150,200,250,300], value:d=>Number.isFinite(d.lapsLed)?d.lapsLed:0}
    ];
    const totals = Object.fromEntries(boards.map(board=>[board.key,new Map()]));
    const thresholds = new Map(), starts = new Map(), streaks = new Map();
    const records = new Map(), candidates = [];
    function add(event, category, title, detail, driver, group, priority) {
      candidates.push({raceId:event.season.id+':'+event.roundIndex, seasonId:event.season.id, season:event.season.name, round:event.roundIndex+1, race:event.race.name, eventIndex:races.indexOf(event),category,title,detail,driver,group,priority});
    }
    // Evaluate each race as a batch: simultaneous achievements and ties never depend on row order.
    function milestone(event, key, group, label, qualifying, detail, priority) {
      let previous = thresholds.get(key);
      if (!previous) { previous = new Set(); thresholds.set(key,previous); }
      const batch = event.drivers.filter(d=>qualifying(d) && !previous.has(d.name));
      const place = previous.size + 1;
      if (place <= 5 && place+batch.length-1<=5) for (const d of batch) {
        add(event, 'Milestone', d.name+' becomes '+(batch.length>1?'joint ':'the ')+ordinal(place)+' driver to '+label, detail, d.name, group, priority);
      }
      batch.forEach(d=>previous.add(d.name));
    }
    function resultRecord(event, key, d, value, title, detail, priority) {
      if (!(value>0)) return;
      const history = records.get(key) || [];
      history.push({event,d,value,title,detail,priority});
      records.set(key,history);
    }
    races.forEach(event => {
      const track = trackName(event.race);
      const podiumBoard = circuitPodiums.get(track) || new Map();
      const oldPodiums = [...podiumBoard.values()];
      event.drivers.filter(d=>d.position<=3).forEach(d=>podiumBoard.set(d.name,(podiumBoard.get(d.name)||0)+1));
      circuitPodiums.set(track,podiumBoard);
      milestone(event,'track-win:'+track,'track-win','win at '+track,d=>d.position===1,
        'Among the first five different GTO winners at this circuit.',10);
      for (const d of event.drivers.filter(d=>d.position<=3)) {
        const value = podiumBoard.get(d.name), values = [...podiumBoard.values()];
        if (value < 2 || !oldPodiums.length) continue;
        const prior = value-1, beforeRank = rank(prior,oldPodiums), newRank = rank(value,values);
        const oldTies = oldPodiums.filter(total=>total===prior).length;
        if (newRank>5 || values.filter(total=>total===value).length>1 || !(newRank<beforeRank || (newRank===1&&oldTies>1))) continue;
        add(event,'Track leaderboard',d.name+(newRank===1?' takes the lead':' moves up to '+ordinal(newRank))+' in '+track+' podiums',
          value+' career podiums at this circuit.',d.name,'track-podium',10);
      }
      for (const d of event.drivers) {
        streaks.set(d.name,d.position<=3?(streaks.get(d.name)||0)+1:0);
        if (d.position===1 && d.qualifyingPosition>=3) {
          const gained=d.qualifyingPosition-1;
          resultRecord(event,'win-climb',d,gained,'wins from P'+d.qualifyingPosition,'Biggest climbs to win across the GTO archive.',8);
        }
        if (d.qualifyingPosition>d.position) {
          const gained=d.qualifyingPosition-d.position;
          resultRecord(event,'track-move:'+track,d,gained,'gains '+gained+' places at '+track,
            'Biggest gains from qualifying to finish at this circuit.',7);
        }
        if (d.lapsLed>0) {
          resultRecord(event,'single-laps',d,d.lapsLed,'leads '+d.lapsLed+' laps','Most laps led in a single GTO race.',7);
          resultRecord(event,'track-laps:'+track,d,d.lapsLed,'leads '+d.lapsLed+' laps at '+track,'Most laps led in a single race at this track.',5);
        }
      }
      milestone(event,'debut-pole','debut','take pole on their GTO debut',d=>!starts.has(d.name)&&d.pole,'Based on each driver’s first recorded GTO start.',12);
      milestone(event,'debut-win','debut','win on their GTO debut',d=>!starts.has(d.name)&&d.position===1,'Based on each driver’s first recorded GTO start.',11);
      for (const count of [4,5,6]) {
        milestone(event,'podium-streak:'+count,'podium streak','score '+count+' straight podiums',d=>streaks.get(d.name)===count,'Consecutive GTO starts, including across seasons.',11);
      }
      event.drivers.forEach(d=>starts.set(d.name,(starts.get(d.name)||0)+1));
      for (const board of boards) {
        const current=totals[board.key], before=new Map(current);
        event.drivers.forEach(d=>current.set(d.name,(current.get(d.name)||0)+board.value(d)));
        const oldValues=[...before.values()], newValues=[...current.values()];
        for (const d of event.drivers) {
          const prior=before.get(d.name)||0, value=current.get(d.name);
          if (value===prior || value<board.min) continue;
          const oldRank=rank(prior,oldValues), newRank=rank(value,newValues);
          if (newRank>5 || newValues.filter(v=>v===value).length>1 || newRank>=oldRank || !prior) continue;
          const passed=[...current.entries()].filter(([name,other])=>name!==d.name && (before.get(name)||0)>=prior && other<value && other>0)
            .sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]));
          if (!passed.length) continue;
          const matchup=passed.length===1 ? d.name+' passes '+passed[0][0] : d.name+' moves up to';
          const position=passed.length===1 ? ' for '+ordinal(newRank) : ' '+ordinal(newRank);
          const detail=passed.length===1 ? value+' to '+passed[0][1]+', after this race.' : value+' '+board.noun+' after this race.';
          add(event,'Leaderboard',matchup+position+' in all-time '+board.noun,detail,d.name,board.key,10);
        }
        for (const threshold of board.milestones) {
          milestone(event,board.key+':'+threshold,board.key,'reach '+threshold+' career '+board.noun,d=>current.get(d.name)>=threshold,
            'Among the first five GTO drivers to reach this total.',6);
        }
      }
    });
    for (const [key, entries] of records) {
      const values=entries.map(x=>x.value);
      // Track-only results need a meaningful comparison field and must be a record or tied record.
      if (key.startsWith('track-laps:') && new Set(entries.map(x=>x.event)).size<2) continue;
      for (const item of entries.filter(item=>item.event===latest)) {
        const place=rank(item.value,values), ties=values.filter(v=>v===item.value).length;
        if (place>5 || (key.startsWith('track-') && new Set(entries.map(x=>x.event)).size<2)) continue;
        const ranking=place===1?(ties>1?'Tied record':'Record'):((ties>1?'Tied ': '')+ordinal(place));
        add(item.event,'Race record',item.d.name+' '+item.title,ranking+' · '+item.detail,item.d.name,key,item.priority+(5-place)*.4);
      }
    }
    const sorted=candidates.filter(item=>item.eventIndex===races.length-1).sort((a,b)=>b.priority-a.priority||a.title.localeCompare(b.title));
    const unique=[], groupEvents=new Set(), recordsShown=new Set();
    for (const item of sorted) {
      const groupEvent=item.raceId+':'+item.group;
      const signature=item.category+':'+item.driver+':'+item.group;
      if (groupEvents.has(groupEvent)||recordsShown.has(signature)) continue;
      unique.push(item); groupEvents.add(groupEvent); recordsShown.add(signature);
      if (unique.length===limit) break;
    }
    return unique;
  };
  window.GTO_RECORDS_UPDATE={collect};
})();
