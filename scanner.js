'use strict';

function locate(parts) {
  // Directory paths from the folder picker begin with the chosen folder.
  if (/^assettocorsa$/i.test(parts[0]) && /^content$/i.test(parts[1])) return 2;
  if (/^content$/i.test(parts[0])) return 1;
  return 0;
}

async function scanMods(files) {
  const groups = new Map();
  for (const file of files) {
    const parts = (file.webkitRelativePath || file.path || '').split('/');
    const root = locate(parts);
    const [category, id, ...rest] = parts.slice(root);
    if (!/^(cars|tracks)$/i.test(category) || !id || id.startsWith('.') || !rest.length) continue;
    const kind = category.toLowerCase();
    const key = kind + '/' + id.toLowerCase();
    if (!groups.has(key)) groups.set(key, {id, kind, files: new Map()});
    groups.get(key).files.set(rest.join('/').toLowerCase(), file);
  }
  const result = [];
  for (const {id, kind, files: entries} of groups.values()) {
    const findings = [];
    const warn = message => findings.push({level:'note', message});
    const missing = message => findings.push({level:'missing', message});
    const names = [...entries.keys()];
    const hasRootModel = names.some(n => /^[^/]+\.kn5$/.test(n) && entries.get(n).size !== 0);
    if (kind === 'cars') {
      if (!hasRootModel) missing('No nonempty .kn5 model in the car folder.');
      if (!['data.acd','data/car.ini'].some(n => entries.has(n) && entries.get(n).size !== 0)) {
        missing('Neither packed data.acd nor unpacked data/car.ini found.');
      }
      if (!entries.has('ui/ui_car.json')) warn('Missing ui/ui_car.json (menu metadata).');
    } else {
      const layouts = names.filter(n => /^models(?:_[^/]+)?\.ini$/.test(n));
      if (!hasRootModel && !layouts.length) missing('No root .kn5 or models*.ini found.');
      for (const layout of layouts) {
        const file = entries.get(layout);
        if (file.size > 1024 * 1024) { warn(layout + ': too large to inspect.'); continue; }
        try {
          const text = await file.text();
          let count = 0;
          let section = '';
          for (const line of text.split(/\r?\n/)) {
            const header = line.match(/^\s*\[([^\]]+)\]/);
            if (header) { section = header[1]; continue; }
            if (!/^(?:MODEL|DYNAMIC_OBJECT)_\d+$/i.test(section)) continue;
            const match = line.match(/^\s*FILE\s*=\s*(.+?)\s*$/i);
            if (!match) continue;
            const reference = match[1].replace(/\s*[;#].*$/, '').trim().replace(/^["']|["']$/g,'').replaceAll('\\','/').replace(/^\.\//,'');
            if (!/\.kn5$/i.test(reference)) continue;
            count++;
            if (reference.split('/').includes('..') || reference.startsWith('/') || /^[a-z]:/i.test(reference)) {
              warn(layout + ': external model reference not checked (' + reference + ').');
            } else {
              const model = entries.get(reference.toLowerCase());
              if (!model || model.size === 0) missing(layout + ' references missing or empty ' + reference + '.');
            }
          }
          if (!count) warn(layout + ': no model references recognized.');
        } catch { warn(layout + ': could not read model list.'); }
      }
      if (!names.some(n => /^ui\/(?:[^/]+\/)?ui_track\.json$/.test(n))) warn('No ui_track.json found (menu metadata).');
    }
    const unique = findings.filter((f, i) => findings.findIndex(g => g.level === f.level && g.message === f.message) === i);
    result.push({id,kind,findings:unique,status:unique.some(f=>f.level==='missing')?'missing':unique.length?'note':'ok'});
  }
  const order = {missing:0,note:1,ok:2};
  return result.sort((a,b)=>order[a.status]-order[b.status] || a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id));
}

if (typeof module !== 'undefined') module.exports = {scanMods};
