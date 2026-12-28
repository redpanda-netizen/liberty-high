// The original look: flat-shaded boxes drawn at 270 lines, with corners that snap to a coarse grid. One merged mesh per texture.
import * as THREE from 'three';
import { makeTextures, signTexture, SIZE } from './textures.js';
import { DOOR_H, OUTSIDE } from '../layout.js';

// PS1 look: snap vertices to a coarse screen grid so geometry jitters slightly.
const snap = { value: new THREE.Vector2(240, 135) };
export const ps1 = opts => {
  const m = new THREE.MeshBasicMaterial(opts);
  m.onBeforeCompile = s => {
    s.uniforms.uSnap = snap;
    s.vertexShader = 'uniform vec2 uSnap;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      if (gl_Position.w > 0.0) gl_Position.xy = floor(gl_Position.xy / gl_Position.w * uSnap + 0.5) / uSnap * gl_Position.w;`);
  };
  return m;
};

// face: [name, shade, corners as [x,y,z] picks (0 = min, 1 = max)], counter-clockwise from outside
const FACES = [
  ['px', 0.86, [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
  ['nx', 0.86, [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  ['py', 1, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  ['ny', 0.8, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  ['pz', 0.96, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
  ['nz', 0.74, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];

export function meshBoxes(boxes) {
  const bins = {}, col = new THREE.Color();
  for (const b of boxes) {
    const X = [b.x0, b.x1], Y = [b.y0, b.y1], Z = [b.z0, b.z1];
    for (const [name, shade, corners] of FACES) {
      if (name === 'ny' && b.y0 % 4 === 0) continue; // sits on a floor, never seen
      const [tex, tint] = b.faces?.[name] || [b.tex, b.tint];
      const o = bins[tex] ||= { p: [], u: [], c: [], i: [] }, base = o.p.length / 3, size = SIZE[tex];
      col.set(tint).multiplyScalar(shade);
      corners.forEach(([i, j, k], q) => {
        const x = X[i], y = Y[j], z = Z[k];
        o.p.push(x, y, z); o.c.push(col.r, col.g, col.b);
        if (size === 'fit') o.u.push(...UV[q]);
        else {
          const [a, v] = name[1] === 'y' ? [x, -z] : name[1] === 'x' ? [z, y] : [x, y];
          if (size === 'fitV') o.u.push(a, UV[q][1]); else o.u.push(a / size[0], v / size[1]);
        }
      });
      o.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return bins;
}
export function geometry(o) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
  g.setIndex(o.i);
  return g;
}

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  const camera = new THREE.PerspectiveCamera(74, 1, 0.05, 160);
  camera.rotation.order = 'YXZ'; canvas.classList.add('retro');
  const mats = Object.fromEntries(Object.entries(makeTextures()).map(([k, map]) => [k, ps1({ map, vertexColors: true })]));
  mats.glow = mats.people = mats.plain;
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.22, depthWrite: false });

  const resize = () => {
    const h = 270, w = Math.round(h * innerWidth / innerHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    snap.value.set(w / 2, h / 2);
  };
  addEventListener('resize', resize); resize();

  function load(world) {
    const scene = new THREE.Scene(), [lx0, lz0, lx1, lz1] = OUTSIDE.lawn, [px0, pz0, px1, pz1] = OUTSIDE.path;
    scene.background = new THREE.Color(0x7fd4ff);
    scene.fog = new THREE.Fog(0xa8e0ff, 40, 130);
    for (const [name, o] of Object.entries(meshBoxes([
      ...world.boxes,
      { x0: lx0, y0: -0.6, z0: lz0, x1: lx1, y1: -0.25, z1: lz1, tex: 'grass', tint: 0xffffff },
      { x0: px0, y0: -0.25, z0: pz0, x1: px1, y1: -0.02, z1: pz1, tex: 'concrete', tint: 0xffffff },
    ]))) scene.add(new THREE.Mesh(geometry(o), mats[name]));

    const glass = new THREE.InstancedMesh(new THREE.BoxGeometry(), glassMat, world.glass.length), m = new THREE.Matrix4();
    world.glass.forEach((g, i) => glass.setMatrixAt(i, m.makeScale(g.x1 - g.x0, g.y1 - g.y0, g.z1 - g.z0).setPosition((g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2)));
    glass.frustumCulled = false; scene.add(glass);

    for (const s of world.signs) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.36), ps1({ map: signTexture(s.text, s.staff) }));
      if (s.line === 'x') { mesh.position.set(s.at, s.y, s.pos); mesh.rotation.y = s.dir * Math.PI / 2; }
      else { mesh.position.set(s.pos, s.y, s.at); mesh.rotation.y = s.dir > 0 ? 0 : Math.PI; }
      scene.add(mesh);
    }

    // Doors: one or two hinged leaves each
    for (const d of world.doors) {
      const leaves = d.w > 2 ? 2 : 1, lw = d.w / leaves, tint = d.locked ? 0x9098a8 : d.room === 'court' ? 0x6fd08a : 0xf0a050;
      d.leaves = [];
      for (let i = 0; i < leaves; i++) {
        const dir = i ? -1 : 1, x0 = i ? -lw : 0;
        const o = meshBoxes([{ x0, y0: 0.01, z0: -0.04, x1: x0 + lw, y1: DOOR_H, z1: 0.04, tex: 'door', tint }]).door;
        const g = new THREE.Group(), base = d.line === 'x' ? -Math.PI / 2 : 0;
        g.add(new THREE.Mesh(geometry(o), mats.door));
        const off = i ? d.w / 2 : -d.w / 2;
        if (d.line === 'x') g.position.set(d.at, d.y, d.pos + off); else g.position.set(d.pos + off, d.y, d.at);
        g.rotation.y = base; scene.add(g);
        // Swing into the room, away from the hall
        const into = d.into || 1, swing = -dir * into * (d.line === 'x' ? -1 : 1) * 1.5;
        d.leaves.push({ g, base, swing });
      }
      d.t = 0;
    }
    return scene;
  }
  const animateDoors = (world, dt) => {
    for (const d of world.doors) {
      const goal = d.open ? 1 : 0;
      if (d.t === goal) continue;
      d.t = goal > d.t ? Math.min(1, d.t + dt * 5) : Math.max(0, d.t - dt * 5);
      for (const l of d.leaves) l.g.rotation.y = l.base + l.swing * d.t;
    }
  };
  const keep = new Set([...Object.values(mats), glassMat]);
  const unload = scene => scene?.traverse(o => {
    o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose();
    if (o.material && !keep.has(o.material)) { o.material.map?.dispose(); o.material.dispose(); }
  });
  return { renderer, camera, load, unload, animateDoors, draw: scene => renderer.render(scene, camera), mats, setQuality() {}, quality: 'Original' };
}
