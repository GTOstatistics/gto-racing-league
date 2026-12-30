(()=>{
const ord='zero first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ')
const cardinal='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
const words='qualifying qualified qualifying qualifier quali starting started starts starting finishing finishes finished position positions places podiums podium fastest laps leading lead led wins victories winning points poles gained gaining improved lost losing overtakes season seasons average highest lowest fewest most least worst best driver drivers consistent consistency races race outside behind front row grid track tracks round streak straight consecutive'.split(' ').concat(ord)
function near(a,b){
 if(Math.abs(a.length-b.length)>1)return false
 let i=0;while(i<a.length&&a[i]===b[i])i++
 if(a.length!==b.length)return a.slice(i+(a.length>b.length?1:0))===b.slice(i+(b.length>a.length?1:0))
 return a.slice(i+1)===b.slice(i+1)||a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)
}
const clean=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'').replace(/[^a-z0-9%+]+/g,' ').trim()
const uniq=x=>[...new Set(x)]
const mean=a=>a.reduce((n,v)=>n+v,0)/a.length
const groups={driver:'Driver',team:'Team',track:'Track',car:'Car class',race:'Race',season:'Season',q:'Grid position',f:'Finish'}
const metrics={
 led:['Laps led',x=>x.led], wins:['Wins',x=>+(x.f===1)], pods:['Podiums',x=>+(x.f<=3)],pole:['Poles',x=>x.pole],fl:['Fastest laps',x=>x.fl],mll:['Most-laps-led awards',x=>x.mll],
 starts:['Race starts',()=>1],pts:['Race points',x=>x.pts],bonus:['Bonus points',x=>x.bonus],invert:['Inversions',x=>x.invert],
 gain:['Places gained',x=>Math.max(0,x.move)],loss:['Places lost',x=>Math.max(0,-x.move)],net:['Net places gained',x=>x.move],
 finish:['Average finish',x=>x.f,'avg'],grid:['Average qualifying',x=>x.q,'avg'],power:['Average power rating',x=>x.power,'avg'],
 spread:['Finish variation (SD)',x=>x.f,'sd'],laps:['Scheduled laps in starts',x=>x.laps],tracks:['Different tracks',x=>x.track,'distinct'],cars:['Different car classes',x=>x.car,'distinct'],racesLed:['Races led',x=>+(x.led>0)]
}
// Resolve racing names before number words and grid-position grammar.
// Longer names win, so "Daytona RC" won't also select the oval.
const trackNames={
 'Daytona 50.0':['daytona 50','daytona oval','daytona speedway','daytona superspeedway','daytona international speedway','daytona drafting'],
 'Daytona Road Course':['daytona rc','daytona road','daytona roval','daytona infield','daytona circuit','daytona road layout'],
 'Le Mans':['hour at le mans','hour of le mans','la sarthe','circuit de la sarthe','sarthe'],
 'Mount Panorama':['bathurst','mt panorama','panorama','mount panarama'],
 Nurburgring:['nurb','nurbs','the ring','nordschleife','nurburgring gp','nurburgring nordschleife','nurburgring gp circuit'],
 'Blue Moon':['blue moon bay','blue moon oval','blue moon championship','blue moon bay speedway','bmb'],
 'Route X':['special stage route x','ssrx','route 10','ss route x'],
 "Fisherman's Ranch":['fisherman ranch','fishermans','the ranch'],
 Spa:['spa francorchamps','francorchamps','circuit de spa francorchamps'],
 'High Speed Ring':['hsr','high speed'],
 'Road Atlanta':['atlanta','michelin raceway road atlanta'],
 'Trial Mountain':['trial mtn','trial mt'],
 'Watkins Glen':['watkins','the glen','watkins glen international'],
 'Saint Croix':['st croix','sainte croix','ste croix','saint croix circuit'],
 'Tokyo Expressway':['tokyo','tokyo express'],
 Yamagiwa:['kyoto yamagiwa','kyoto driving park yamagiwa'],
 Alasce:['alsace','alsace village','alsace test course'],
 Fuji:['fuji speedway','fuji international speedway'],
 'Laguna Seca':['laguna','weathertech raceway laguna seca'],
 'Lake Louise Tri-Oval':['lake louise','louise','lake louise oval','tri oval'],
 Interlagos:['brazil','sao paulo','jose carlos pace'],
 'Brands Hatch':['brands','brands hatch gp'],
 Miyabi:['kyoto miyabi','kyoto driving park miyabi'],
 Maggiore:['lake maggiore','lago maggiore','autodrome lago maggiore'],
 'Grand Valley':['grand valley highway 1','grand valley speedway'],
 'Deep Forest':['deep forest raceway','deepforest raceway'],
 Monza:['autodromo nazionale monza'],
 'Barcelona Rallycross':['barcelona','catalunya','barcelona rx','catalunya rx','barca','barcelona catalunya rallycross'],
 'Willow Springs':['willow','big willow','willow springs raceway'],
 Canada:['montreal','gilles villeneuve','circuit gilles villeneuve'],
 'Abu Dhabi':['yas marina','yas island','yas marina circuit'],
 Sardegna:['sardinia','sardegna road track']
}
const carNames={
 Formula:['open wheel','super formula','formula one','f1','formula car','formulas','f3500'],
 Drafting:['draft','drafting tracks','superspeedway','oval','draft cars'],
 Karts:['kart','go kart','karting','cart','go cart'],
 Dirt:['rally','rallycross','rally cars','offroad','dirt cars'],
 TA2s:['ta2','trans am 2','trans am','transam two'],
 Radicals:['radical','radical sr3'],Roadsters:['roadster'],Porshe:['porsche','porsches','porsche cup'],
 Snow:['ice','snow cars'], 'A 110s':['a110','alpine','alpine a110'],
 "Mono's":['mono','bac mono'], 'Isle of man':['iom','isle of mann','isle of man tt'],
 E46:['bmw e46','spec e46','m3 e46','bmw m3 e46','e46 m3'],
 Civics:['civic','honda civic'],Roadsinks:['roadsink','road sink'],
 Nova:['chevy nova','chevrolet nova'], 'Red Bull Junior':['rb junior','rbj','red bull jr','red bull x2014 junior','red bull junior car']
}
function raceTerms(data,source){
 const terms=new Map(),fuzzy=[]
 function put(name,type,labels,plural=false){
 const compact=clean(name).replaceAll(' ','')
 if(!compact)return
 const entry={type,labels}
 terms.set(compact,entry)
 if(plural&&!compact.endsWith('s'))terms.set(compact+'s',entry)
 if(compact.length>=7&&!/\d/.test(compact))fuzzy.push([compact,entry])
 }
 for(const track of uniq(data.map(d=>d.track))){
 for(const name of [track,...(trackNames[track]||[])])put(name,'track',[track])
 }
 for(const [prefix,alias] of [['Daytona','daytona'],['Kyoto','kyoto']]){
 const ts=uniq(data.map(d=>d.track)).filter(x=>prefix==='Kyoto'?['Miyabi','Yamagiwa'].includes(x):x.startsWith(prefix))
 if(ts.length)put(alias,'track',ts)
 }
 for(const car of uniq(data.map(d=>d.car).filter(Boolean))){
 for(const name of [car,...(carNames[car]||[])])put(name,'car',[car],true)
 }
 for(let i=1;i<=4;i++)for(const prefix of ['gr','group','grp','gt','g']){
 for(const n of [i,cardinal[i]])put(prefix+n,'car',['Gr.'+i],true)
 }
 put('one off','category',['One-off'],true)
 put('1 off','category',['One-off'],true)
 const found={track:new Set(),car:new Set(),category:new Set()}
 const excluded={track:new Set(),car:new Set(),category:new Set()}
 let negative=false,end=-1
 const words=source.trim().split(/\s+/),keep=[]
 for(let i=0;i<words.length;){
 let hit,size
 for(let n=Math.min(7,words.length-i);n>=1;n--){
 const compact=words.slice(i,i+n).join('')
 hit=terms.get(compact)
 if(hit){size=n;break}
 }
 if(!hit&&words[i].length>=7){
 const candidate=fuzzy.find(([w])=>near(words[i],w))
 if(candidate){hit=candidate[1];size=1}
 }
 if(!hit){keep.push(words[i++]);continue}
 const prefix=words.slice(Math.max(0,i-5),i).join(' ')
 negative=/\b(?:arent|isnt|wasnt|werent|not|no|non|without|except|excluding|exclude|besides|other than|anywhere but|anything but|apart from|outside of|skip|minus|dont include|leave out) (?:in |at |on |for |the |a |any |all )*$/.test(prefix+' ')||negative&&end>=0&&words.slice(end,i).every(w=>['and','or','nor'].includes(w))
 end=i+size
 hit.labels.forEach(x=>(negative?excluded:found)[hit.type].add(x))
 i+=size
 }
 return {found,excluded,text:' '+keep.join(' ')+' '}
}
const synonyms={cbcmorrison:'gavyn',ironhardt8:'david',jackthepack:'jack',thebabyduck:'colin','neato yeeto':'landon',mclovin:'dante',dimtugboat:'peter','clr honda':'olr honda'}
// Resolve conditions before selecting a statistic or grouping.
function conditions(data,text,add,notes){
 const drivers=uniq(data.map(d=>d.driver)),names=new Map()
 for(const driver of drivers){
   const name=clean(driver)
   for(const word of name.split(' ')){
     if(drivers.filter(x=>clean(x).split(' ').includes(word)).length===1)names.set(word,driver)
   }
   names.set(name,driver)
 }
 if(!names.size)return {data,text}
 const who='(?:'+[...names.keys()].sort((a,b)=>b.length-a.length).join('|')+')'
 const pattern=s=>new RegExp('\\b'+s+'\\b','g')
 const removed=new Set()
 // Punctuation is already stripped. Restore separators between adjacent
 // driver mentions, matching full names before first names or surnames.
 let previousEnd=-1
 text=text.replace(pattern(who),(name,index,source)=>{
   const adjacent=previousEnd>=0&&source.slice(previousEnd,index).trim()===''
   previousEnd=index+name.length
   return adjacent?'and '+name:name
 })
 const field=who+'(?: (?:and|plus|[+]) '+who+')*'
 const remove=(_,name)=>{for(const part of name.split(/ (?:and|plus|[+]) /))removed.add(names.get(part));return ' '}
 text=text.replace(pattern('if ('+field+') (?:never|didnt|did not|didn t|hadnt|had not|doesnt|does not|wasnt|was not|werent|were not) (?:ever )?(?:race[ds]?|participate[ds]?|compete[ds]?|start|enter|show up|in (?:the )?(?:race|field|league)|there)'),remove)
   .replace(pattern('(?:remove|removed|removing|take out|exclude|excluding|without|minus|except|besides) ('+field+')(?: racing| in the field)?'),remove)
   .replace(pattern('if ('+field+') (?:was|were|is) (?:removed|excluded|absent)'),remove)
 if(removed.size){
   const excluded=data.filter(d=>removed.has(d.driver))
   data=data.filter(d=>!removed.has(d.driver)).map(d=>{
     const out=excluded.filter(x=>x.order===d.order)
     const f=d.f-out.filter(x=>x.f<d.f).length
     const q=d.q?d.q-out.filter(x=>x.q&&x.q<d.q).length:null
     return {...d,actual:d.f,f,q,last:d.last-out.length,move:q?q-f:null}
   })
   notes.push('What if · '+[...removed].join(', ')+' removed from every race. Qualifying and finishing positions move up. Points, awards and laps led stay as recorded.')
 }
 function apply(name,label,test,negative){
   const driver=names.get(name)
   if(!driver){add(negative&&label==='Led a lap'?'No laps led':(negative?'Not · ':'')+label,d=>!!test(d)!==negative);return}
   const races=new Set(data.filter(d=>d.driver===driver&&test(d)).map(d=>d.order))
   const allowed=new Set(data.filter(d=>races.has(d.order)!==negative).map(d=>d.order))
   add(driver+' · '+(negative?({'Raced':'Didn’t race','Won':'Didn’t win','Led a lap':'No laps led'}[label]||'Not · '+label):label)+' ('+allowed.size+' archive '+(allowed.size===1?'race':'races')+')',d=>allowed.has(d.order),true)
 }
 text=text.replace(pattern('(?:in )?races (?:wins|won) by ('+who+')'),(_,name)=>{
   apply(name,'Won',d=>d.f===1,false);return ' '
 })
 const intro='(?:when(?:ever)?|where|if|while|after|(?:in |during |for )?(?:races|rounds|events)(?: that| where| when)?)'
 const clause=pattern(intro+' (?:('+who+'|you|they|we|i|a driver|the driver) )?(?:(didnt|did not|doesnt|does not|dont|do not|never|wasnt|was not|not|havent|hasnt) )?(.+)')
 const tests=[
   [/^(?:led|leads?|leading) (?:the )?most laps?\b/,'Most laps led',d=>d.mll],
   [/^(?:led|leads?|leading) (?:(?:at least )?(?:a|any|some|a single) )?laps?\b|^laps? led\b/,'Led a lap',d=>d.led>0],
   [/^(?:leading|led|leads?|out front)(?:$| (?=in |at |from |on |and ))/,'Led a lap',d=>d.led>0],
   [/^(?:wins?|won|winning|(?:gets?|got|takes?|took) (?:a |the )?win)\b/,'Won',d=>d.f===1],
   [/^(?:finish (?:on )?(?:the )?)?(?:podiums?|podiumed|on the podium)\b/,'Podium',d=>d.f<=3],
   [/^(?:(?:gets?|got|took|takes?|has|had|wins?|start on|start from|start|on) )?(?:the |a )?pole(?: position)?\b/,'Pole',d=>d.pole],
   [/^(?:(?:gets?|got|set|sets|has|had|runs?|ran|takes?|took) )?(?:the |a )?(?:fastest lap|fl)\b/,'Fastest lap',d=>d.fl],
   [/^(?:races?|raced|racing|competed|competes?|participate[ds]?|show up|there|in the field|in the race|start)\b/,'Raced',()=>true],
   [/^(?:missed|misses|skipped|skips|sat out|absent)\b/,'Raced',()=>true,true]
 ]
 text=text.replace(/\b(?:with|without) (?:any |a )?laps? led\b/g,v=>v.startsWith('without')?'when you never led a lap':'when you led a lap')
   .replace(/\bwithout leading (?:a |any |a single )?laps?\b/g,'when you never led a lap')
 for(let i=0;i<12;i++){
   const m=clause.exec(text)
   if(!m)break
   const [,name,neg,tail]=m
   const pos=tail.match(/^(start|finish) (?:(?:from|in|the|on|at) )*(outside (?:the )?top |top )?p?(\d+)\b/)
   const laps=tail.match(/^(?:led|leads?|leading) (at least |more than |over |exactly |under |less than )?(\d+)(\+)? laps?\b/)
   let match,label,test,invert
   if(pos){
     const k=pos[1]==='start'?'q':'f',n=+pos[3]
     match=pos;label=pos[0];test=d=>d[k]!=null&&(pos[2]?pos[2].startsWith('outside')?d[k]>n:d[k]<=n:d[k]===n)
   }else if(laps){
     const n=+laps[2]
     match=laps;label=laps[0];test=d=>laps[3]||laps[1]==='at least '?d.led>=n:/more|over/.test(laps[1])?d.led>n:/less|under/.test(laps[1])?d.led<n:d.led===n
   }else{
     const rule=tests.find(([re])=>re.test(tail))
     if(rule){match=tail.match(rule[0]);[,label,test,invert]=rule}
   }
   if((!name&&/^races /.test(m[0]))||!match||(!names.has(name)&&label==='Raced')){clause.lastIndex=m.index+m[0].length-tail.length;continue}
   apply(name,label,test,!!neg!==!!invert)
   text=text.slice(0,m.index)+' '+tail.slice(match[0].length)
   clause.lastIndex=m.index
 }
 return {data,text:text.trim().replace(/\s+/g,' ')}
}
// Check the original question before racing aliases and fuzzy matching.
// Match whole terms so race, racing, and driver names remain searchable.
const blockedTerms=[
 'gay','gayer','gayest','gayness','homosexual','homosexuality','lesbian','queer','same sex','homophobic','homophobia',
 'racist','racism','racial slur','racially motivated','racial discrimination','racial profiling','racial prejudice','racial hatred','racial stereotype','racially insensitive','racial superiority','race baiting','race war',
 'white supremacy','white supremacist','white power','master race','ku klux klan','kkk','neo nazi','heil hitler','ethnic cleansing','antisemitic','antisemitism',
 'nigger','nigga','niggar','niggah','niglet','niggro','nigguh','nigra','nig nog','wigger',
 'coon','darkie','darky','jigaboo','sambo','porch monkey','cotton picker','tar baby','golliwog',
 'chink','gook','zipperhead','ching chong','jap','slopehead','chinaman','slant eye',
 'spic','spick','wetback','beaner','greaseball','border hopper',
 'kike','heeb','hymie','yid','raghead','towelhead','sand nigger','camel jockey','paki',
 'redskin','injun','squaw','honky','honkey','cracker','whitey','kaffir',
 'fag','fagging','faggot','fagot','faggit','faggat','fagget','faggy','faggotry','fagboy','fagbag',
 'dyke','bulldyke','homo','homofag','queerboy','poofter','puffter',
 'batty boy','butt pirate','carpet muncher','pillow biter','maricon'
]
const separator='[^a-z0-9]*'
const blockedPattern=new RegExp('(?:^|[^a-z0-9])(?:'+blockedTerms.map(term=>
 [...term.replaceAll(' ','')].map((c,i,a)=>c+(c===a[i+1]?'':'+')).join(separator)
).join('|')+")(?:s|es|'s)?(?=$|[^a-z0-9])")
// Identify hostile statements without treating a nationality or a color alone as abuse.
const groupWords='(?:black|white|asian|latino|latina|hispanic|mexican|african|arab|indian|chinese|japanese|jewish|jew|muslim|immigrant|brown|native american)s?(?: (?:people|drivers|guys|men|women|folks))?'
const hostility=new RegExp('\\b(?:(?:hate|hates|kill|ban|deport|despise|get rid of|fuck) (?:all |the |those )*'+groupWords+'|'+groupWords+' (?:are |is )?(?:all )?(?:inferior|superior|stupid|animals|trash|subhuman|should die|should be banned|dont belong)|go back to (?:your|their) (?:own )?country)\\b')
function flagged(raw){
 const plain=raw.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}]/gu,'')
 const substitutions={'0':'o','1':'i','3':'e','4':'a','5':'s','6':'g','7':'t','9':'g','@':'a','$':'s','!':'i','|':'i','і':'i','а':'a','е':'e','о':'o','с':'c','ѕ':'s'}
 const decoded=plain.replace(/!(?=\s|$)/g,' ').replace(/[01345679@$!|іаеосѕ]/g,c=>substitutions[c])
 return [plain,decoded].some(value=>blockedPattern.test(value)||hostility.test(clean(value)))
}
// Rank unordered pairs, counting each qualifying race once. The leader
// is determined only from the races that satisfy the requested condition.
function rankFinishPairs(entries,named,slots,adjacent,positions=[],positionMode="including"){
 const selected=new Set(positions)
 const races=new Map(),pairs=new Map()
 const ordered=names=>names.slice().sort((a,b)=>a.localeCompare(b))
 const make=names=>({names:ordered(names),matches:[],ahead:[0,0],total:0})
 const id=names=>JSON.stringify(ordered(names))
 if(named.length===2)pairs.set(id(named),make(named))
 for(const row of entries){
   if(!Number.isInteger(row.f)||row.f<1)continue
   if(!races.has(row.order))races.set(row.order,new Map())
   races.get(row.order).set(row.driver,row)
 }
 for(const race of races.values()){
   const rows=[...race.values()]
   for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
     const a=rows[i],b=rows[j]
     if(a.f===b.f||!named.every(n=>a.driver===n||b.driver===n))continue
     if(adjacent?Math.abs(a.f-b.f)!==1:!slots.includes(a.f)||!slots.includes(b.f))continue
     if(adjacent&&selected.size&&(positionMode==="only"?!(selected.has(a.f)&&selected.has(b.f)):!(selected.has(a.f)||selected.has(b.f))))continue
     const names=[a.driver,b.driver],key=id(names)
     if(!pairs.has(key))pairs.set(key,make(names))
     const pair=pairs.get(key),finish=[a,b].sort((x,y)=>x.f-y.f)
     pair.matches.push(finish)
     pair.ahead[pair.names.indexOf(finish[0].driver)]++
     pair.total++
   }
 }
 const list=[...pairs.values()].sort((a,b)=>b.total-a.total||a.names.join(' & ').localeCompare(b.names.join(' & ')))
 list.forEach((r,i)=>{
   r.rank=i&&r.total===list[i-1].total?list[i-1].rank:i+1
   r.leader=r.ahead[0]===r.ahead[1]?null:r.names[r.ahead[0]>r.ahead[1]?0:1]
 })
 return list
}
// Rank maximal chronological windows with no repeated award recipient.
// A repeat slides the beginning past the previous occurrence, so overlapping
// record runs can qualify. Unknown or ambiguous awards interrupt the streak.
function distinctAwardRuns(data,scope,award){
 const races=new Map()
 for(const d of data){if(!races.has(d.order))races.set(d.order,[]);races.get(d.order).push(d)}
 const included=new Set(scope.map(d=>d.order))
 const runs=[]
 let window=[]
 const record=()=>{if(window.length)runs.push({rows:window.slice(),score:window.length})}
 for(const [order,rows] of [...races].sort(([a],[b])=>a-b)){
   if(!included.has(order))continue
   const recipients=rows.filter(d=>award==='pole'?Number(d.pole)===1:Number(d.f)===1)
   if(recipients.length!==1){record();window=[];continue}
   const row=recipients[0]
   const repeat=window.findIndex(d=>d.driver===row.driver)
   if(repeat!==-1){record();window=window.slice(repeat+1)}
   window.push(row)
 }
 record()
 runs.sort((a,b)=>b.score-a.score||a.rows[0].order-b.rows[0].order)
 runs.forEach((r,i)=>{r.rank=i&&r.score===runs[i-1].score?runs[i-1].rank:i+1})
 return runs
}
function distinctAwardQuery(raw){
 const t=clean(raw)
 const distinct=/\b(?:different|unique|distinct|non repeating|without repeats|without repeating|no repeats?|no repeat|no repeating|no driver repeating|no driver repeats?)\b/.test(t)
 if(!distinct)return null
 const streak=/\b(?:streaks?|longest|consecutive|straight|in a row|back to back|runs?|sequence|stretch)\b/.test(t)
 const pole=/\b(?:poles?|pole sitters?|qualifying winners?|qualifiers?|p1 starts?)\b/.test(t)
 const win=/\b(?:wins?|winners?|winning drivers?|victors?|victories)\b/.test(t)
 const direct=/^(?:(?:different|unique|distinct) (?:poles?|pole sitters?|winners?|qualifying winners?))\b/.test(t)
 return (streak||direct)&&(pole||win)?(pole?'pole':'wins'):null
}
// Milestones are cumulative and chronological: count every eligible start up to
// the first result that reaches the requested threshold, not just scoring races.
function milestoneQuery(raw) {
 const phrase=clean(raw.replace(/(\d),(?=\d)/g,'$1'));
 const slowest=/\b(?:longest|slowest|latest|last|most slowly) (?:\w+ ){0,3}(?:to|at|in)\b|\b(?:most|greatest number of|highest number of|largest number of|maximum number of|longest number of) (?:\w+ ){0,2}(?:starts?|races?|rounds?|events?|appearances) (?:needed |taken |did it take )?(?:to|before|until)\b|\b(?:took|needed|required|spent) (?:the )?(?:most|longest|greatest number of) (?:\w+ ){0,2}(?:starts?|races?|rounds?|events?|appearances)\b|\b(?:reached|hit|earned|achieved|got|secured|obtained|recorded) .{1,70} (?:slowest|last|took the longest)\b/;
 const longest=slowest.test(phrase);
 const speed=/\b(?:quickest|fastest|speediest|earliest|first|most rapid) (?:\w+ ){0,3}(?:to|at|in)\b|\b(?:least|fewest|minimum|lowest number of|smallest number of|shortest number of|shortest time in) (?:\w+ ){0,2}(?:starts?|races?|rounds?|events?|appearances)\b|\b(?:how quickly|how fast|how many (?:starts?|races?|rounds?|events?) (?:did|does|to|would|were)|in the (?:least|fewest) (?:starts?|races?)|(?:reached|hit|earned|achieved|got|made it to|recorded|secured|obtained|collected|notched) .{1,70} (?:fastest|quickest|first))\b/;
 if(!longest&&!speed.test(phrase)&&!/\b(?:fastest|quickest|speediest) (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twenty|fifty|hundred)\b/.test(phrase))return null;
 const consecutive=/\b(?:consecutive|straight|in a row|back to back)\b/.test(phrase);
 const small={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
 const numberWords=Object.keys(small).concat(['hundred','thousand','and']);
 const numberTokens=new RegExp('\\b(?:'+Object.keys(small).concat(['hundred','thousand']).join('|')+')(?: (?:'+numberWords.join('|')+'))*\\b','g');
 const numeric=phrase.replace(/\b(\d+)(?:st|nd|rd|th)\b/g,'$1').replace(/\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|thirtieth|fortieth|fiftieth|hundredth|thousandth)\b/g,w=>String(({first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,seventh:7,eighth:8,ninth:9,tenth:10,eleventh:11,twelfth:12,thirteenth:13,fourteenth:14,fifteenth:15,sixteenth:16,seventeenth:17,eighteenth:18,nineteenth:19,twentieth:20,thirtieth:30,fortieth:40,fiftieth:50,hundredth:100,thousandth:1000})[w])).replace(numberTokens,chunk=>{
   let total=0,current=0;for(const word of chunk.split(' ')){if(word==='and')continue;if(word==='hundred')current=(current||1)*100;else if(word==='thousand'){total+=(current||1)*1000;current=0;}else current+=small[word]||0;}return String(total+current);
 });
 const qualifiers='(?:(?:career|all time|lifetime|total|recorded|consecutive|straight|official|series) )*';
 const patterns=[
   ['mll','most laps led awards','(?:most laps led|most laps leading|led the most laps|most laps) (?:awards?|bonuses?|times|races)'],
   ['bonus','bonus points','(?:bonus|extra) (?:points?|pts)'],
   ['led','laps led','(?:laps? (?:led|leading|in the lead|out front)|lead laps?)'],
   ['fl','fastest laps','(?:fastest laps?|quickest laps?|fast laps?|fls?|lap records?|fastest lap awards?)'],
   ['pole','poles','(?:pole(?: positions?)?|qualifying wins?|qualifying victories|qualifying poles?|p1 (?:starts?|qualifying positions?)|1 place starts?)'],
   ['pods','podiums','(?:podiums?|podium finishes?|podium results?|top 3(?:s| finishes?| results?)?|rostrums?|finishes on the podium|top three finishes)'],
   ['wins','wins','(?:race wins?|race victories|wins?|victories|victory|dubs?|ws|checkered flags?|p1 finishes|1 place finishes)'],
   ['pts','points','(?:points?|pts)'],
   ['racesLed','races led','(?:races? led|events? led|races? (?:with a lap led|leading a lap))'],
   ['starts','starts','(?:race starts?|starts?|appearances?|race appearances?|races? (?:started|entered|completed|run|raced)|events? (?:entered|started|completed)|races?|events?|rounds?)'],
   ['laps','scheduled laps in starts','(?:laps? (?:raced|completed|run|driven)|total laps?)'],
   ['gain','places gained','(?:positions?|places?|spots?) (?:gained|made up)|overtakes?'],
   ['invert','inversions','(?:inversions?|field inverts?|inverted fields?)'],
   ['tracks','different tracks','(?:different|unique|distinct) (?:tracks?|circuits?)'],
   ['cars','different car classes','(?:different|unique|distinct) (?:car classes|cars|classes)']
 ];
 const pos=numeric.match(new RegExp('\\b(\\d+) '+qualifiers+'(top|p) ?(\\d{1,2})(?:s| (?:place )?(finishes?|results?|starts?|qualifying positions?))?\\b'));
 if(pos&&+pos[1]>0&&+pos[3]>0){
   const [,n,kind,p,suffix]=pos,qualifying=/start|qualifying/.test(suffix||''),field=qualifying?'q':'f',top=kind==='top';
   return {key:'position',longest,streak:consecutive,label:(consecutive?'consecutive ':'')+(top?'top '+p:'P'+p)+(qualifying?' qualifying starts':' finishes'),target:+n,read:r=>+(r[field]!=null&&(top?r[field]<=+p:r[field]===+p))};
 }
 const verbs=[
   ['wins','wins',/\b(?:win|winning|won|take|claim) (\d+) (?:races?|events?|wins?|victories)\b/],
   ['led','laps led',/\b(?:lead|leading|led) (\d+) laps?\b/],
   ['starts','starts',/\b(?:start|enter|complete|run|race|compete in|participate in) (\d+) (?:races?|rounds?|events?)\b/],
   ['pole','poles',/\b(?:qualify|qualified|start) (?:on|from) pole (\d+) times?\b/],
   ['pods','podiums',/\b(?:podium|finish on the podium) (\d+) times?\b/]
 ];
 for(const [key,label,re] of verbs){const m=numeric.match(re);if(m&&+m[1]>0)return {key,longest,label:(consecutive?'consecutive ':'')+label,target:+m[1],read:metrics[key][1],streak:consecutive};}
 // Match the target and metric together; never interpret a season or track
 // number as the milestone. Metric-first forms such as "win 10 races" work too.
 for(const [key,label,pattern] of patterns){
   const match=numeric.match(new RegExp('\\b(\\d+) '+qualifiers+'(?:'+pattern+')\\b'));
   if(match&&+match[1]>0)return {key,longest,label:(consecutive?'consecutive ':'')+label,target:+match[1],read:metrics[key][1],distinct:key==='tracks'||key==='cars',streak:consecutive};
 }

 return null;
}
function rankMilestones(rows,spec){
 const byDriver=new Map();
 for(const row of rows){if(!Number.isInteger(row.f)||row.f<1)continue;if(!byDriver.has(row.driver))byDriver.set(row.driver,[]);byDriver.get(row.driver).push(row);}
 const list=[];
 for(const [name,starts] of byDriver){
   starts.sort((a,b)=>a.order-b.order);
   const seen=new Set(),trace=[];let total=0;
   for(const r of starts){
     const value=spec.read(r);
     if(spec.distinct){if(value!=null&&value!=='')seen.add(value);total=seen.size;}
     else if(spec.streak)total=+value>0?total+1:0;
     else total+=Number.isFinite(+value)?+value:0;
     trace.push({...r,milestoneTotal:total});
     if(total>=spec.target){list.push({name,score:trace.length,achieved:total,rows:trace,reached:r});break;}
   }
 }
 list.sort((a,b)=>(spec.longest?b.score-a.score:a.score-b.score)||String(a.name).localeCompare(String(b.name)));
 list.forEach((r,i)=>r.rank=i&&r.score===list[i-1].score?list[i-1].rank:i+1);
 return list;
}

function ask(data,raw,override={}){
 if(flagged(raw))return {message:'Did Blam put you up to this?'}
 const milestone=milestoneQuery(raw);
 const notes=[],filters=[]
 const add=(title,fn,subject=false)=>filters.push({title,fn,subject})
 const latest=Math.max(...data.map(d=>d.year))
 // Match historical periods before interpreting a numeric season or driver name.
 const historyText=clean(raw);
 const historicalPeriod=[[/\bstone age\b/,'Stone age',d=>d.era==='stone'],[/\bgolden era\b/,'Golden era',d=>d.era==='golden'],[/\bweekly (?:series )?(?:season |s)?([12])\b/,'Weekly season',d=>d.seasonId==='weekly-'+historyText.match(/\bweekly (?:series )?(?:season |s)?([12])\b/)?.[1]],[/\btouring (?:series )?(?:season |s)?([12])\b/,'Touring season',d=>d.seasonId==='touring-'+historyText.match(/\btouring (?:series )?(?:season |s)?([12])\b/)?.[1]],[/\bweekly (?:series)?\b/,'Weekly Series',d=>d.series==='weekly'],[/\btouring (?:series)?\b/,'Touring Series',d=>d.series==='touring'],[/\bstrictly stock\b/,'Strictly Stock',d=>d.series==='strictly-stock'],[/\btime trials?\b/,'Time Trials',d=>d.series==='time-trials']].find(([pattern])=>pattern.test(historyText));
 if(historicalPeriod){add(historicalPeriod[1],historicalPeriod[2]);raw=raw.replace(new RegExp(historicalPeriod[0].source,'i'),' ');}
 let {text,found,excluded}=raceTerms(data,clean(raw.slice(0,1000).replace(/[’‘]/g,"'")))
 for(const [from,to] of Object.entries(synonyms))text=text.replaceAll(' '+from+' ',' '+to+' ')
 text=text.replace(/\b(?:time spent|spent (?:the )?(?:most )?time|time) (?:out |up )?(?:in )?front\b/g,'laps led').replace(/\b(?:from the back|from last place|from dead last)\b/g,'from last').replace(/\b(?:pole to win|pole conversion)\b/g,'wins from pole').replace(/\b(?:sucks?|sucked|trash|losers?|garbage|slowest)\b/g,'worst average finish').replace(/\b(?:goat|king|dominates?|dominant|owns?|unstoppable|cooks?|beast)\b/g,'most wins').replace(/\b(?:p|position) *(\d+) (?:on the grid|grid slot|on grid)\b/g,'start p$1').replace(/\b(?:lpas|lapz|lasp)\b/g,'laps').replace(/\b(?:leeds?|leed|ledd|leeding)\b/g,'led').replace(/\b(?:quali|qualify|qualified|qualifying|starting|start|grid|started) *p?(\d+)\b/g,'start p$1').replace(/\b(?:from|start) (?:the )?(?:rear|back)\b/g,'from last')
 const dictionary=uniq(words.concat(data.flatMap(x=>clean(x.track+' '+x.driver).split(' '))))
 text=text.trim().split(/\s+/).map(w=>{
 if(w.length>=5&&!dictionary.includes(w)&&!['raced','racing','missed','remove','removed','whenever','after','before','starting','starts','loses','rounds','seasons','passing','passed','never','single','crown','gains','winner','number','leading','starting','leaders','coming','outside','every','racing','fewer','speed','ahead','start','front','times','since','place','driver','field','finisher','worse','better','times','lowest','streaks','outside','position','place','season','never','back','inside','either'].includes(w)){
 const fix=dictionary.find(k=>k.length>=5&&near(w,k));if(fix)w=fix
 }
 const i=ord.indexOf(w),j=cardinal.indexOf(w)
 return i>=0?i:j>=0?j:w
 }).join(' ').replace(/(\d+)(st|nd|rd|th)\b/g,'$1').replace(/\b(?:group|gr|gt) *([1-4])\b/g,'gr $1')
 .replace(/\b(?:this|current|latest) season\b/g,'season '+latest).replace(/\b(?:last|previous) season\b/g,'season '+(latest-1))
 .replace(/\b(?:qual(?:i(?:fy(?:ing)?|fied|fying|s)?|ified)?|q|grid|start(?:s|ed|ing)?|line[ds]? up|roll(?:s|ed|ing)? off|took the green|off the grid)\b/g,'start')
 .replace(/\b(?:finish(?:es|ed|ing)?|came home|ended up|crossed the line|placed|placing|came in|brought it home|winds? up)\b/g,'finish')
 .replace(/\b(?:p(?:osition)?|pos|spot|place) *(\d+)\b/g,'p$1').replace(/\b(?:avg|mean)\b/g,'average')
 .replace(/\b(?:on the box|on the rostrum|top three)\b/g,'podium').replace(/\b(?:victor(?:y|ies)|dubs?|won|winning|winners?|ws|takes? the checkered|took the checkered|checkered flags?)\b/g,'wins')
 ;({data,text}=conditions(data,text,add,notes))
 const has=re=>re.test(text),contains=w=>(' '+text+' ').includes(' '+w+' ')
 const seasons=[...text.matchAll(/\b(?:s|season) *(\d+)\b/g)].map(m=>+m[1])
 const span=text.match(/\b(?:seasons?|s) *(\d+) (?:through|to|thru|and|or|until) (?:s|season)? *(\d+)/)
 if(span){const [,a,b]=span;add('Seasons '+a+'–'+b,d=>/and|or/.test(span[0])?[+a,+b].includes(d.year):d.year>=a&&d.year<=b)}
 else if(seasons.length)add('S'+seasons.join(' / S'),d=>seasons.includes(d.year))
 const round=text.match(/\b(?:r|round|race) *(\d+)\b/)
 if(round)add('Round '+round[1],d=>d.round===+round[1])
 const recent=text.match(/\b(?:last|recent|past) (\d+) (?:races|rounds|events)/)
 if(recent)add('Last '+recent[1]+' races',d=>d.order>data.at(-1).order-Number(recent[1]))
 else if(has(/\b(last|latest|most recent) race\b/))add('Latest race',d=>d.order===data.at(-1).order)
 if(has(/crown jewel/))add('Crown jewels',d=>d.crown)
 const matches=(key,allowShort=false)=>{
 const labels=uniq(data.map(x=>x[key]).filter(Boolean))
 const hit=labels.filter(l=>contains(clean(l))||allowShort&&clean(l).split(' ').some(w=>contains(w)&&labels.filter(y=>clean(y).split(' ').includes(w)).length===1))
 if(hit.length)add(hit.join(' / '),d=>hit.includes(d[key]))
 return hit
 }
 const driverFilterIndex=filters.length
 const named=matches('driver',true),club=matches('team',true)
 const driverFilter=named.length?filters[driverFilterIndex]:null
 for(const k of ['track','category','car']){
 const omit=excluded[k]
 if(omit.size)add('Excluding '+[...omit].join(' / '),d=>!omit.has(d[k]),true)
 const hits=found[k]
 if(!hits.size)continue
 const title=[...hits].map(v=>v==='Porshe'?'Porsche':v).join(' / ')
 add(title,d=>hits.has(d[k]),true)
 }
 if(milestone){
   const list=rankMilestones(data.filter(d=>filters.every(f=>f.fn(d))),milestone);
   return {milestone:true,key:milestone.key,group:'driver',title:(milestone.longest?'Longest to ':'Quickest to ')+milestone.target.toLocaleString('en-US')+' '+milestone.label,target:milestone.target,label:milestone.label,list,filters:filters.map(f=>f.title),notes,asc:!milestone.longest};
 }
 // League-level streaks count consecutive distinct recipients, not repeated
 // awards for one driver. Respect the normal season/track/car race scope.
 const award=distinctAwardQuery(raw)
 if(award){
   const scoped=data.filter(d=>filters.every(f=>f.fn(d)))
   const runs=distinctAwardRuns(data,scoped,award)
   return {distinctRuns:true,award,runs,title:award==='pole'?'Longest streaks of different pole sitters':'Longest streaks of different winners',filters:filters.map(f=>f.title),notes}
 }
 // Joint exact finishing positions are a race-level condition, not two
 // independent driver totals. Either driver may occupy either position.
 const sharedPositions=text.match(/\bfinish (?:in |at |the |positions? |places? |spots? )*p?(\d+)\s*(?:place |position )?(?:(?:and |or |plus |\+ )?p?\d+(?: (?:place|position))?\b)(?: (?:and |or |plus |\+ )?p?\d+(?: (?:place|position))?\b)*/)
   ||text.match(/\bp?\d+(?: (?:place|position))? (?:and |or |plus |\+ )?p?\d+(?: (?:place|position))? (?:finish|finishes)\b/)
 const sharedSlots=sharedPositions?[...sharedPositions[0].matchAll(/\b(?:p)?(\d+)\b/g)].map(m=>+m[1]):[]
 const rawText=clean(raw)
 const adjacent=/\b(?:finish(?:es|ed|ing)?|end(?:ed|ing)? up|placed|came home)\b/.test(rawText)&&/\b(?:beside|next to|alongside|side by side|adjacent|(?:one|1) (?:position|place|spot) apart|consecutive (?:finish(?:ing)? )?positions)\b/.test(rawText)
 const explicitPair=/\b(?:two|2) drivers\b|\b(?:driver pair|pairs|duos|pairings|together|each other|one another)\b/.test(rawText)
 const exactPair=sharedSlots.length===2&&new Set(sharedSlots).size===2&&sharedSlots.every(n=>n>=1&&n<=20)&&(named.length===2||explicitPair)
 if(named.length<=2&&(adjacent||exactPair)){
   const scope=filters.filter(f=>f!==driverFilter)
   const pairPositions=adjacent?uniq((override.pairPositions||[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=15)).sort((a,b)=>a-b):[]
   const pairPositionMode=pairPositions.length>1&&override.pairPositionMode==="only"?"only":"including"
   const pairs=rankFinishPairs(data.filter(x=>scope.every(f=>f.fn(x))),named,sharedSlots,adjacent,pairPositions,pairPositionMode)
   const title=adjacent?'Adjacent finishes':'Shared finishes · '+sharedSlots.slice().sort((a,b)=>a-b).map(n=>'P'+n).join(' & ')
   return {shared:true,pairs,title,names:named,matches:named.length===2?pairs[0].matches:[],adjacent,pairPositions,pairPositionMode,filters:scope.map(f=>f.title),notes}
 }
 if(named.length>=2&&sharedSlots.length===named.length&&new Set(sharedSlots).size===sharedSlots.length&&sharedSlots.every(n=>n>=1&&n<=20)&&! /\b(?:top|outside|at least|at most|or worse|or better)\b/.test(sharedPositions[0])){
   const races=new Map()
   for(const d of data.filter(x=>filters.every(f=>f.fn(x)))){
     if(!races.has(d.order))races.set(d.order,[])
     races.get(d.order).push(d)
   }
   const matches=[...races.values()].filter(rows=>rows.length===named.length&&named.every(n=>rows.some(d=>d.driver===n))&&sharedSlots.every(n=>rows.some(d=>d.f===n)))
      .map(rows=>rows.slice().sort((a,b)=>a.f-b.f))
   return {shared:true,title:'Shared finishes · '+sharedSlots.slice().sort((a,b)=>a-b).map(n=>'P'+n).join(' & '),names:named,matches,filters:filters.filter(f=>f.title!==named.join(' / ')).map(f=>f.title),notes}
 }
 text=text.replace(/\boutside (?:of )?(?:the )?top /g,'outside top ').replace(/\b(?:inside|within) (?:the )?top /g,'top ').replace(/\b(?:start|from) (?:the )?back\b/g,'from last').replace(/\b(?:from|start) (?:the )?(?:number|slot) /g,'start ')
 const posPatterns=[
 ['q',/\b(?:start|from|out of|off|began|beginning|begins?|leaving|in the start)\s+(?:(?:in|from|on|the|at|a|back|position|spot|place|of|p|outside|top|behind|row|number|worse than|better than|further than) +){0,6}p?(\d+)(\+)?\b/],
 ['f',/\b(?:finish|placed|came|coming in|ended|ends|ending|taking|in)\s+(?:(?:in|the|at|a|spot|position|place|of|p|outside|top|behind|number|worse than|better than) +){0,5}p?(\d+)(\+)?\b/]]
 let hasQ=false,hasF=false
 function position(k,m){
 const n=+m[1],v=m[0]
 const op=/outside|behind|worse/.test(v)?'>':/better/.test(v)?'<':/top/.test(v)?'≤':v.includes('+')||text.includes(v+' or worse')||text.includes(v+' or lower')?'≥':text.includes(v+' or better')?'≤':'='
 add((k==='q'?'Start ':'Finish ')+op+' P'+n,d=>d[k]!=null&&({'=':d[k]===n,'>':d[k]>n,'<':d[k]<n,'≤':d[k]<=n,'≥':d[k]>=n}[op]))
 if(k==='q')hasQ=true;else hasF=true
 }
 const qm=text.match(posPatterns[0][1])||text.match(/\bp?(\d+)(?: place)? (?:start|on the start|in start)\b/)
 if(qm)position('q',qm)
 let rest=qm?text.replace(qm[0],' '):text
 if(!qm&&has(/\b(?:wins?|podiums?|laps? led|fastest laps?) (?:from )?outside top \d+/)){
 const outside=text.match(/outside top (\d+)/);position('q',outside);rest=rest.replace(outside[0],' ')
 }
 if(has(/\b(?:from|off|start|on) (?:the |on |from |in )*(?:pole|front row|last|dead last|the back|back of the pack)\b/)){
 const row=has(/front row/),back=has(/last|back of/)
 add(row?'Front row':back?'Last on grid':'From pole',d=>row?d.q&&d.q<=2:back?d.q===d.last:d.q===1);hasQ=true
 }
 const top=rest.match(/\b(outside |missed |no )?top *(\d+)/)
 if(top)position('f',[(top[1]?'outside ':'')+'top '+top[2],top[2]])
 const fm=rest.match(posPatterns[1][1])||rest.match(/\bp?(\d+)(?: place)? finish\b/)||rest.match(/\bp(\d+)\b/)
 if(fm&&!hasF)position('f',fm)
 if(has(/finish(?:ed)? (?:dead )?last|last place finish/)){add('Finished last',d=>d.f===d.last);hasF=true}
 const countLed=rest.match(/\b(at least |over |more than |exactly )?(\d+)\+? laps? led\b/)
 const lapLimit=text.match(/\b(?:led|leading|lead|leads) (?:at least |over |more than |exactly )?(\d+)\+? laps?/)
 if(lapLimit||countLed){
 const v=lapLimit?.[0]||countLed[0],n=+(lapLimit?.[1]||countLed[2])
 add(v,d=>/at least|\+/.test(v)?d.led>=n:/over|more/.test(v)?d.led>n:d.led===n)
 }
 const noWin=has(/\b(?:without|no|didnt|did not|couldnt|never|failed to|but not|not) (?:a |the |any )?wins?\b|lost the race|didnt get the win|in (?:a )?loss|in losses|and lost|but lost|without winning/)
 if(noWin)add('Didn’t win',d=>d.f!==1)
 if(has(/without leading (?:the )?most/))add('No most-laps-led award',d=>!d.mll)
 else if(has(/without (?:ever )?leading|(?:led|leading) (?:no|0) laps/))add('No laps led',d=>!d.led)
 if(has(/(?:without|no|not from) (?:a |the )?pole/))add('Off pole',d=>!d.pole)
 const avg=has(/\baverage|per (?:race|start)/),pct=has(/%|percent|rate|ratio|frequency|how often|proportion/),streak=has(/consecutive|streak|in a row|back to back|straight/)
 const win=has(/\bwins?\b/)&&!noWin,pod=has(/podium|rostrum/),fl=has(/fast(?:est)? laps?|quickest laps?|purple laps?|\bfl\b/)
 const laps=!has(/without leading/)&&has(/\bled\b|\blead(?:s|ing)?\b.*\blaps?\b|\blaps?\b.*\b(?:lead|leading|out front|up front|in front|in the lead|at the front)\b|time (?:out |in |up )?front|lap leaders?|front runn/)
 const pole=has(/\bpoles?\b|\bpole sitters?\b/) && !hasQ&&!has(/without (?:a )?pole/)
 let group=override.group||(has(/by (?:starting|start|qualifying|grid) position|which (?:start|starting) position/)?'q':has(/by finish position/)?'f':has(/by (?:car|class)|which car|what car|rank cars/)?'car':has(/by track|which track|what track|rank tracks|tracks with|by circuit/)?'track':has(/which season|by season|what season|season by season|best season/)?'season':has(/by team|which team|teams with|what team|constructors|rank teams/)?'team':has(/which race|what race|by race|rank races/)?'race':named.length===1&&!has(/by driver/)?'season':'driver')
 const deepWin=win&&has(/(?:worst|lowest|deepest|furthest|farthest|further|farther|way) (?:back|start)|wins? from (?:furthest|farthest)/)
 let key=deepWin?'grid':(countLed||lapLimit)&&has(/times|races|how often/)&&!win?'starts':has(/power (?:rank|rating)|\bpr\b/)?'power':has(/bonus (?:points|pts)/)?'bonus':has(/\bpoints\b|\bpts\b/)?'pts':has(/consistent|consistency|volatile|variation/)?'spread':
 has(/net (?:positions|places|spots)|position change/)?'net':has(/lost (?:the )?(?:most )?(?:places|positions|spots)|(?:places|positions|spots) (?:lost|dropped)|chok|fell back|biggest drop|blew|bottl/)?'loss':
 has(/gain|overtak|passed|passing|comeback|moved up|climb|made up|improv|charg(?:e|ing) through/)?'gain':
 has(/different tracks|unique tracks|how many tracks|most tracks/)?'tracks':has(/different car|unique car|most classes/)?'cars':
 has(/most laps led (?:awards|bonuses)|\bmll\b|races (?:leading|led) the most/)?'mll':
 has(/races (?:with a lap led|led|leading)|led (?:at least )?(?:a|1) lap\b/)?'racesLed':
 win&&(!laps||lapLimit||has(/wins? (?:while|after|when|without|with)/))?'wins':laps?'led':pod?'pods':fl?'fl':pole?'pole':
 has(/invert|inversion/)?'invert':has(/laps (?:run|raced|completed)/)?'laps':has(/(?:best|worst|average|highest|lowest) (?:start|starter)|start average/)?'grid':
 !hasF&&has(/finish|results|best driver|worst driver|best at|worst at/)?'finish':hasF||hasQ||has(/races|starts?|participat|appearances|competed|ran|entered/)?'starts':null
 if(!key&&!override.key)notes.push('No clear statistic found. Ranked by wins as a starting point.')
 key=override.key||key||'wins'
 
 if(win&&key!=='wins'&&!override.key)add('Wins only',d=>d.f===1)
 if(pod&&key!=='pods'&&!override.key)add('Podiums only',d=>d.f<=3)
 if(fl&&key!=='fl'&&!override.key)add('Fastest lap',d=>d.fl)
 if(has(/\b(?:led|leading) (?:a|any|some) laps?\b/)&&key!=='led')add('Led a lap',d=>d.led>0)
 if(group==='team'){add('Assigned teams',d=>d.team);notes.push('Season 4 uses hypothetical teams. Season 5 uses the archive roster.')}
 if(['gain','loss','net','grid'].includes(key)||group==='q')add('Qualifying recorded',d=>d.q)
 if(key==='laps')add('Distance recorded',d=>d.laps)
 if(key==='power')add('Rated races',d=>d.power!=null)
 if(key==='gain'||key==='loss')notes.push('Measured from qualifying to finish. Individual passes aren’t recorded.')
 if(key==='pts')notes.push('Race points include bonuses before championship drops.')
 if(key==='spread')notes.push('Lower variation means more consistent finishes.')

 let [label,read,defaultMode]=metrics[key],binary=['wins','pods','pole','fl','invert','mll','racesLed'].includes(key)
 if(key==='starts'&&hasF&&(pct||streak)){
 const pos=filters.find(f=>/^Finish/.test(f.title))
 if(pos){filters.splice(filters.indexOf(pos),1);read=d=>+pos.fn(d);label=pos.title;binary=true}
 }
 const low=['finish','grid','spread'].includes(key)
 const reverse=deepWin|| (low?has(/worst|highest|least consistent|volatile|terrible|awful/):has(/\b(?:fewest|(?<!at )least|lowest|worst|smallest|minimum total|less)\b/))
 const asc=low?!reverse:reverse
 const single=deepWin||has(/best comeback|biggest choke|\bsingle (?:race|event)|in (?:a|1) race|at once|biggest (?:gain|drop|comeback)/)
 const mode=streak?'streak':pct&&binary?'rate':pct&&key==='led'?'share':single?(asc?'min':'max'):defaultMode||(avg?'avg':'sum')
 const title=mode==='rate'?label+' %':mode==='share'?'Share of scheduled laps led':mode==='streak'?'Consecutive starts · '+label:single?'Single race · '+label.replace('Average ',''):mode==='avg'&&!defaultMode?label+' per start':key==='starts'&&hasF?'Matching finishes':label
 const minimum=+(text.match(/(?:minimum|min|at least) (\d+)\+? (?:starts?|races?)|(\d+)\+ (?:starts?|races?)/)?.slice(1).find(Boolean)||1)
 if(mode==='share')add('Known race distance',d=>d.laps)
 const matched=data.filter(x=>filters.every(f=>f.fn(x)))
 function rank(entries,min){
 const map=new Map()
 for(const r of entries){
 const name=r[group];if(name==null||read(r)==null)continue
 if(!map.has(name))map.set(name,[])
 map.get(name).push(r)
 }
 const list=[]
 for(const [name,rows] of map){
 if(rows.length<min)continue
 const vs=rows.map(read),sum=mode==='distinct'?0:vs.reduce((a,b)=>a+b,0)
 let score=sum
 if(mode==='rate')score=mean(vs)*100
 if(mode==='share')score=100*sum/rows.reduce((a,b)=>a+b.laps,0)
 if(mode==='avg')score=mean(vs)
 if(mode==='sd'){const m=mean(vs);score=Math.sqrt(mean(vs.map(v=>(v-m)**2)))}
 if(mode==='distinct')score=uniq(vs).length
 if(mode==='max')score=Math.max(...vs)
 if(mode==='min')score=Math.min(...vs)
 if(mode==='streak'){
 let run=0;score=0
 for(const v of vs){run=v?run+1:0;score=Math.max(score,run)}
 }
 list.push({name,rows,score:+score.toFixed(4)})
 }
 list.sort((a,b)=>(asc?1:-1)*(a.score-b.score)||String(a.name).localeCompare(String(b.name)))
 let last
 for(const [i,r] of list.entries()){r.rank=last?.score===r.score?last.rank:i+1;last=r}
 return list
 }
 let list=rank(matched,minimum),fallback=false
 if(!list.length){
 fallback=true
 const usable=data.filter(d=>(!['gain','loss','net','grid'].includes(key)||d.q)&&(mode!=='share'||d.laps))
 const subjects=filters.filter(f=>f.subject)
 if(subjects.length)list=rank(usable.filter(d=>subjects.every(f=>f.fn(d))),1)
 if(list.length){
 notes.unshift('No exact matches. Showing all results for '+subjects.map(f=>f.title).join(' · ')+', with other filters removed.')
 }else{
 notes.unshift('No exact matches. Showing all available results for this statistic, without your filters.')
 list=rank(usable,1)
 }
 }
 if(!list.length&&data.length){
 const alt=ask(data,'wins',{key:'wins',group:'driver'})
 alt.notes=['That breakdown is unavailable. Showing overall wins.'];return alt
 }
 return {key,group,title,list,filters:filters.map(f=>f.title).concat(minimum>1?[minimum+'+ starts']:[]),notes,fallback,pct:['rate','share'].includes(mode),asc}
}
// Discover supported questions from real archive dimensions, and validate the
// actual answer before displaying it. No filler or unrelated fallback rankings.
function randomLeaderboard(data,previous=[],rng=Math.random){
 if(!data.length)return null
 const pick=a=>a[Math.min(a.length-1,Math.floor(rng()*a.length))]
 const positions=Array.from({length:15},(_,i)=>i+1)
 const tracks=uniq(data.map(d=>d.track).filter(Boolean)),cars=uniq(data.map(d=>d.car).filter(Boolean))
 const seasons=uniq(data.map(d=>d.year).filter(Boolean)),drivers=uniq(data.map(d=>d.driver).filter(Boolean))
 const scopes=['','',...seasons.map(y=>' in season '+y),...tracks.map(t=>' at '+t),...cars.map(c=>' in '+c),' in one-offs',' excluding one-offs',' in the last 5 races',' in the last 10 races',' in crown jewel races']
 const regular=[
 ['wins','Most wins'],['pods','Most podiums'],['pole','Most poles'],['fl','Most fastest laps'],['led','Most laps led'],
 ['mll','Most laps led awards'],['starts','Most race starts'],['pts','Most points'],['bonus','Most bonus points'],['invert','Most inversions'],
 ['gain','Most places gained'],['loss','Most places lost'],['net','Net places gained'],['finish','Best average finish'],['finish','Worst average finish'],
 ['grid','Best average qualifying'],['power','Highest average power rating'],['spread','Most consistent finishes'],
 ['laps','Most laps completed'],['tracks','Most different tracks'],['cars','Most different car classes'],['racesLed','Most races led'],
 ['wins','Win percentage'],['pods','Podium percentage'],['pole','Pole percentage'],['led','Percentage of laps led'],
 ['wins','Longest winning streak'],['pods','Longest podium streak'],['pole','Longest pole streak'],['gain','Biggest comeback'],['loss','Biggest drop'],
 ['led','Most laps led in a single race'],['pts','Most points in a single race']
 ]
 const condition=()=>{
   const n=pick(positions)
   return pick([' starting in P'+n,' finishing in P'+n,' starting top '+pick([3,5,10]),' finishing top '+pick([3,5,10]),' starting outside top '+pick([3,5]),' finishing outside top '+pick([3,5]),' from pole',' from last',' when leading a lap',' without leading a lap',' without winning'])
 }
 const groupSuffix={driver:'',track:' by track',car:' by car',team:' by team',season:' by season',q:' by starting position',f:' by finish position',race:' by race'}
 const nonzeroKeys=new Set(['wins','pods','pole','fl','led','mll','pts','bonus','invert','gain','loss','racesLed','starts','laps','tracks','cars'])
 const seen=new Set(previous)
 function valid(answer,key,group){
   if(answer.message||answer.fallback||answer.notes?.some(n=>/No clear statistic|unavailable|No exact matches/.test(n)))return false
   if(answer.distinctRuns)return answer.runs.filter(r=>r.score>=2).length>=5
   if(answer.pairs)return answer.pairs.filter(p=>p.total>0).length>=5
   if(!answer.list||answer.key!==key||answer.group!==group)return false
   return answer.list.filter(r=>r.rows.length>=(key==='spread'?2:1)&&Number.isFinite(r.score)&&(!nonzeroKeys.has(key)||r.score>0)).length>=5
 }
 function make(){
   const family=Math.floor(rng()*13)
   let query,key,group='driver'
   if(family===12){
     const m=pick([['wins','5 wins'],['pods','10 podiums'],['pole','3 poles'],['fl','3 fastest laps'],['led','50 laps led'],['pts','500 points'],['starts','20 starts']]);key=m[0];query=pick(['Quickest to ','Longest to '])+m[1]+(rng()<.3?pick(scopes):'')
   }else if(family===0){
     query=pick(['Longest streak of different winners','Longest streak of different poles'])+(rng()<.35?pick(scopes):'')
   }else if(family===1){
     query='Most times finishing beside each other'+(rng()<.6?pick(scopes):'')
   }else if(family===2){
     const a=pick(positions),b=pick(positions.filter(n=>n!==a))
     query='Most times two drivers finished P'+Math.min(a,b)+' and P'+Math.max(a,b)+(rng()<.3?pick(scopes):'')
   }else{
     const metric=pick(regular);key=metric[0];query=metric[1]
     if(family===3&&drivers.length&&!query.startsWith('Longest')){query+=' when '+pick(drivers)+' wins'}
     else if(family===4&&drivers.length&&key==='wins'){query+=' without '+pick(drivers)}
     else if(family>=5&&family<=8&&!query.startsWith('Longest')){query+=condition()}
     if((family===9||family===10)&&!query.startsWith('Longest')){
       group=pick(Object.keys(groupSuffix));query+=groupSuffix[group]
     }
     if(family!==10&&rng()<.65)query+=pick(query.startsWith('Longest')?['','',...seasons.map(y=>' in season '+y)]:scopes)
   }
   return {query,key,group}
 }
 for(let i=0;i<100;i++){
   const {query,key,group}=make();if(seen.has(query))continue
   seen.add(query)
   const answer=ask(data,query)
   if(valid(answer,key,group))return {query,answer}
 }
 const fallback=regular.map(([key,query])=>({key,query})).filter(x=>!previous.includes(x.query))
 while(fallback.length){const i=Math.min(fallback.length-1,Math.floor(rng()*fallback.length)),{key,query}=fallback.splice(i,1)[0],answer=ask(data,query);if(valid(answer,key,'driver'))return {query,answer}}
 return null
}
if(typeof module!=='undefined'){module.exports=ask;module.exports.randomLeaderboard=randomLeaderboard}
if(typeof window==='undefined')return
window.mountGtoQuestions=load=>{
 const host=document.querySelector('#ask-gto')
 const ui=host.attachShadow({mode:'open'})
 const examples=['Most laps led starting in P6','Wins in one-offs','Most laps led starting top 3 in gr4s','Best average finish at Daytona','Most times finishing beside each other','Longest streak of different winners','Longest streak of different poles','Random Leaderboard/Stat']
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 ui.innerHTML=`<link rel="stylesheet" href="ask.css?v=milestones-20261229"><section><header><h2>Ask GTO</h2><small>Race archive</small></header>
 <form><div class="box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg><input type="search" autocomplete="off" aria-label="Ask about GTO results" placeholder="Most laps led starting in P6" maxlength="1000" enterkeyhint="search"></div><button class="go">Rank it →</button></form>
 <div class="samples">${examples.map(x=>'<button>'+x+'</button>').join('')}</div><div id="out" aria-live="polite"></div></section>`
 const el=x=>ui.querySelector(x),out=el('#out'),input=el('input')
 let data,query='',answer,override={},expanded=false,positionFilterOpen=false,randomHistory=[]
 const options=(obj,v)=>Object.entries(obj).map(([k,l])=>'<option value="'+k+'" '+(v===k?'selected':'')+'>'+esc(Array.isArray(l)?l[0]:l)+'</option>').join('')
 function run(){
 data??=load()
 answer=ask(data,query,override);expanded=false;render()
 }
 function render(){
 if(answer.message){
   const message=document.createElement('p')
   message.className='note'
   message.textContent=answer.message
   out.replaceChildren(message)
   return
 }
 if(answer.milestone){
   const {title,list,label,target,filters,notes,asc}=answer;
   const shown=expanded?list:list.slice(0,6),fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
   out.innerHTML=`<div class="result"><header><h3>${esc(title)} ${asc?'↑':'↓'}</h3><button id="clear">Clear ×</button></header>
   <p class="scope">${filters.length?filters.map(esc).join(' &nbsp;·&nbsp; '):'All seasons'}</p>
   ${notes.map(n=>'<p class="note">'+esc(n)+'</p>').join('')}
   <p class="summary">${asc?'Fewest':'Most'} recorded starts needed to reach the milestone within the selected period. Only drivers who have reached it are ranked. Ties share a rank. Expand a driver to see the running total.</p>
   <div class="line titles milestone-line"><span>Rank</span><span>Driver</span><span>Starts to reach</span><span>Reached at</span></div>
   ${shown.map(r=>`<details><summary class="line milestone-line"><b>${r.rank}</b><strong>${esc(r.name)}</strong><b>${r.score}</b><span>${esc(r.reached.season||('Season '+r.reached.year))} R${r.reached.round}</span></summary><div class="breakdown">${r.rows.map((d,i)=>`<a href="?season=${encodeURIComponent(d.seasonId||d.year)}&round=${d.round}#results"><strong>Start ${i+1} · ${esc(d.race)} ↗</strong><span>${fmt(d.milestoneTotal)} ${esc(label)}${i===r.rows.length-1?' · Milestone reached':''}</span></a>`).join('')}</div></details>`).join('')}
   ${!list.length?'<p class="note">No driver has reached this recorded milestone in the selected period.</p>':''}
   ${list.length>6?'<button id="more">'+(expanded?'Show top 6':'Show all '+list.length)+' ↕</button>':''}</div>`;
   el('#clear').onclick=()=>{out.replaceChildren();input.value='';input.focus()};
   if(el('#more'))el('#more').onclick=()=>{expanded=!expanded;render()};
   return;
 }
 if(answer.distinctRuns){
   const {title,runs,award,filters,notes}=answer
   const shown=expanded?runs:runs.slice(0,6)
   const label=award==='pole'?'Pole sitter':'Winner'
   out.innerHTML=`<div class="result"><header><h3>${esc(title)} ↓</h3><button id="clear">Clear ×</button></header>
   <p class="scope">${filters.length?filters.map(esc).join(' &nbsp;·&nbsp; '):'All seasons'}</p>
   ${notes.map(n=>'<p class="note">'+esc(n)+'</p>').join('')}
   <p class="summary">Every race in a streak has a different ${label.toLowerCase()}. A driver cannot repeat within the same streak. Overlapping streaks are allowed; missing or ambiguous ${award==='pole'?'pole':'winner'} records break the streak.${filters.length?' Consecutive races within the selected scope.':''}</p>
   <div class="line titles distinct-line"><span>Rank</span><span>Streak (first – last race)</span><span>Races</span></div>
   ${shown.map(r=>{const first=r.rows[0],last=r.rows.at(-1);return `<details><summary class="line distinct-line"><b>${r.rank}</b><strong>S${first.year} R${first.round} – S${last.year} R${last.round}<small class="distinct-names">${r.rows.map(d=>esc(d.driver.split(' ')[0])).join(' · ')}</small></strong><b>${r.score}</b></summary><div class="breakdown">${r.rows.map(d=>`<a href="?season=${d.year}&round=${d.round}#results"><strong>${esc(d.race||('S'+d.year+' R'+d.round))} ↗</strong><span>${esc(d.driver)} · ${label}</span></a>`).join('')}</div></details>`}).join('')}
   ${!runs.length?'<p class="note">No verified awards in this scope.</p>':''}
   ${runs.length>6?'<button id="more">'+(expanded?'Show top 6':'Show all '+runs.length)+' ↕</button>':''}</div>`
   el('#clear').onclick=()=>{out.replaceChildren();input.value='';input.focus()}
   if(el('#more'))el('#more').onclick=()=>{expanded=!expanded;render()}
   return
 }
 if(answer.pairs){
   const {title,pairs,adjacent,filters,notes,pairPositions,pairPositionMode}=answer
   const shown=expanded?pairs:pairs.slice(0,6)
   const firstName=n=>n.split(' ')[0]
   const h2h=p=>p.total?(p.leader?firstName(p.leader)+' leads':'Tied'):'No matches'
   out.innerHTML=`<div class="result"><header><h3>${esc(title)} ↓</h3><button id="clear">Clear ×</button></header>
   <p class="scope">${filters.length?filters.map(esc).join(' &nbsp;·&nbsp; '):'All seasons'}</p>
   ${notes.map(n=>'<p class="note">'+esc(n)+'</p>').join('')}
   <p class="summary">${adjacent?'Finishing positions exactly one place apart in the same race.':'Both requested positions in the same race, in either order.'} Head-to-head is only for these matching races; scores follow the driver order shown.</p>
   ${adjacent?`<details id="pair-position-filter" class="pair-position-filter"${positionFilterOpen||pairPositions.length?' open':''}>
     <summary><strong>Looking for a certain position?</strong><span class="position-selection">${pairPositions.length?esc(pairPositions.map(n=>'P'+n).join(', ')):'All positions'}</span></summary>
     <div class="position-filter-body">
       <div class="position-chips" role="group" aria-label="Finishing positions">${Array.from({length:15},(_,i)=>i+1).map(n=>`<button type="button" data-pair-position="${n}" aria-pressed="${pairPositions.includes(n)}">P${n}</button>`).join('')}</div>
       ${pairPositions.length>1?`<div class="position-mode" role="group" aria-label="Match selected positions">
         <button type="button" data-pair-mode="including" aria-pressed="${pairPositionMode==='including'}">Including</button>
         <button type="button" data-pair-mode="only" aria-pressed="${pairPositionMode==='only'}">Only</button></div>`:''}
       <p class="summary position-help">${!pairPositions.length?'Select one or more positions to narrow the adjacent-finish rankings.':pairPositionMode==='only'?'Both drivers must finish in selected positions.':'At least one driver must finish in a selected position.'} Each pair still has to finish exactly one place apart.</p>
       ${pairPositions.length?'<button type="button" id="reset-pair-positions">Reset positions</button>':''}
     </div></details>`:''}
   <div class="line pair-line titles"><span>Rank</span><span>Drivers</span><span>Total</span><span>Head-to-head</span></div>
   ${shown.map(p=>`<details${pairs.length===1&&p.total?' open':''}><summary class="line pair-line"><b>${p.rank}</b><strong>${esc(p.names[0])}<br>${esc(p.names[1])}</strong><b>${p.total}</b><span class="pair-h2h"><b>${p.ahead.join(' – ')}</b><small>${esc(h2h(p))}</small></span></summary>
   <div class="breakdown">${p.matches.length?p.matches.map(rows=>`<a href="?season=${rows[0].year}&round=${rows[0].round}#results"><strong>${esc(rows[0].race)} ↗</strong><span>${rows.map(d=>esc('P'+d.f+' '+d.driver)).join(' · ')}</span></a>`).join(''):'<p class="note">No races match those positions together.</p>'}</div></details>`).join('')}
   ${!pairs.length?'<p class="note">No matching driver pairs.</p>':''}
   ${pairs.length>6?'<button id="more">'+(expanded?'Show top 6':'Show all '+pairs.length)+' ↕</button>':''}</div>`
   el('#clear').onclick=()=>{out.replaceChildren();input.value='';input.focus()}
   if(el('#more'))el('#more').onclick=()=>{expanded=!expanded;render()}
   if(adjacent){
     const filter=el('#pair-position-filter')
     filter.ontoggle=()=>{positionFilterOpen=filter.open}
     const change=(positions,mode,focus)=>{
       override.pairPositions=positions
       override.pairPositionMode=positions.length>1?mode:'including'
       positionFilterOpen=true
       run()
       el(focus)?.focus({preventScroll:true})
     }
     filter.querySelectorAll('[data-pair-position]').forEach(button=>button.onclick=()=>{
       const n=Number(button.dataset.pairPosition)
       const positions=pairPositions.includes(n)?pairPositions.filter(v=>v!==n):[...pairPositions,n]
       change(positions,pairPositionMode,'[data-pair-position="'+n+'"]')
     })
     filter.querySelectorAll('[data-pair-mode]').forEach(button=>button.onclick=()=>{
       const mode=button.dataset.pairMode
       change(pairPositions,mode,'[data-pair-mode="'+mode+'"]')
     })
     const reset=el('#reset-pair-positions')
     if(reset)reset.onclick=()=>change([],'including','[data-pair-position="1"]')
   }
   return
 }
 if(answer.shared){
   const {title,names,matches,filters,notes}=answer
   out.innerHTML=`<div class="result"><header><h3>${esc(title)}</h3><button id="clear">Clear ×</button></header>
   <p class="scope">${filters.length?filters.map(esc).join(' &nbsp;·&nbsp; '):'All seasons'}</p>
   ${notes.map(n=>'<p class="note">'+esc(n)+'</p>').join('')}
   <p class="summary">Only races where all selected drivers occupied the requested positions, in either order.</p>
   <div class="line titles"><span>Rank</span><span>Drivers</span><span></span><span>Matching races</span></div>
   <details${matches.length?' open':''}><summary class="line"><b>1</b><strong>${esc(names.join(' & '))}</strong><span></span><b>${matches.length}</b></summary>
   <div class="breakdown">${matches.length?matches.map(rows=>`<a href="?season=${rows[0].year}&round=${rows[0].round}#results"><strong>${esc(rows[0].race)} ↗</strong><span>${rows.map(d=>esc('P'+d.f+' '+d.driver)).join(' · ')}</span></a>`).join(''):'<p class="note">No races match those positions together.</p>'}</div></details></div>`
   el('#clear').onclick=()=>{out.replaceChildren();input.value='';input.focus()}
   return
 }
 const {list,group,key,notes,title,pct,filters,asc,fallback}=answer
 const shown=expanded?list:list.slice(0,6)
 const total=list.reduce((a,b)=>a+b.rows.length,0)
 const fmt=x=>x.toLocaleString('en-US',{maximumFractionDigits:2})+(pct?'%':'')
 out.innerHTML=`<div class="result"><header><h3>${esc(title)} ${asc?'↑':'↓'}</h3><button id="clear">Clear ×</button></header>
 <p class="scope">${fallback?'Requested filters · ':''}${filters.length?filters.map(esc).join(' &nbsp;·&nbsp; '):'All seasons'} </p>
 ${notes.map(n=>'<p class="note">'+esc(n)+'</p>').join('')}
 <div class="adjust"><label>Rank <select id="group">${options(groups,group)}</select></label><label>By <select id="metric">${options(metrics,key)}</select></label></div>
 <div class="summary">${total} race entries · Select a row to see the races</div>
 <div class="line titles"><span>Rank</span><span>${groups[group]}</span><span>Starts</span><span>${esc(title)}</span></div>
 ${shown.map(({name,score,rows,rank})=>`<details><summary class="line"><b>${rank}</b><strong>${esc(group==='q'||group==='f'?'P'+name:name)}</strong><span>${rows.length}</span><b>${fmt(score)}</b></summary><div class="breakdown">${rows.map(d=>`<a href="?season=${d.year}&round=${d.round}#results"><strong>${esc(d.race)} · ${esc(d.car==='Porshe'?'Porsche':d.car)} ↗</strong><span>${esc(d.driver)} · ${d.q?'P'+d.q:'—'} → P${d.f}${d.actual&&d.actual!==d.f?" (actual P"+d.actual+")":""} · ${d.led} led · ${d.pts} pts${d.fl?' · FL':''}${d.pole?' · Pole':''}</span></a>`).join('')}</div></details>`).join('')}
 ${list.length>6?'<button id="more">'+(expanded?'Show top 6':'Show all '+list.length)+' ↕</button>':''}</div>`
 el('#metric').onchange=e=>{override.key=e.target.value;run()}
 el('#group').onchange=e=>{override.group=e.target.value;run()}
 el('#clear').onclick=()=>{out.replaceChildren();input.value='';input.focus()}
 if(el('#more'))el('#more').onclick=()=>{expanded=!expanded;render()}
 }
 function submit(){query=input.value;override={};positionFilterOpen=false;input.blur();run()}
 el('form').onsubmit=e=>{e.preventDefault();submit()}
 el('.samples').onclick=e=>{
   if(e.target.tagName!=='BUTTON')return
   if(e.target.textContent!=='Random Leaderboard/Stat'){input.value=e.target.textContent;submit();return}
   data??=load()
   const picked=randomLeaderboard(data,[query,...randomHistory])
   if(!picked){out.innerHTML='<p class="note">No new leaderboard has at least five qualifying entries right now.</p>';return}
   query=picked.query;input.value=query;input.blur();override={};positionFilterOpen=false;expanded=false;answer=picked.answer
   randomHistory=[query,...randomHistory].slice(0,15)
   render()
 }
}
})()

