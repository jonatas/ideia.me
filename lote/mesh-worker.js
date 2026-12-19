// Same-origin, precached modules. Keep camera input responsive while rebuilding
// an inventory or growing the orchard. Transfer the two buffers without copying.
importScripts('/assets/js/lote-manager.js?v=48', '/assets/js/lote-nature.js?v=4',
  '/assets/js/lote-stone.js?v=6', '/assets/js/lote-wildlife.js?v=3', '/assets/js/lote-3d-diorama.js?v=60');

self.onmessage = event => {
  const mesh = self.LoteDiorama3D.buildParaisoWorldMeshes({ ...event.data, loteManager: self.LoteManager });
  self.postMessage(mesh, [mesh.triangles.buffer, mesh.lines.buffer]);
};
