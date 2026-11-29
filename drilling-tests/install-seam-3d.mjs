// Patch the manifest-verified live launcher; never overwrite it with a stale checkout.
function replaceOnce(input, expected, replacement, label) {
  if (input.split(expected).length !== 2) throw new Error('Unexpected Drill launcher source: '+label);
  return input.replace(expected,replacement);
}

export function patchSeam3dGameHtml(html) {
  const script = /(<script type="module" src="\.\/start\.js)(?:\?[^"]*)?(">)/g;
  if ([...html.matchAll(script)].length !== 1) throw new Error('Drilling start module not found or duplicated.');
  return html.replace(/\n?<a\b[^>]*\bid="seam3dEntry"[^>]*>[\s\S]*?<\/a>/g,'')
    .replace(/<script\b[^>]*\bsrc="\.\/seam-3d\/launch\.js(?:\?[^"]*)?"[^>]*><\/script>[ \t]*\n?/g,'')
    .replace(script,'$1?v=seam-drill-v1$2');
}

export function patchSeam3dStartJs(js) {
  const leaf = "['seam3d','⛏','Seam 3D','Explore the roof, floor and sweet zone · illustrative geology'],";
  const action = " if(go=='seam3d'){window.open(new URL('./seam-3d/',location.href),'_blank','noopener,noreferrer');return}";
  const installed = js.includes(leaf) && js.includes(action);
  if (installed) return js;
  if (js.includes(leaf) || js.includes(action)) throw new Error('Partial Seam 3D Drill launcher.');
  js = replaceOnce(js,'drill:[hasSave()', 'drill:['+leaf+'hasSave()', 'Drill list');
  return replaceOnce(js," if(go=='sim'){ST.menu='sim';return render()}",action+"\n if(go=='sim'){ST.menu='sim';return render()}",'Drill actions');
}
