/* Should this device draw 3D? Kept apart from three.js so that visitors who get still pictures never download it.
   Loaded as a plain script so the answer is known before the first paint and the page does not jump.
   ?gl=force and ?gl=off override the answer for testing. */
window.canDraw = (() => {
  const q = new URLSearchParams(location.search); if (q.get('gl') === 'force') return true; if (q.get('gl') === 'off') return false;
  if (navigator.connection?.saveData || (navigator.deviceMemory || 8) <= 2) return false;
  try {
    const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!g) return false;
    const x = g.getExtension('WEBGL_debug_renderer_info'), name = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name); // no graphics chip: drawing would freeze the page
  } catch { return false; }
})();
