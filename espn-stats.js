/* Unnecessarily specific, entirely factual career leaderboards. */
(function(root){
  'use strict';
  const valid = x => Number.isInteger(Number(x)) && Number(x)>0;
  const sum = values => values.reduce((a,b)=>a+b,0);
  const trackKey = track => String(track).toLowerCase().replace(/[^a-z0-9]/g,'');
  const definitions = [
    {id:'even-gains',title:'Most positions gained from P9 or worse in even-numbered races',label:'Positions gained',where:x=>x.round%2===0&&x.q>=9&&x.q>x.f,value:x=>x.q-x.f,note:'Sum of positive qualifying-to-finish gains in even-numbered rounds.'},
    {id:'bounce-back',title:'Most two-position bouncebacks after finishing P10 or worse',label:'Bouncebacks',where:x=>x.prev&&x.prev.f>=10&&x.prev.f-x.f>=2,value:()=>1,note:'A driver’s next classified start must finish at least two positions better than their previous P10-or-worse result.'},
    {id:'return-improvement',title:'Best average improvement on return visits to a track',label:'Avg. positions gained',where:x=>!!x.priorTrack,value:x=>x.priorTrack.f-x.f,mean:true,min:4,plus:true,note:'Compare each return visit with the driver’s previous classified finish at that track. Includes worse finishes and requires at least 4 return visits; only net improvement is ranked.'},
    {id:'fastest-back',title:'Most fastest laps when qualifying outside the top 5',label:'Fastest laps',where:x=>x.q>5&&x.fl,value:()=>1,note:'Recorded fastest-lap awards with a qualifying position of P6 or worse.'},
    {id:'led-no-win',title:'Most laps led in races without winning',label:'Laps led',where:x=>x.f>1&&x.l>0,value:x=>x.l,note:'Laps led in classified races won by someone else.'},
    {id:'drafting-gains',title:'Most positions gained in drafting races from P8 or worse',label:'Positions gained',where:x=>x.car==='Drafting'&&x.q>=8&&x.q>x.f,value:x=>x.q-x.f,note:'Positive gains from qualifying to finish, in the Drafting car class.'},
    {id:'three-gains',title:'Most races gaining 3+ positions from P10 or worse',label:'Races',where:x=>x.q>=10&&x.q-x.f>=3,value:()=>1,note:'Each classified race that gains at least 3 positions counts once.'},
    {id:'nonpodium-gains',title:'Most positions gained from P8 or worse without a podium',label:'Positions gained',where:x=>x.q>=8&&x.f>3&&x.q>x.f,value:x=>x.q-x.f,note:'Positive qualifying-to-finish gains with a finish of P4 or worse.'},
    {id:'even-bounceback',title:'Best average finish in even-numbered races after finishing outside the top 5',label:'Avg. finish',where:x=>x.round%2===0&&x.prev&&x.prev.seasonId===x.seasonId&&x.prev.round===x.round-1&&x.prev.f>5,value:x=>x.f,mean:true,min:3,asc:true,note:'Requires a classified P6-or-worse finish in the immediately preceding round of the same season. Minimum 3 qualifying rounds; lower average is better.'},
    {id:'repeat-led',title:'Most laps led without winning at tracks raced at least twice',label:'Laps led',where:(x,ctx)=>x.f>1&&x.l>0&&ctx.trackCounts.get(x.trackKey)>=2,value:x=>x.l,note:'Only non-winning races at tracks where that driver has at least two career starts. The two starts may be in different seasons or car classes.'}
    ,{id:'led-after-bottom-half',title:'Most laps led in the next start after finishing in the bottom half',label:'Laps led',where:x=>x.prev&&x.prev.f>Math.ceil(x.prev.field/2)&&x.l>0,value:x=>x.l,note:'The previous classified start finished in the bottom half of its actual field. Sum the laps led in the next classified start.',previous:true}
    ,{id:'led-from-outside-top5',title:'Most races led after qualifying outside the top 5',label:'Races led',where:x=>x.q>=6&&x.l>0,value:()=>1,note:'Count races with a recorded P6-or-worse qualifying position and at least one lap led.'}
    ,{id:'missed-race-return',title:'Best average finish when returning after missing at least one race',label:'Avg. finish',where:x=>x.prev&&x.order-x.prev.order>1,value:x=>x.f,mean:true,min:3,asc:true,previous:true,missed:true,note:'A return means at least one completed league round was missed since the driver’s last classified start. Minimum 3 returns; lower average is better.'}
    ,{id:'qualify-after-bottom-half',title:'Most top-5 qualifying results after finishing in the bottom half',label:'Top-5 qualifying results',where:x=>x.prev&&x.prev.f>Math.ceil(x.prev.field/2)&&x.q>0&&x.q<=5,value:()=>1,previous:true,note:'Qualify P1–P5 in the next classified start after finishing in the bottom half of the previous race’s actual field.'}
    ,{id:'odd-laps-no-podium',title:'Most laps led in odd-numbered races without a podium',label:'Laps led',where:x=>x.round%2===1&&x.f>3&&x.l>0,value:x=>x.l,note:'Count laps led in odd-numbered rounds with a classified finish of P4 or worse.'}
    ,{id:'consecutive-improvement',title:'Most times improving finishing position in two consecutive starts',label:'Two-start improvements',where:x=>x.prev&&x.prev2&&x.f<x.prev.f&&x.prev.f<x.prev2.f,value:()=>1,previous:true,previousTwo:true,note:'Three consecutive classified starts with a strictly better finish each time. Overlapping three-start sequences count separately.'}
    ,{id:'first-visit-top5',title:'Most top-5 finishes on a first track visit after qualifying outside the top 5',label:'Top-5 finishes',where:x=>!x.priorTrack&&x.q>=6&&x.f<=5,value:()=>1,note:'A first career classified start on the track, qualifying P6 or worse and finishing P1–P5.'}
    ,{id:'fastest-no-podium',title:'Most fastest laps in races without a podium',label:'Fastest laps',where:x=>x.f>3&&x.fl,value:()=>1,note:'Recorded fastest-lap awards in races with a classified finish of P4 or worse.'}
    ,{id:'top5-after-p8',title:'Most top-5 finishes in the next start after finishing P8 or worse',label:'Top-5 finishes',where:x=>x.prev&&x.prev.f>=8&&x.f<=5,value:()=>1,previous:true,note:'Finish P1–P5 in the next classified start following a P8-or-worse finish.'}
    ,{id:'three-place-bounce-no-win',title:'Most times improving by 3+ positions over the previous race without winning',label:'Bouncebacks',where:x=>x.prev&&x.prev.f-x.f>=3&&x.f>1,value:()=>1,previous:true,bounce:true,note:'Improve by at least three finishing positions over the previous classified start without winning the current race.'}
  ];
  function build(seasons,trackName,carClass){
    const histories=new Map();let order=0;
    for(const s of [...seasons].sort((a,b)=>(a.archiveIndex??Number(a.id))-(b.archiveIndex??Number(b.id)))){
      for(const [i,race] of s.races.entries()){
        const field=s.drivers.filter(d=>valid(d.results?.[i]?.position)).length;
        if(!field)continue;
        for(const d of s.drivers){
          const result=d.results?.[i]; if(!valid(result?.position))continue;
          const rows=histories.get(d.name)||[]; const track=trackName(race),key=trackKey(track);
          const x={name:d.name,field,order,seasonId:String(s.id),season:s.name,round:i+1,race:race.name,track,trackKey:key,car:carClass(race),f:Number(result.position),q:valid(result.qualifyingPosition)?Number(result.qualifyingPosition):null,l:Number(result.lapsLed)||0,fl:!!result.fastestLap,prev:rows.at(-1)||null,prev2:rows.at(-2)||null,priorTrack:rows.findLast(r=>r.trackKey===key)||null};
          rows.push(x);histories.set(d.name,rows);
        }
        order++;
      }
    }
    const boards=definitions.map(def=>{
      const scores=[];
      for(const [name,rows] of histories){
        const trackCounts=new Map(); for(const x of rows)trackCounts.set(x.trackKey,(trackCounts.get(x.trackKey)||0)+1);
        const matches=rows.filter(x=>def.where(x,{trackCounts})).map(x=>({race:x,value:def.value(x)}));
        if(matches.length<(def.min||1))continue;
        let score=sum(matches.map(x=>x.value)); if(def.mean)score/=matches.length;
        if(score<=0||!Number.isFinite(score))continue;
        scores.push({name,score,count:matches.length,matches});
      }
      scores.sort((a,b)=>(def.asc?a.score-b.score:b.score-a.score)||a.name.localeCompare(b.name));
      for(const [i,r] of scores.entries())r.rank=i>0&&Math.abs(scores[i-1].score-r.score)<1e-9?scores[i-1].rank:i+1;
      return {...def,rows:scores};
    });
    return boards;
  }
  const api={definitions,build};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.GTO_ESPN_STATS=api;
})(typeof window==='undefined'?globalThis:window);
