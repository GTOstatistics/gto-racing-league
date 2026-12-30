const assert=require('node:assert/strict')
const fs=require('node:fs')
const ask=require('../questions.js')
global.window={}
require('../data.js');window.GTO_DATA.seasons=window.GTO_DATA.seasons.filter(s=>!s.historical);
const source=fs.readFileSync(__dirname+'/../app.js','utf8')
function section(a,b){return source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length))}
const index=section('const carClassOrder','function getScheduleRounds')+section('function enhTrackName','const enhCrownJewelRaces')
const {getCarClass,enhTrackName,getArchiveRounds}=Function(index+';return {getCarClass,enhTrackName,getArchiveRounds}')()
const rows=[]
let order=0
for(const s of window.GTO_DATA.seasons)for(const {index:i,race} of getArchiveRounds(s)){
 const category=getCarClass(race),track=enhTrackName(race),car=category==='One-off'?(race.name.match(/\(([^)]+)\)/)?.[1]||category):category
 for(const d of s.drivers){
 const r=d.results[i]
 if(r?.position)rows.push({driver:d.name,car,category,track,year:+s.id,round:i+1,season:s.name,f:r.position,q:r.qualifyingPosition,pole:+!!r.pole,fl:+!!r.fastestLap,led:r.lapsLed||0,order})
 }
 order++
}
let count=0
function check(q,fn){
 const a=ask(rows,q)
 assert(!a.fallback,q+' unexpected fallback')
 const got=a.list.flatMap(x=>x.rows)
 assert.deepEqual(got.map(x=>rows.indexOf(x)).sort(),rows.map((x,i)=>fn(x)?i:null).filter(x=>x!==null).sort(),q+' '+a.filters.join(' '))
 count++
 return a
}
for(let i=1;i<=4;i++)for(const prefix of ['gr','Gr.','GR. ','group ','GT','grp-'])for(const suffix of ['','s',"'s"]){
 check('most laps led starting top 3 in '+prefix+i+suffix,d=>d.category==='Gr.'+i&&d.q&&d.q<=3)
}
for(const key of ['track','car'])for(const name of new Set(rows.map(d=>d[key])))check('wins in '+name,d=>d[key]===name)
for(const alias of ['one off','one-offs','oneoff','1 offs'])check('most wins in '+alias,d=>d.category==='One-off')
for(const [alias,car] of Object.entries({'ta2':'TA2s','bac mono':"Mono's",radical:'Radicals','go-kart':'Karts','a110':'A 110s','red bull jr':'Red Bull Junior','bmw e46':'E46',porsche:'Porshe','honda civic':'Civics','group two':'Gr.2'}))check('wins in '+alias,d=>d.car===car)
for(const [alias,track] of Object.entries({'bathurst':'Mount Panorama','the glen':'Watkins Glen',lemans:'Le Mans','daytona rc':'Daytona Road Course','daytona oval':'Daytona 50.0','ssrx':'Route X',nurb:'Nurburgring',alsace:'Alasce',laguna:'Laguna Seca'}))check('wins at '+alias,d=>d.track===track)
check('most wins in one off cars at bathurst',d=>d.category==='One-off'&&d.track==='Mount Panorama')
check('most laps led starting in p6',d=>d.q===6)
check('who leads the most laps after qualifying in 6th place',d=>d.q===6)
check('wins at the glen in gr2s',d=>d.track==='Watkins Glen'&&d.car==='Gr.2')
const a=check('most laps led starting top 3 in gr4s',d=>d.category==='Gr.4'&&d.q&&d.q<=3)
assert.deepEqual(a.list.map(x=>x.score),[18,11,3,0,0])
console.log(count,'checks passed',a.filters,a.list.map(x=>[x.name,x.rows.length,x.score]))
const empty=ask(rows,'most laps led starting p99 in gr4s')
assert(empty.fallback&&empty.list.length&&empty.list.every(x=>x.rows.every(d=>d.car==='Gr.4')))
assert(ask(rows,'most wins in gr4s at Bathurst').fallback)
assert(ask(rows,'mushy banana').list.length)

const otherCars=d=>d.category!=='One-off'
for(const q of ["Most laps led in cars that aren’t one offs",'laps led excluding one-offs','most laps led in non-oneoffs','laps led in everything except one offs']){
 const a=check(q,otherCars)
 assert.equal(a.key,'led')
 assert.equal(a.list[0].score,152)
}
check('wins excluding gr2s and gr4s',d=>!['Gr.2','Gr.4'].includes(d.category))
check('wins anywhere but daytona',d=>!d.track.startsWith('Daytona'))
for(const q of ['average finish when you lead a lap','avg finish when leading','mean finish after leading at least one lap','avg finish with laps led']){
 const a=check(q,d=>d.led>0)
 assert.equal(a.key,'finish')
 assert.equal(a.list[0].score,2.3333)
}
check('wins after leading 5+ laps',d=>d.led>=5)
check('average finish when you don’t lead a lap',d=>!d.led)
check('avg finish when you start on pole',d=>d.pole)
const races=(name,test)=>new Set(rows.filter(d=>d.driver.startsWith(name+' ')&&test(d)).map(d=>d.order))
const won=races('Javin',d=>d.f===1)
for(const q of ['average finish when javin wins','average finish in races won by Javin Tucker','avg finish whenever Tucker won','avg finish when Javin gets a win']){
 const a=check(q,d=>won.has(d.order))
 assert.equal(a.key,'finish')
 assert.equal(a.group,'driver')
 assert.equal(a.list[0].rows.length,15)
}
check("wins when Javin doesn't win",d=>!won.has(d.order))
const entered=races('Gavyn',()=>true)
check("most wins when Gavyn didn't race",d=>!entered.has(d.order))
const led=races('Jack',d=>d.led>0)
check('podiums when jackthepack leads a lap',d=>led.has(d.order))
const snapshot=JSON.stringify(rows)
for(const q of ['most wins if javin didn’t race','wins without Javin Tucker','most wins if Tucker never raced','wins if Javin and Gavyn did not race']){
 const a=ask(rows,q)
 assert.equal(a.group,'driver')
 assert.equal(a.key,'wins')
 const kept=rows.filter(d=>!d.driver.startsWith('Javin')&&(!q.includes('and Gavyn')||!d.driver.startsWith('Gavyn')))
 for(const x of a.list){
   const wins=[...new Set(kept.map(d=>d.order))].filter(order=>kept.filter(d=>d.order===order).sort((a,b)=>a.f-b.f)[0].driver===x.name)
   assert.equal(x.score,wins.length,q+' '+x.name)
 }
 assert.equal(a.list.reduce((sum,x)=>sum+x.score,0),51)
}
assert.equal(snapshot,JSON.stringify(rows))
console.log(count,'archive row checks plus hypothetical rankings passed')

const excluded=new Set(['Gavyn Morrison','David Pinkston','Javin Tucker'])
const remaining=rows.filter(d=>!excluded.has(d.driver))
const expectedWinners=Array.from({length:order},(_,i)=>remaining.filter(d=>d.order===i).sort((a,b)=>a.f-b.f)[0].driver)
for(const q of [
 'most wins if gavyn, david, and javin didn’t raced',
 "most wins if Gavyn, David and Javin didn't race",
 'most wins if gavyn david javin never raced',
 'wins without Gavyn Morrison, David Pinkston, Javin Tucker',
 'wins excluding Morrison, Pinkston & Tucker',
 'wins without cbcmorrison + ironhardt8 + javin',
 'if javin, gavyn and david did not race who has the most wins'
]){
 const a=ask(rows,q)
 assert(!a.fallback,q)
 assert.equal(a.key,'wins',q)
 assert.equal(a.group,'driver',q)
 const entries=a.list.flatMap(x=>x.rows)
 assert.equal(entries.length,remaining.length,q)
 assert(entries.every(d=>!excluded.has(d.driver)),q)
 assert.deepEqual(entries.filter(d=>d.f===1).sort((a,b)=>a.order-b.order).map(d=>d.driver),expectedWinners,q)
 for(const x of a.list)assert.equal(x.score,expectedWinners.filter(n=>n===x.name).length,q)
}
check('wins by driver for gavyn, david and javin',d=>excluded.has(d.driver))
console.log('Driver list checks passed')

const warning='Did Blam put you up to this?'
for(const term of ['FAGGOT','f.a.g','n1gg3r','n i g g a','Sp!c','k\u200bike','ｄｙｋｅ','wetbacks','ch!nk','f@gg0ts','n!gger!']){
 assert.equal(ask(rows,'most wins '+term+' in gr4s').message,warning,term)
}
for(const name of new Set([...rows.flatMap(d=>[d.driver,d.track,d.car]),'racers','most race wins','black flag','white flag','racing in Japan','last race','homologation','Niger','Nigeria','raccoon','Scunthorpe','flag to flag','track record'])){
 assert(!ask(rows,'wins at '+name).message,name)
}
// Exercise the same submit handler used by Rank it and the keyboard.
const nodes=new Map()
const ui={querySelector(selector){
 if(!nodes.has(selector))nodes.set(selector,{blur(){},replaceChildren(node){this.innerHTML=node?.textContent||''}})
 return nodes.get(selector)
}}
global.document={querySelector:()=>({attachShadow:()=>ui}),createElement:()=>({})}
delete require.cache[require.resolve('../questions.js')]
require('../questions.js')
window.mountGtoQuestions(()=>rows)
function submit(value){
 ui.querySelector('input').value=value
 ui.querySelector('form').onsubmit({preventDefault(){}})
 return ui.querySelector('#out').innerHTML
}
assert.match(submit('most wins'),/Javin Tucker/)
assert.equal(submit('most wins faggot'),warning)
assert.match(submit('most laps led'),/Laps led/)
console.log('Question moderation and resubmission checks passed')

for(const question of ['gay drivers','who is the gayest','is javin g.a.y?', 'being G@Y','queer drivers','is he homosexual','most racist driver','rAc!st jokes','racism','racial slurs','white supremacy','I hate all black people','asians are inferior','go back to your country']){
 assert.equal(submit(question),warning,question)
}
assert.match(submit('most race wins'),/Javin Tucker/)
console.log('Topic and racing vocabulary checks passed')
