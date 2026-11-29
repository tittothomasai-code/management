// Add the same entry to dynamically rebuilt start and Settings menus.
(() => {
  const link = (id, role, href) => {
    const a = document.createElement('a');
    Object.assign(a, {id, href, target:'_blank', rel:'noopener noreferrer', textContent:'Seam 3D'});
    if (role) a.setAttribute('role', role);
    return a;
  };
  const href = document.getElementById('seam3dEntry')?.href;
  if (!href) return;
  function install() {
    const start = document.getElementById('stMenu');
    if (start && !document.getElementById('stSeam3d')) {
      start.insertBefore(link('stSeam3d','menuitem',href), start.querySelector('.hint'));
    }
    const settings = document.getElementById('uig_set');
    if (settings && !document.getElementById('setSeam3d')) {
      const a = link('setSeam3d',null,href);
      a.style.cssText='display:block;color:#9cf;font-size:12px;margin:6px 0';
      settings.appendChild(a);
    }
  }
  install();
  new MutationObserver(install).observe(document.body,{childList:true,subtree:true});
})();
