import * as THREE from 'three';
import type { HeroPieceRole, KingColorTheme } from '../data/storyCampaign';

export const SQUARE_SIZE = 1.05;
export const BOARD_EXTENT = SQUARE_SIZE * 8;
export const BOARD_TOP_Y = 0.28;

export function squareToWorld(sq: string, out = new THREE.Vector3()): THREE.Vector3 {
  const file = sq.charCodeAt(0) - 97; // a=0..h=7
  const rank = parseInt(sq[1], 10) - 1; // 1=0..8=7
  const x = (file - 3.5) * SQUARE_SIZE;
  const z = (3.5 - rank) * SQUARE_SIZE;
  return out.set(x, BOARD_TOP_Y, z);
}

export function createMarbleTexture(isLight: boolean, maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (isLight) {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#efe7d2');
    grad.addColorStop(0.55, '#dfd4b8');
    grad.addColorStop(1, '#cfc29f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(130, 108, 72, 0.14)';
  } else {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#1f4435');
    grad.addColorStop(0.55, '#173428');
    grad.addColorStop(1, '#10241c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(220, 200, 145, 0.11)';
  }

  // Subtle organic stone veining
  for (let v = 0; v < 9; v++) {
    ctx.beginPath();
    ctx.lineWidth = 0.8 + Math.random() * 1.6;
    let px = Math.random() * size;
    let py = 0;
    ctx.moveTo(px, py);
    for (let s = 1; s <= 6; s++) {
      px += (Math.random() - 0.5) * 42;
      py = (s / 6) * size;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function createStoneFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#131920';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(201, 164, 92, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, size - 8, size - 8);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // subtle grain
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.26)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface PieceMaterials {
  body: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshStandardMaterial;
  felt: THREE.MeshStandardMaterial;
}

export function createPieceMaterialSet(theme: KingColorTheme, isPlayer: boolean): PieceMaterials {
  const body = new THREE.MeshPhysicalMaterial({
    color: isPlayer ? theme.bodyHex : theme.enemyBodyHex,
    roughness: isPlayer ? theme.roughness : theme.enemyRoughness,
    metalness: isPlayer ? theme.metalness : theme.enemyMetalness,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: isPlayer ? theme.accentNum : theme.enemyAccentNum,
    roughness: 0.18,
    metalness: 0.9,
  });
  const felt = new THREE.MeshStandardMaterial({
    color: isPlayer ? 0x163829 : 0x261d1c,
    roughness: 0.95,
    metalness: 0.0,
  });
  return { body, accent, felt };
}

function makeLathe(pts: [number, number][], segs = 28): THREE.LatheGeometry {
  return new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    segs,
  );
}

function buildHorseProfile(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.16, 0.0);
  shape.lineTo(0.18, 0.0);
  shape.quadraticCurveTo(0.16, 0.18, 0.12, 0.34);
  shape.quadraticCurveTo(0.24, 0.42, 0.25, 0.56);
  // Muzzle
  shape.quadraticCurveTo(0.23, 0.65, 0.11, 0.66);
  // Forehead + Ear
  shape.lineTo(0.03, 0.72);
  shape.lineTo(-0.02, 0.85);
  shape.lineTo(-0.08, 0.74);
  // Arched mane down the back
  shape.quadraticCurveTo(-0.24, 0.62, -0.25, 0.38);
  shape.quadraticCurveTo(-0.22, 0.18, -0.16, 0.0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.038,
    bevelSegments: 3,
    curveSegments: 14,
  });
  geo.translate(0, 0, -0.08);
  return geo;
}

/**
 * Builds a sculptural multi-part Staunton 3D chess piece grounded at y = 0.
 * Every piece combines 4–12 distinct beveled/lathed components with varied roughness/metalness.
 */
export function buildChessPiece3D(
  role: HeroPieceRole,
  color: 'w' | 'b',
  mats: PieceMaterials,
  shadowTex: THREE.CanvasTexture,
): THREE.Group {
  const group = new THREE.Group();
  const isPlayer = color === 'w';

  // Ground contact shadow plane
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.92),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  group.add(shadow);

  // Felt base pad (bottom-center flush at y = 0)
  const feltDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.36, 0.03, 24), mats.felt);
  feltDisc.position.y = 0.015;
  group.add(feltDisc);

  // Metallic accent trim ring
  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 10, 28), mats.accent);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.055;
  group.add(trimRing);

  const addShadows = (obj: THREE.Mesh) => {
    obj.castShadow = true;
    obj.receiveShadow = true;
    return obj;
  };

  if (role === 'p') {
    const body = addShadows(
      new THREE.Mesh(
        makeLathe([
          [0, 0.03], [0.32, 0.03], [0.31, 0.11], [0.25, 0.18],
          [0.2, 0.25], [0.13, 0.56], [0.19, 0.6], [0.11, 0.64], [0, 0.64],
        ]),
        mats.body,
      ),
    );
    group.add(body);

    const collar = addShadows(new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.026, 10, 24), mats.accent));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.59;
    group.add(collar);

    const head = addShadows(new THREE.Mesh(new THREE.SphereGeometry(0.18, 22, 18), mats.body));
    head.position.y = 0.78;
    group.add(head);
  } else if (role === 'r') {
    const base = addShadows(
      new THREE.Mesh(
        makeLathe([
          [0, 0.03], [0.36, 0.03], [0.35, 0.12], [0.27, 0.2],
          [0.23, 0.28], [0.2, 0.78], [0.27, 0.85], [0.27, 0.96], [0, 0.96],
        ]),
        mats.body,
      ),
    );
    group.add(base);

    const turretRing = addShadows(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 10, 26), mats.accent));
    turretRing.rotation.x = Math.PI / 2;
    turretRing.position.y = 0.84;
    group.add(turretRing);

    const merlonGeo = new THREE.BoxGeometry(0.15, 0.18, 0.12);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const m = addShadows(new THREE.Mesh(merlonGeo, i % 2 === 0 ? mats.body : mats.accent));
      m.position.set(Math.cos(a) * 0.21, 1.04, Math.sin(a) * 0.21);
      m.rotation.y = -a + Math.PI / 2;
      group.add(m);
    }
  } else if (role === 'n') {
    const pedestal = addShadows(
      new THREE.Mesh(
        makeLathe([
          [0, 0.03], [0.36, 0.03], [0.35, 0.13], [0.28, 0.22],
          [0.26, 0.34], [0, 0.34],
        ]),
        mats.body,
      ),
    );
    group.add(pedestal);

    const bridle = addShadows(new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 10, 24), mats.accent));
    bridle.rotation.x = Math.PI / 2;
    bridle.position.y = 0.34;
    group.add(bridle);

    const head = addShadows(new THREE.Mesh(buildHorseProfile(), mats.body));
    head.position.y = 0.32;
    // Face player pieces toward -Z (enemy), enemy pieces toward +Z (player)
    head.rotation.y = isPlayer ? Math.PI / 2 : -Math.PI / 2;
    group.add(head);

    const crest = addShadows(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), mats.accent));
    crest.position.set(0, 0.72, isPlayer ? 0.18 : -0.18);
    crest.rotation.x = isPlayer ? -0.35 : 0.35;
    group.add(crest);
  } else if (role === 'b') {
    const body = addShadows(
      new THREE.Mesh(
        makeLathe([
          [0, 0.03], [0.35, 0.03], [0.34, 0.12], [0.26, 0.22],
          [0.19, 0.3], [0.14, 0.74], [0.23, 0.8], [0.13, 0.84], [0, 0.84],
        ]),
        mats.body,
      ),
    );
    group.add(body);

    const collar = addShadows(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.026, 10, 24), mats.accent));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.79;
    group.add(collar);

    const miter = addShadows(
      new THREE.Mesh(
        makeLathe([
          [0, 0.84], [0.14, 0.84], [0.2, 0.99], [0.16, 1.14], [0.06, 1.27], [0, 1.3],
        ]),
        mats.body,
      ),
    );
    group.add(miter);

    const sash = addShadows(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.26, 0.26), mats.accent));
    sash.position.set(0, 1.07, 0);
    sash.rotation.x = 0.55;
    group.add(sash);

    const finial = addShadows(new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), mats.accent));
    finial.position.y = 1.34;
    group.add(finial);
  } else if (role === 'q') {
    const body = addShadows(
      new THREE.Mesh(
        makeLathe([
          [0, 0.03], [0.37, 0.03], [0.36, 0.14], [0.28, 0.24],
          [0.2, 0.36], [0.15, 0.9], [0.25, 0.97], [0.14, 1.03],
          [0.25, 1.24], [0.18, 1.28], [0, 1.28],
        ]),
        mats.body,
      ),
    );
    group.add(body);

    const collar = addShadows(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 28), mats.accent));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.96;
    group.add(collar);

    const coronet = addShadows(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.025, 10, 28), mats.accent));
    coronet.rotation.x = Math.PI / 2;
    coronet.position.y = 1.24;
    group.add(coronet);

    const pearlGeo = new THREE.SphereGeometry(0.042, 10, 10);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = addShadows(new THREE.Mesh(pearlGeo, mats.accent));
      p.position.set(Math.cos(a) * 0.21, 1.33, Math.sin(a) * 0.21);
      group.add(p);
    }

    const dome = addShadows(new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), mats.body));
    dome.position.y = 1.32;
    group.add(dome);

    const orb = addShadows(new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), mats.accent));
    orb.position.y = 1.49;
    group.add(orb);
  } else {
    // King (Boss) — tallest, regal double-collared silhouette with 3D cross finial
    const body = addShadows(
      new THREE.Mesh(
        makeLathe([
          [0, 0.03], [0.39, 0.03], [0.38, 0.15], [0.3, 0.25],
          [0.21, 0.38], [0.16, 0.98], [0.28, 1.06], [0.15, 1.12],
          [0.26, 1.38], [0.18, 1.44], [0, 1.44],
        ]),
        mats.body,
      ),
    );
    group.add(body);

    const lowerRing = addShadows(new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.032, 10, 28), mats.accent));
    lowerRing.rotation.x = Math.PI / 2;
    lowerRing.position.y = 1.05;
    group.add(lowerRing);

    const crownRing = addShadows(new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.03, 10, 28), mats.accent));
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 1.39;
    group.add(crownRing);

    const crossVert = addShadows(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.29, 0.075), mats.accent));
    crossVert.position.y = 1.59;
    group.add(crossVert);

    const crossHoriz = addShadows(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.075), mats.accent));
    crossHoriz.position.y = 1.63;
    group.add(crossHoriz);
  }

  return group;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      list.forEach((m) => {
        if (m) m.dispose();
      });
    }
  });
}
