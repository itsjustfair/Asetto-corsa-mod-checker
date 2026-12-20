const {test}=require('node:test');
const assert=require('node:assert/strict');
const {scanMods}=require('./scanner');
const f=(path,data='file')=>({path,size:data.length,text:async()=>data});
test('valid packed car in full install folder',async()=>{
 const p='assettocorsa/content/cars/miata/';
 const [x]=await scanMods(['car.kn5','data.acd','ui/ui_car.json'].map(n=>f(p+n)));
 assert.equal(x.status,'ok');
});
test('unpacked car is recognized; missing model is flagged',async()=>{
 const [x]=await scanMods([f('cars/example/data/car.ini')]);
 assert.equal(x.status,'missing'); assert.equal(x.findings.length,2);
});
test('track layouts detect missing model and ignore filename case',async()=>{
 const p='content/tracks/shuto/';
 const [x]=await scanMods([f(p+'models_main.ini','[MODEL_0]\nFILE=ROAD.kn5\n[MODEL_1]\nFILE=pits.kn5\n'),f(p+'road.kn5'),f(p+'ui/main/ui_track.json')]);
 assert.equal(x.findings.length,1); assert.match(x.findings[0].message,/pits\.kn5/);
});
test('single-layout track does not need models.ini',async()=>{
 const [x]=await scanMods([f('tracks/example/example.kn5'),f('tracks/example/ui/ui_track.json')]);
 assert.equal(x.status,'ok');
});
test('external model references produce a note, not a missing file',async()=>{
 const p='tracks/test/';
 const [x]=await scanMods([f(p+'models.ini','[MODEL_0]\nFILE=../shared.kn5'),f(p+'ui/ui_track.json')]);
 assert.equal(x.status,'note');
});
test('empty files and unrelated folders',async()=>{
 const [x]=await scanMods([f('extension/config/track.ini'),f('cars/empty/empty.kn5',''),f('cars/empty/data.acd','')]);
 assert.equal(x.findings.filter(y=>y.level==='missing').length,2);
 assert.equal((await scanMods([f('extension/config/track.ini')])).length,0);
});
test('folder picker and demo update the visible report',async()=>{
 const vm=require('node:vm'),fs=require('node:fs');
 const els={};
 const node=()=>({value:'',events:{},children:[],append(...n){this.children.push(...n)},replaceChildren(...n){this.children=n},addEventListener(k,fn){this.events[k]=fn},setAttribute(){}});
 const context=vm.createContext({document:{getElementById:id=>els[id]??=node(),createElement:node,createDocumentFragment:node}});
 for(const file of ['scanner.js','app.js']) vm.runInContext(fs.readFileSync(file,'utf8'),context);
 els.filter.value='all';
 els.demo.events.click(); await new Promise(r=>setImmediate(r));
 assert.match(els.status.textContent,/2 mods.*1 to check/); assert.equal(els.results.children[0].children.length,2);
 els.filter.value='issues';els.filter.events.change();
 assert.equal(els.results.children[0].children.length,1);
 els.folder.files=[{...f('x'),webkitRelativePath:'cars/actual/actual.kn5'}];els.folder.events.change();await new Promise(r=>setImmediate(r));
 assert.match(els.status.textContent,/cars: 1 mods/);
});
