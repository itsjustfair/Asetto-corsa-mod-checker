# Assetto Corsa Mod Checker

An unofficial, offline browser tool for Assetto Corsa (original PC title). It finds common missing mod files without installing, deleting or editing anything.

1. Extract the ZIP and open index.html in Chrome or Edge.
2. Click the folder picker and select Assetto Corsa's content folder. The Steam default is C:\Program Files (x86)\Steam\steamapps\common\assettocorsa\content. You can also select cars or tracks separately.
3. Use **Findings only** to focus on missing files and metadata notes. Try **Try demo** before scanning a real installation.

The browser may ask for folder access. Files are read locally, never sent to a server. The scanner reads filenames and track model-list INIs, not actual models or game binaries.

Checks include a car model, packed or unpacked car data, menu metadata, and the .kn5 references in track layout INIs. A passed check is only a file-level result. The tool cannot infer wholly empty directories from the browser file picker or check every CSP/DLC dependency, launch problem, or mod conflict. Check Content Manager and the game's logs for those.

Run the project tests with `node --test scanner.test.cjs` (Node 18+).
