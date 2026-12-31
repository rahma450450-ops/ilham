import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, textureCompress, prune, dedup } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const [,, out, size, ...files] = process.argv;
for (const f of files) {
  const doc = await io.read(f);
  for (const m of doc.getRoot().listMaterials()) if (size!=='0') m.setNormalTexture(m.getName().includes('opacity')?null:m.getNormalTexture());
  // drop morph targets: not used in game
  for (const m of doc.getRoot().listMeshes()) { m.setWeights([]); for (const p of m.listPrimitives()) for (const t of p.listTargets()) p.removeTarget(t); }
  const tr=[dequantize(), prune({keepLeaves:true}), dedup()];
  if (size!=='0') tr.push(textureCompress({encoder: sharp, targetFormat:'png', resize:[+size,+size]}));
  await doc.transform(...tr);
  for (const e of doc.getRoot().listExtensionsUsed()) if (['EXT_meshopt_compression','EXT_texture_webp','KHR_mesh_quantization'].includes(e.extensionName)) e.dispose();
  await io.write(out + '/' + f.split('/').pop(), doc);
}
