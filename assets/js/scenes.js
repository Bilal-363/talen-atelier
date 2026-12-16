/* TALEN ATELIER — 3D Procedural Scene: FlowRibbons (5 silk/wool ribbons, zero bloom). */

import * as THREE from 'three';
import { state } from './engine.js';

export function FlowRibbons(stage, { count = 5, tubularSegs = 64, radialSegs = 6 } = {}) {
  const object = new THREE.Group();
  const ribbons = [];

  const configs = [
    { yOff: -1.18, zOff: -0.9, amp: 0.36, freq: 0.40, speed: 0.42, r: 0.032, color: 0xc85228, op: 0.40 },
    { yOff: -0.58, zOff: -1.5, amp: 0.48, freq: 0.32, speed: 0.34, r: 0.026, color: 0x262320, op: 0.18 },
    { yOff:  0.10, zOff: -0.7, amp: 0.44, freq: 0.46, speed: 0.48, r: 0.036, color: 0xc85228, op: 0.32 },
    { yOff:  0.88, zOff: -2.2, amp: 0.54, freq: 0.28, speed: 0.28, r: 0.024, color: 0x3a3530, op: 0.14 },
    { yOff: -1.42, zOff: -1.8, amp: 0.38, freq: 0.36, speed: 0.38, r: 0.030, color: 0x9e3c19, op: 0.24 },
  ];

  const ctrlCount = 9;
  for (let i = 0; i < count; i++) {
    const c = configs[i];
    const pts = Array.from({ length: ctrlCount }, (_, j) => {
      const t = j / (ctrlCount - 1);
      return new THREE.Vector3((t - 0.5) * 16.0, c.yOff, c.zOff);
    });
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, tubularSegs, c.r, radialSegs, false);
    const mat = new THREE.MeshStandardMaterial({
      color: c.color,
      roughness: 0.44,
      metalness: 0.08,
      transparent: true,
      opacity: c.op,
    });
    const mesh = new THREE.Mesh(geo, mat);
    ribbons.push({ mesh, curve, pts, c, segs: tubularSegs, rad: radialSegs, radius: c.r });
    object.add(mesh);
  }

  let activeCount = count;
  let frameStride = 1;
  let frameTick = 0;
  const frameVec = new THREE.Vector3();
  const normVec = new THREE.Vector3();
  const binormVec = new THREE.Vector3();
  const tanVec = new THREE.Vector3();

  function updateTubeVertices(rObj) {
    const frames = rObj.curve.computeFrenetFrames(rObj.segs, false);
    const pos = rObj.mesh.geometry.attributes.position;
    const nrm = rObj.mesh.geometry.attributes.normal;
    let idx = 0;
    for (let i = 0; i <= rObj.segs; i++) {
      rObj.curve.getPointAt(i / rObj.segs, frameVec);
      normVec.copy(frames.normals[i]);
      binormVec.copy(frames.binormals[i]);
      for (let j = 0; j <= rObj.rad; j++) {
        const v = (j / rObj.rad) * Math.PI * 2;
        const sin = Math.sin(v);
        const cos = -Math.cos(v);
        tanVec.x = cos * normVec.x + sin * binormVec.x;
        tanVec.y = cos * normVec.y + sin * binormVec.y;
        tanVec.z = cos * normVec.z + sin * binormVec.z;
        nrm.setXYZ(idx, tanVec.x, tanVec.y, tanVec.z);
        pos.setXYZ(
          idx,
          frameVec.x + rObj.radius * tanVec.x,
          frameVec.y + rObj.radius * tanVec.y,
          frameVec.z + rObj.radius * tanVec.z
        );
        idx++;
      }
    }
    pos.needsUpdate = true;
    nrm.needsUpdate = true;
  }

  function poseAt(t, my) {
    for (let i = 0; i < activeCount; i++) {
      const rObj = ribbons[i];
      const { c, pts } = rObj;
      for (let j = 0; j < pts.length; j++) {
        const x = (j / (pts.length - 1) - 0.5) * 16.0;
        pts[j].y = c.yOff + Math.sin(x * c.freq + t * c.speed + i * 1.1) * c.amp + my * 0.22;
        pts[j].z = c.zOff + Math.cos(x * 0.32 - t * c.speed * 0.8 + i) * 0.42;
      }
      updateTubeVertices(rObj);
    }
  }

  // Deterministic initial drape so frame 0 reads sculptural immediately
  poseAt(0.4, 0);

  const tick = (st) => {
    if (state.reduced) return;
    frameTick++;
    if (frameTick % frameStride !== 0) return;
    poseAt(st.time + 0.4, state.my);
  };

  return {
    object,
    tick,
    thin() {
      activeCount = 3;
      frameStride = 2;
      for (let i = 3; i < ribbons.length; i++) ribbons[i].mesh.visible = false;
    },
  };
}
