// Same-origin, precached modules. Keep camera input responsive while rebuilding
// an inventory or growing the orchard. Transfer the two buffers without copying.
importScripts('/assets/js/lote-manager.js?v=40', '/assets/js/lote-nature.js?v=2',
  '/assets/js/lote-stone.js?v=2', '/assets/js/lote-wildlife.js?v=1', '/assets/js/lote-3d-diorama.js?v=49');

self.onmessage = event => {
  const mesh = self.LoteDiorama3D.buildParaisoWorldMeshes({ ...event.data, loteManager: self.LoteManager });
  self.postMessage(mesh, [mesh.triangles.buffer, mesh.lines.buffer]);
};
