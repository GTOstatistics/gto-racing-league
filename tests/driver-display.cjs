const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = fs.readFileSync(require.resolve('../app.js'), 'utf8');
const line = name => src.split('\n').find(l => l.startsWith('  const '+name+' ='));
const button = { dataset:{}, append(){}, setAttribute(k,v){ this[k]=v; }, getAttribute(k){ return this[k]; }, addEventListener(_,click){ this.click=click; }, closest(){ return {cells:[1],after(){}}; } };
const cell = {textContent:'14',childNodes:[],querySelector(){ return null; },append(){}};
const detail = {};
const body = {rows:[{cells:[cell]}], querySelector(){ return null; }};
const table = {tBodies:[body],tHead:{rows:[{cells:[{querySelector:()=>({getAttribute:()=> 'points',firstChild:{textContent:'Points'}})}]}]}};
const doc = {createElement: tag => tag === 'button' ? button : {insertCell:()=>detail}};
const run = Function('state','document',[
  ...['normalizeDriverName','escapeHtml','displayDriverName','driverLabel','driverLink'].map(line),
  src.slice(src.indexOf('  function wireLeaderboardStats'),src.indexOf('  function renderStandings(standings)',src.indexOf('  function wireLeaderboardStats'))),
  'return {displayDriverName, driverLink, wireLeaderboardStats};'
].join('\n'))({},doc);
assert.equal(run.displayDriverName('GT4'),'Dmitri Franco');
assert.equal(run.displayDriverName('Gr.4'),'Gr.4');
assert.match(run.driverLink('GT4'),/data-driver-name="GT4">Dmitri Franco/);
let used;
run.wireLeaderboardStats(table,'standings','5',[{name:'GT4'}],'data-sort-key',d=>{
  used = d.name;
  return [{label:'Season 5 · R1 Daytona 50.0',value:'14 points'}];
});
assert.equal(button['aria-label'],'Dmitri Franco: 14 points');
button.click();
assert.match(detail.innerHTML,/Dmitri Franco · Points/);
assert.doesNotMatch(detail.innerHTML,/GT4/);
assert.equal(used,'GT4');
console.log('Dmitri Franco appears in the standings drill-down and accessible control with the original driver key intact.');
