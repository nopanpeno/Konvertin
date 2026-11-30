import * as THREE from 'three';
import { fail, result } from '@/lib/browserTools/common';
export default async function models(file, tool, ctx) {
  const buffer = await file.arrayBuffer(); let source;
  const manager = new THREE.LoadingManager(); manager.setURLModifier(url => { if (!url.startsWith('data:') && !url.startsWith('blob:')) throw fail('Aset eksternal tidak dimuat. Gunakan model dengan buffer tertanam atau GLB.'); return url; });
  ctx.progress(0.15);
  if (tool.source === 'stl') { const { STLLoader } = await import('three/examples/jsm/loaders/STLLoader.js'); source = new THREE.Mesh(new STLLoader(manager).parse(buffer)); }
  else if (tool.source === 'obj') { const { OBJLoader } = await import('three/examples/jsm/loaders/OBJLoader.js'); source = new OBJLoader(manager).parse(new TextDecoder().decode(buffer)); }
  else if (tool.source === 'fbx') { const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js'); source = new FBXLoader(manager).parse(buffer, ''); }
  else if (tool.source === '3ds') { const { TDSLoader } = await import('three/examples/jsm/loaders/TDSLoader.js'); source = new TDSLoader(manager).parse(buffer, ''); }
  else { const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'); const gltf = await new GLTFLoader(manager).parseAsync(tool.source === 'gltf' ? new TextDecoder().decode(buffer) : buffer, ''); source = gltf.scene; }
  source.updateMatrixWorld(true); const group = new THREE.Group(); let vertices = 0;
  source.traverse(node => { if (!node.isMesh || !node.geometry?.attributes.position) return; vertices += node.geometry.attributes.position.count; if (vertices > 3000000) throw fail('Model melebihi batas aman 3 juta vertex.'); const geometry = node.geometry.clone(); geometry.applyMatrix4(node.matrixWorld); ['skinIndex', 'skinWeight'].forEach(key => geometry.deleteAttribute(key)); geometry.morphAttributes = {}; geometry.computeVertexNormals(); group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial())); });
  if (!group.children.length) throw fail('Tidak ada geometri mesh yang dapat dikonversi.'); ctx.progress(0.6);
  try {
    let content, mime = 'application/octet-stream';
    if (tool.target === 'stl') { const { STLExporter } = await import('three/examples/jsm/exporters/STLExporter.js'); content = new STLExporter().parse(group, { binary: true }); }
    else if (tool.target === 'obj') { const { OBJExporter } = await import('three/examples/jsm/exporters/OBJExporter.js'); content = new OBJExporter().parse(group); mime = 'text/plain'; }
    else { const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js'); const value = await new GLTFExporter().parseAsync(group, { binary: tool.target === 'glb', onlyVisible: false }); content = tool.target === 'glb' ? value : JSON.stringify(value); mime = tool.target === 'glb' ? 'model/gltf-binary' : 'model/gltf+json'; }
    ctx.progress(1); return result(file, content, tool.target, mime, `${group.children.length} mesh diekspor. Hanya geometri statis; material sumber, tekstur, rig, dan animasi tidak disalin.`);
  } finally { group.traverse(node => { node.geometry?.dispose(); node.material?.dispose(); }); source.traverse(node => { node.geometry?.dispose(); }); }
}