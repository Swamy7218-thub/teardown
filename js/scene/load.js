/* Loads models and textures and reports real progress in bytes. */
import * as T from '../../vendor/three-kit.min.js?v=1223';
const at = p => new URL('../../models/'+p, import.meta.url).href;
export async function load(names, onBytes) {
  const sizes = await fetch(at('sizes.json')).then(r => r.json()), file = n => sizes[n+'.json'] ? n+'.json' : n, total = names.reduce((a, n) => a+(sizes[file(n)] || 0), 0); let got = 0;   // hosts that refuse .glb get the same model wrapped as JSON
  const bytes = async n => { const r = await fetch(at(file(n))); if (!r.ok) throw new Error(n+' '+r.status); if (!r.body) return new Uint8Array(await r.arrayBuffer()); const rd = r.body.getReader(), out = []; for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); got += value.length; onBytes?.(Math.min(1, got/total)); } const b = new Uint8Array(out.reduce((a, c) => a+c.length, 0)); let o = 0; for (const c of out) { b.set(c, o); o += c.length; } return file(n) === n ? b : Uint8Array.from(atob(JSON.parse(new TextDecoder().decode(b)).glb), c => c.charCodeAt(0)); };
  const gl = new T.GLTFLoader(); gl.setMeshoptDecoder(T.MeshoptDecoder);
  const R = {}; await Promise.all(names.map(async n => {
    const b = await bytes(n), k = n.replace(/\.\w+$/, '').replace(/-(\w)/g, (_, c) => c.toUpperCase());
    if (n.endsWith('.glb')) R[k] = (await gl.parseAsync(b.buffer, '')).scene;
    else { const u = URL.createObjectURL(new Blob([b], { type: 'image/webp' })), im = new Image(); im.src = u; await im.decode(); const t = new T.Texture(im); t.flipY = false; t.anisotropy = 8; if (/light/.test(n)) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; R[k] = t; setTimeout(() => URL.revokeObjectURL(u), 4000); }
  }));
  return R;
}
