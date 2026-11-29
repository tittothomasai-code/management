export function patchSeam3dGameHtml(html) {
  const link = '<a id="seam3dEntry" href="./seam-3d/" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;min-height:36px;padding:4px 10px;border:1px solid #567;border-radius:4px;background:#162633;color:#def;text-decoration:none">Seam 3D</a>';
  const script = '<script src="./seam-3d/launch.js?v=1" defer></script>';
  if (!html.includes('id="seam3dEntry"')) {
    const anchor = /(<div id="hudTools">)/;
    if (!anchor.test(html)) throw new Error('Drilling Tools menu not found; cannot add Seam 3D.');
    html = html.replace(anchor, '$1\n'+link);
  }
  if (!html.includes('./seam-3d/launch.js')) {
    if (!html.includes('</body>')) throw new Error('Drilling game body not found.');
    html = html.replace('</body>', script+'\n</body>');
  }
  return html;
}
