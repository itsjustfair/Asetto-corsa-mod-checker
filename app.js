'use strict';
const $ = id => document.getElementById(id);
const names = {missing:'Check files',note:'Review',ok:'Passed checks'};
let rows = [], run = 0, folders = new Map();
function setText(tag,text) { const el=document.createElement(tag); el.textContent=text; return el; }
function render() {
  const query=$('search').value.trim().toLowerCase(), mode=$('filter').value;
  const selection=rows.filter(r=>r.id.toLowerCase().includes(query)&&(mode==='all'||(mode==='issues'?r.status!=='ok':r.kind===mode)));
  const frag=document.createDocumentFragment();
  for (const row of selection) {
    const tr=document.createElement('tr');
    tr.append(setText('td',row.kind==='cars'?'Car':'Track'),setText('td',row.id));
    const state=setText('td',names[row.status]); state.className=row.status;
    tr.append(state,setText('td',row.findings.map(f=>f.message).join(' ') || 'No issues found by these checks.'));
    frag.append(tr);
  }
  $('results').replaceChildren(frag);
  $('count').textContent=rows.length ? 'Showing '+selection.length+' of '+rows.length+' mods' : '';
  $('table').hidden=!rows.length;
}
async function scan(files, label) {
  const token=++run;
  $('status').textContent='Scanning…'; $('status').setAttribute('aria-busy','true');
  try {
    const result=await scanMods(files);
    if (token!==run) return;
    rows=result;
    const count=s=>rows.filter(r=>r.status===s).length;
    $('status').textContent=rows.length
      ? label+': '+rows.length+' mods · '+count('missing')+' to check · '+count('note')+' with notes'
      : 'No mods found. Pick the content, cars or tracks folder.';
  } catch { if(token!==run) return; rows=[]; $('status').textContent='Could not scan that folder. Try picking cars or tracks separately.'; }
  $('status').setAttribute('aria-busy','false'); render();
}
$('folder').addEventListener('change',()=>{
  const files=Array.from($('folder').files);
  if(!files.length) return;
  const root=files[0].webkitRelativePath.split('/')[0];
  // Users can pick cars and tracks separately without scanning the entire game.
  if (/^cars$|^tracks$/i.test(root)) {
    folders.set(root.toLowerCase(),files);
    scan([...folders.values()].flat(),[...folders.keys()].join(' + '));
  } else { folders.clear(); scan(files,root); }
  $('folder').value='';
});
$('demo').addEventListener('click',()=>{
  folders.clear();
  const f=(path,body='demo')=>({path,size:body.length,text:async()=>body});
  scan([f('content/cars/sample_miata/sample.kn5'),f('content/cars/sample_miata/data.acd'),f('content/cars/sample_miata/ui/ui_car.json'),
    f('content/tracks/sample_shutoko/models_main.ini','[MODEL_0]\nFILE=road.kn5\n[MODEL_1]\nFILE=missing_pits.kn5\n'),
    f('content/tracks/sample_shutoko/road.kn5'),f('content/tracks/sample_shutoko/ui/main/ui_track.json')],'Demo');
});
$('search').addEventListener('input',render); $('filter').addEventListener('change',render);
