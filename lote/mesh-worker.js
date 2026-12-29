// Same-origin, precached modules. Keep camera input responsive while rebuilding
// an inventory or growing the orchard. Transfer the buffers without copying.
importScripts('/assets/js/lote-manager.js?v=53', '/assets/js/lote-nature.js?v=9',
  '/assets/js/lote-stone.js?v=10', '/assets/js/lote-wildlife.js?v=6',
  '/assets/js/lote-garage-proposals.js?v=7', '/assets/js/lote-3d-diorama.js?v=175');

self.onmessage = event => {
  const mesh = self.LoteDiorama3D.buildParaisoWorldMeshes({ ...event.data, loteManager: self.LoteManager });
  self.postMessage(mesh, [mesh.triangles.buffer, mesh.lines.buffer, mesh.blockers.buffer, mesh.sightGroups.buffer]);
};
