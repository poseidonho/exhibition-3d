/* eslint-disable no-restricted-globals */
// Classic Web Worker for client-side STEP / IGES / BREP tessellation via occt-import-js (WASM)

let occtPromise = null;

function ensureOcct() {
  if (!occtPromise) {
    self.postMessage({ type: 'progress', label: 'Loading OpenCascade WASM kernel…', progress: 15 });
    importScripts('./wasm/occt-import-js.js');
    occtPromise = self.occtimportjs({
      locateFile: function (path) {
        return './wasm/' + path;
      },
    });
  }
  return occtPromise;
}

self.onmessage = async function (event) {
  const { id, format, buffer } = event.data || {};
  try {
    const occt = await ensureOcct();
    self.postMessage({ type: 'progress', label: 'Tessellating CAD geometry…', progress: 50 });

    const uint8 = new Uint8Array(buffer);
    const params = {
      linearUnit: 'meter',
      linearDeflectionType: 'bounding_box_ratio',
      linearDeflection: 0.004,
      angularDeflection: 0.35,
    };

    let result;
    if (format === 'iges') {
      result = occt.ReadIgesFile(uint8, params);
    } else if (format === 'brep') {
      result = occt.ReadBrepFile(uint8, params);
    } else {
      result = occt.ReadStepFile(uint8, params);
    }

    if (!result || !result.success || !Array.isArray(result.meshes)) {
      self.postMessage({
        type: 'error',
        id,
        message: 'Could not parse CAD file. Ensure it is a valid STEP/STP/IGES/BREP assembly.',
      });
      return;
    }

    let totalTriangles = 0;
    const transferables = [];
    const meshes = [];

    for (let i = 0; i < result.meshes.length; i++) {
      const m = result.meshes[i];
      if (!m || !m.attributes || !m.attributes.position || !m.attributes.position.array) continue;
      const posArr = m.attributes.position.array;
      if (posArr.length === 0) continue;

      const positions = new Float32Array(posArr);
      transferables.push(positions.buffer);

      let normals = null;
      if (m.attributes.normal && m.attributes.normal.array && m.attributes.normal.array.length > 0) {
        normals = new Float32Array(m.attributes.normal.array);
        transferables.push(normals.buffer);
      }

      let indices = null;
      if (m.index && m.index.array && m.index.array.length > 0) {
        indices = new Uint32Array(m.index.array);
        transferables.push(indices.buffer);
        totalTriangles += Math.floor(indices.length / 3);
      } else {
        totalTriangles += Math.floor(positions.length / 9);
      }

      meshes.push({
        name: m.name || 'Part ' + (i + 1),
        color: Array.isArray(m.color) ? m.color : null,
        positions,
        normals,
        indices,
      });
    }

    if (meshes.length === 0 || totalTriangles === 0) {
      self.postMessage({
        type: 'error',
        id,
        message:
          'CAD file parsed with 0 visible triangles (this can happen on very large assemblies in browser WASM). Try exporting it as STL or GLB from your CAD tool.',
      });
      return;
    }

    self.postMessage(
      {
        type: 'done',
        id,
        meshes,
        triangleCount: totalTriangles,
      },
      transferables
    );
  } catch (err) {
    self.postMessage({
      type: 'error',
      id,
      message: err && err.message ? String(err.message) : 'Unexpected error parsing CAD file.',
    });
  }
};
