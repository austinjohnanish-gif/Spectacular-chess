import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CAVES_DATA,
  REALM_TOWNS_12,
  RIVAL_KINGDOMS,
  getRealmDef,
  type CaveDef,
  type RealmTownDef,
  type RivalKingdomDef,
} from '../data/kingdomWorld';
import type { KingColorTheme } from '../data/storyCampaign';
import { disposeObject3D } from '../three/chessPieces3D';

export interface DragonWorld3DProps {
  colorTheme: KingColorTheme;
  realmLevel: number;
  conqueredCount: number;
  exploredCaves: string[];
  isAdmin: boolean;
  onSelectTown: (town: RealmTownDef) => void;
  onSelectRival: (rival: RivalKingdomDef) => void;
  onSelectCave: (cave: CaveDef) => void;
  onEnterTown: (townId: number) => void;
  onNearbyLabel?: (label: string) => void;
}

function createContinentTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2d4b31';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 4 + Math.random() * 14;
    ctx.fillStyle =
      Math.random() > 0.55
        ? 'rgba(72, 114, 62, 0.35)'
        : Math.random() > 0.3
        ? 'rgba(40, 68, 42, 0.35)'
        : 'rgba(120, 102, 68, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function buildRoyalDragon(theme: KingColorTheme): {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  tail: THREE.Mesh;
} {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: theme.id === 'obsidian' ? 0x1f2937 : theme.id === 'sapphire' ? 0x1e40af : 0x166534,
    roughness: 0.34,
    metalness: 0.35,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xe6cd8d,
    roughness: 0.32,
    metalness: 0.65,
  });
  const wingMemMat = new THREE.MeshStandardMaterial({
    color: 0x0f2e24,
    emissive: 0x064e3b,
    emissiveIntensity: 0.25,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.68, 2.2, 8, 12), bodyMat);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = true;
  root.add(torso);

  // Chest gold armor
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 1.8), bellyMat);
  chest.position.set(0, -0.35, 0.25);
  root.add(chest);

  // Neck + Head + Horns + Glowing Eyes
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 1.5, 8), bodyMat);
  neck.rotation.x = Math.PI / 3;
  neck.position.set(0, 0.65, 1.5);
  root.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 1.25), bodyMat);
  head.position.set(0, 1.15, 2.25);
  root.add(head);

  for (const sx of [-0.28, 0.28]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.85, 6), bellyMat);
    horn.rotation.x = -Math.PI / 2.6;
    horn.position.set(sx, 1.52, 1.8);
    root.add(horn);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    );
    eye.position.set(sx * 1.1, 1.22, 2.75);
    root.add(eye);
  }

  // Sweeping articulated wings!
  const leftWing = new THREE.Group();
  leftWing.position.set(-0.55, 0.45, 0.35);
  const wingGeo = new THREE.BufferGeometry();
  const verts = new Float32Array([
    0, 0, 0.8,
    -4.8, 0.4, -0.6,
    -2.2, 0.1, -1.6,
    0, 0, 0.8,
    -2.2, 0.1, -1.6,
    0, 0, -1.2,
  ]);
  wingGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  wingGeo.computeVertexNormals();
  const lMem = new THREE.Mesh(wingGeo, wingMemMat);
  lMem.castShadow = true;
  leftWing.add(lMem);
  const lBone = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 4.9, 6), bellyMat);
  lBone.rotation.z = Math.PI / 2;
  lBone.position.set(-2.35, 0.2, 0.12);
  lBone.rotation.y = -0.25;
  leftWing.add(lBone);
  root.add(leftWing);

  const rightWing = leftWing.clone(true);
  rightWing.position.x = 0.55;
  rightWing.scale.x = -1;
  root.add(rightWing);

  // Tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.2, 7), bodyMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0.08, -2.85);
  root.add(tail);

  return { root, leftWing, rightWing, tail };
}

export function DragonWorld3D({
  colorTheme,
  realmLevel,
  conqueredCount,
  exploredCaves,
  isAdmin,
  onSelectTown,
  onSelectRival,
  onSelectCave,
  onNearbyLabel,
}: DragonWorld3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cbRef = useRef({ onSelectTown, onSelectRival, onSelectCave, onNearbyLabel });
  cbRef.current = { onSelectTown, onSelectRival, onSelectCave, onNearbyLabel };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(360, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const dbgExt = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuStr = dbgExt ? String(gl.getParameter(dbgExt.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(gpuStr);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const realmDef = getRealmDef(realmLevel);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(realmDef.skyHex);
    scene.fog = new THREE.FogExp2(realmDef.fogHex, 0.0046);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.5, 420);
    camera.position.set(-10, 26, 56);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 10;
    controls.maxDistance = 130;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 12, 0);
    controls.update();

    scene.add(new THREE.HemisphereLight(0xd9eeff, 0x2f432f, 1.05));
    const sun = new THREE.DirectionalLight(0xfff0c8, 1.75);
    sun.position.set(60, 88, 52);
    sun.castShadow = true;
    sun.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sun.shadow.camera.left = -95;
    sun.shadow.camera.right = 95;
    sun.shadow.camera.top = 95;
    sun.shadow.camera.bottom = -95;
    scene.add(sun);

    // Continent ocean + lush terrain island tinted per Realm!
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 520),
      new THREE.MeshStandardMaterial({ color: realmDef.oceanHex, roughness: 0.2, metalness: 0.35 }),
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.5;
    scene.add(ocean);

    const landTex = createContinentTexture(maxAniso);
    const continent = new THREE.Mesh(
      new THREE.CylinderGeometry(92, 98, 1.4, 48),
      new THREE.MeshStandardMaterial({ map: landTex, color: realmDef.groundHex, roughness: 0.94 }),
    );
    continent.position.y = -0.2;
    continent.receiveShadow = true;
    continent.layers.enable(1);
    continent.userData = { flyGround: true };
    scene.add(continent);

    // Two Crystal Ponds / Lakes with stone edging framing the valleys!
    const riverMat = new THREE.MeshStandardMaterial({ color: 0x228be6, roughness: 0.12, metalness: 0.34 });
    const stoneRimMat = new THREE.MeshStandardMaterial({ color: 0x76808c, roughness: 0.85 });
    [
      { x: -24, z: 16, r: 10.5 },
      { x: 26, z: 18, r: 7.5 },
    ].forEach((pd) => {
      const lake = new THREE.Mesh(new THREE.CircleGeometry(pd.r, 28), riverMat);
      lake.rotation.x = -Math.PI / 2;
      lake.position.set(pd.x, 0.54, pd.z);
      scene.add(lake);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(pd.r, 0.55, 8, 28), stoneRimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(pd.x, 0.56, pd.z);
      scene.add(rim);
    });

    // Cobblestone road network connecting Oakhaven -> Dragon Cave -> ponds
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x8f8577, roughness: 0.9 });
    [
      [-6, 4, 28, 3.4],
      [-6, 11, 3.4, 18],
    ].forEach(([rx, rz, rw, rd]) => {
      const rdMesh = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.12, rd), roadMat);
      rdMesh.position.set(rx, 0.54, rz);
      scene.add(rdMesh);
    });

    // Snow-Capped Mountain Peaks framing the Valleys!
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x565e68, roughness: 0.9 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xedf2f7, roughness: 0.72 });
    const peaks: [number, number, number, number][] = [
      [0, -56, 15, 26], [16, -54, 13, 22], [-18, -52, 12, 20],
      [-68, -6, 14, 24], [72, 16, 13, 21], [28, -28, 11, 18],
      [-4, 52, 13, 19], [46, 54, 15, 24], [-42, 48, 12, 17],
      [6, 18, 9, 13], [22, 6, 8, 11],
    ];
    peaks.forEach(([px, pz, rad, h]) => {
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), rockMat);
      mtn.position.set(px, h / 2, pz);
      mtn.castShadow = true;
      scene.add(mtn);
      if (h >= 17) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.42, h * 0.38, 7), snowMat);
        cap.position.set(px, h * 0.82, pz);
        scene.add(cap);
      }
    });

    // Dense Instanced Pine Forests covering the entire continent!
    const treeCount = 260;
    const tTrunk = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.28, 0.4, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.95 }),
      treeCount,
    );
    const tLeaf = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.9, 5.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x245936, roughness: 0.88 }),
      treeCount,
    );
    const dm = new THREE.Object3D();
    const col = new THREE.Color();
    let placed = 0;
    for (let i = 0; i < treeCount * 3 && placed < treeCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 14 + Math.random() * 68;
      const tx = Math.cos(a) * d;
      const tz = Math.sin(a) * d;
      if (Math.hypot(tx + 24, tz - 16) < 12.5) continue;
      if (Math.hypot(tx - 26, tz - 18) < 9.5) continue;
      if (Math.hypot(tx + 6, tz - 2) < 13.5) continue; // Keep Oakhaven clear
      if (Math.hypot(tx - 10, tz - 2) < 8.5) continue; // Keep Dragon Cave clear
      const sc = 0.78 + Math.random() * 0.72;
      dm.position.set(tx, 1.1 * sc, tz);
      dm.scale.setScalar(sc);
      dm.updateMatrix();
      tTrunk.setMatrixAt(placed, dm.matrix);
      dm.position.set(tx, 4.1 * sc, tz);
      dm.updateMatrix();
      tLeaf.setMatrixAt(placed, dm.matrix);
      col.setHSL(0.33 + (Math.random() - 0.5) * 0.06, 0.42, 0.24 + (Math.random() - 0.5) * 0.08);
      tLeaf.setColorAt(placed, col);
      placed++;
    }
    tTrunk.count = placed;
    tLeaf.count = placed;
    tTrunk.instanceMatrix.needsUpdate = true;
    tLeaf.instanceMatrix.needsUpdate = true;
    if (tLeaf.instanceColor) tLeaf.instanceColor.needsUpdate = true;
    scene.add(tTrunk, tLeaf);

    // ONE SINGLE GRAND DEVELOPING TOWN: OAKHAVEN (grows visually with Realm 1..5!)
    const oakhaven = REALM_TOWNS_12[0];
    const townGroup = new THREE.Group();
    townGroup.position.set(-6, 0.5, 2);

    const keepMat = new THREE.MeshStandardMaterial({ color: 0xded7c8, roughness: 0.76 });
    const castleRoofMat = new THREE.MeshStandardMaterial({
      color: realmLevel >= 5 ? 0xd4af5e : realmLevel >= 3 ? 0x1c6b4a : 0x25537c,
      roughness: 0.5,
    });
    const keep = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.2, 5.2), keepMat);
    keep.position.y = 2.6;
    keep.castShadow = true;
    keep.layers.enable(1);
    keep.userData = { townId: oakhaven.id };
    townGroup.add(keep);

    const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4.2, 4), castleRoofMat);
    keepRoof.position.y = 7.3;
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.layers.enable(1);
    keepRoof.userData = { townId: oakhaven.id };
    townGroup.add(keepRoof);

    // Growing village cottages & manor around the central castle (more appear each Realm!)
    const villageSpots: [number, number, number, number][] = [
      [-5.6, 2.2, 0x9b4232, 1],
      [5.4, 2.0, 0x25537c, 1],
      [-4.2, -4.6, 0x855834, 1],
      [4.4, -4.4, 0x334155, 2],
      [-7.2, -2.0, 0x1c6b4a, 3],
      [6.8, -1.6, 0xb45309, 4],
      [-2.2, 6.2, 0x7c2d12, 4],
      [2.6, 6.4, 0xd4af5e, 5],
    ];
    villageSpots.forEach(([cx, cz, rHex, minR]) => {
      if (realmLevel < minR && !isAdmin) return;
      const hBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.8, 1.9),
        new THREE.MeshStandardMaterial({ color: 0xeae0cc, roughness: 0.8 }),
      );
      hBody.position.set(cx, 0.9, cz);
      hBody.castShadow = true;
      hBody.layers.enable(1);
      hBody.userData = { townId: oakhaven.id };
      townGroup.add(hBody);
      const hRoof = new THREE.Mesh(
        new THREE.ConeGeometry(1.75, 1.5, 4),
        new THREE.MeshStandardMaterial({ color: rHex, roughness: 0.58 }),
      );
      hRoof.position.set(cx, 2.55, cz);
      hRoof.rotation.y = Math.PI / 4;
      hRoof.layers.enable(1);
      hRoof.userData = { townId: oakhaven.id };
      townGroup.add(hRoof);
    });

    // Tall Royal Flagpole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 10.6, 6), new THREE.MeshStandardMaterial({ color: 0xe6cd8d }));
    pole.position.set(0, 5.3, 0);
    townGroup.add(pole);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(3.1, 1.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(oakhaven.bannerHex), side: THREE.DoubleSide }),
    );
    flag.position.set(1.55, 9.8, 0);
    townGroup.add(flag);
    scene.add(townGroup);

    // THE ROYAL DRAGON'S OWN CLIFFSIDE CAVE (right beside Oakhaven!)
    const homeCave = new THREE.Group();
    homeCave.position.set(10, 0.5, 2);
    const hcRock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(4.6, 1),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.92 }),
    );
    hcRock.scale.set(1.2, 0.9, 1.0);
    hcRock.position.y = 2.0;
    hcRock.castShadow = true;
    homeCave.add(hcRock);
    const hcMouth = new THREE.Mesh(
      new THREE.CircleGeometry(1.9, 14),
      new THREE.MeshBasicMaterial({ color: 0x0b080a }),
    );
    hcMouth.position.set(0, 1.5, 4.0);
    homeCave.add(hcMouth);
    const hcGlow = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.16, 8, 20, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
    );
    hcGlow.position.set(0, 1.5, 4.05);
    homeCave.add(hcGlow);
    scene.add(homeCave);

    // 3 RIVAL KINGDOMS (Grand distant castles!)
    RIVAL_KINGDOMS.forEach((rk) => {
      const g = new THREE.Group();
      g.position.set(rk.x, 0.5, rk.z);
      const wMat = new THREE.MeshStandardMaterial({ color: rk.wallHex, roughness: 0.72 });
      const bMat = new THREE.MeshBasicMaterial({ color: rk.bannerHex, side: THREE.DoubleSide });
      const wall = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 8), wMat);
      wall.position.y = 2.5;
      wall.castShadow = true;
      wall.layers.enable(1);
      wall.userData = { rivalId: rk.id };
      g.add(wall);
      for (const [tx, tz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 9, 10), wMat);
        tw.position.set(tx, 4.5, tz);
        tw.layers.enable(1);
        tw.userData = { rivalId: rk.id };
        g.add(tw);
      }
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.0), bMat);
      banner.position.set(0, 8.8, 0);
      g.add(banner);
      scene.add(g);
    });

    // HIDDEN EXPLORABLE CAVES (Unlock progressively across Realms 2..5!)
    const visibleCaves = isAdmin ? CAVES_DATA : CAVES_DATA.slice(0, realmDef.maxCaves);
    visibleCaves.forEach((cave) => {
      const cleared = exploredCaves.includes(cave.id);
      const cg = new THREE.Group();
      cg.position.set(cave.x, 0.5, cave.z);
      const archRock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(3.8, 1),
        new THREE.MeshStandardMaterial({ color: cave.rockHex, roughness: 0.94 }),
      );
      archRock.scale.set(1.3, 0.95, 1.0);
      archRock.position.y = 1.6;
      archRock.castShadow = true;
      archRock.layers.enable(1);
      archRock.userData = { caveId: cave.id };
      cg.add(archRock);

      const doorway = new THREE.Mesh(
        new THREE.CircleGeometry(1.55, 12),
        new THREE.MeshBasicMaterial({ color: 0x0c0b10 }),
      );
      doorway.position.set(0, 1.3, 3.35);
      doorway.layers.enable(1);
      doorway.userData = { caveId: cave.id };
      cg.add(doorway);

      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 10, 10),
        new THREE.MeshBasicMaterial({ color: cleared ? 0x34d399 : cave.glowHex }),
      );
      lantern.position.set(0, 2.95, 3.55);
      lantern.layers.enable(1);
      lantern.userData = { caveId: cave.id };
      cg.add(lantern);
      scene.add(cg);
    });

    // Soft puffy drifting clouds above the valleys!
    const clouds: THREE.Mesh[] = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 1.0, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 16; i++) {
      const cl = new THREE.Mesh(new THREE.BoxGeometry(8 + Math.random() * 8, 2.2, 5 + Math.random() * 5), cloudMat);
      cl.position.set((Math.random() - 0.5) * 140, 29 + Math.random() * 10, (Math.random() - 0.5) * 130);
      scene.add(cl);
      clouds.push(cl);
    }

    // THE ROYAL 3D DRAGON!
    const dragon = buildRoyalDragon(colorTheme);
    const dragonPos = new THREE.Vector3(-6, 15, 2);
    let dragonYaw = 0;
    let flyTarget: THREE.Vector3 | null = null;
    dragon.root.position.copy(dragonPos);
    scene.add(dragon.root);

    // Controls: WASD/Arrows + click-to-fly / click town or rival!
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q', 'e'].includes(k)) {
        keys.add(k);
        flyTarget = null;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const ptr = new THREE.Vector2();
    let dx0 = 0;
    let dy0 = 0;
    const onPD = (e: PointerEvent) => {
      dx0 = e.clientX;
      dy0 = e.clientY;
    };
    const onPU = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - dx0, e.clientY - dy0) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const h of hits) {
        if (h.object.userData.townId) {
          const found = REALM_TOWNS_12.find((t) => t.id === h.object.userData.townId);
          if (found) {
            flyTarget = new THREE.Vector3(found.worldX, 14, found.worldZ);
            cbRef.current.onSelectTown(found);
          }
          return;
        }
        if (h.object.userData.rivalId) {
          const found = RIVAL_KINGDOMS.find((r) => r.id === h.object.userData.rivalId);
          if (found) {
            flyTarget = new THREE.Vector3(found.x, 16, found.z);
            cbRef.current.onSelectRival(found);
          }
          return;
        }
        if (h.object.userData.caveId) {
          const found = CAVES_DATA.find((cv) => cv.id === h.object.userData.caveId);
          if (found) {
            flyTarget = new THREE.Vector3(found.x, 14, found.z + 4);
            cbRef.current.onSelectCave(found);
          }
          return;
        }
        if (h.object.userData.flyGround) {
          flyTarget = new THREE.Vector3(h.point.x, 15, h.point.z);
          return;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPD);
    renderer.domElement.addEventListener('pointerup', onPU);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(360, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const _fwd = new THREE.Vector3();
    const _right = new THREE.Vector3();
    let rafId = 0;
    let disposed = false;
    let lastLabel = '';

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;

      // Wing flapping + tail sway
      const flap = Math.sin(t * 6.5) * 0.55;
      dragon.leftWing.rotation.z = flap;
      dragon.rightWing.rotation.z = -flap;
      dragon.tail.rotation.y = Math.sin(t * 4.2) * 0.2;

      clouds.forEach((cl, i) => {
        cl.position.x += dt * (0.8 + (i % 3) * 0.25);
        if (cl.position.x > 85) cl.position.x = -85;
      });

      let mx = 0;
      let mz = 0;
      if (keys.has('w') || keys.has('arrowup')) mz -= 1;
      if (keys.has('s') || keys.has('arrowdown')) mz += 1;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
      if (keys.has('d') || keys.has('arrowright')) mx += 1;
      if (keys.has('e')) dragonPos.y = Math.min(34, dragonPos.y + dt * 12);
      if (keys.has('q')) dragonPos.y = Math.max(8, dragonPos.y - dt * 12);

      if (mx !== 0 || mz !== 0) {
        camera.getWorldDirection(_fwd);
        _fwd.y = 0;
        if (_fwd.lengthSq() > 0.001) _fwd.normalize();
        _right.crossVectors(_fwd, THREE.Object3D.DEFAULT_UP).normalize();
        const speed = 28;
        const dx = (_fwd.x * -mz + _right.x * mx) * speed * dt;
        const dz = (_fwd.z * -mz + _right.z * mx) * speed * dt;
        dragonPos.x = Math.max(-78, Math.min(78, dragonPos.x + dx));
        dragonPos.z = Math.max(-72, Math.min(72, dragonPos.z + dz));
        dragonYaw = Math.atan2(dx, dz);
        controls.target.x += dx;
        controls.target.z += dz;
        camera.position.x += dx;
        camera.position.z += dz;
      } else if (flyTarget) {
        const dx = flyTarget.x - dragonPos.x;
        const dz = flyTarget.z - dragonPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.2) {
          flyTarget = null;
        } else {
          const step = Math.min(dist, 26 * dt);
          const sx = (dx / dist) * step;
          const sz = (dz / dist) * step;
          dragonPos.x += sx;
          dragonPos.z += sz;
          dragonYaw = Math.atan2(dx, dz);
          controls.target.x += sx;
          controls.target.z += sz;
          camera.position.x += sx;
          camera.position.z += sz;
        }
      }

      dragon.root.position.set(dragonPos.x, dragonPos.y + Math.sin(t * 2.5) * 0.45, dragonPos.z);
      dragon.root.rotation.y = dragonYaw;
      dragon.root.rotation.z = mx * -0.22;

      // Nearest landmark label
      let near = 'Flying Over the Royal Valleys';
      let bestD = Infinity;
      const oakD = Math.hypot(dragonPos.x + 6, dragonPos.z - 2);
      if (oakD < 16 && oakD < bestD) {
        bestD = oakD;
        near = 'Oakhaven · Your Developing Royal Town';
      }
      const caveHomeD = Math.hypot(dragonPos.x - 10, dragonPos.z - 2);
      if (caveHomeD < 12 && caveHomeD < bestD) {
        bestD = caveHomeD;
        near = 'Royal Dragon Cave';
      }
      RIVAL_KINGDOMS.forEach((rk) => {
        const d = Math.hypot(dragonPos.x - rk.x, dragonPos.z - rk.z);
        if (d < 18 && d < bestD) {
          bestD = d;
          near = `Rival Kingdom: ${rk.name}`;
        }
      });
      visibleCaves.forEach((cv) => {
        const d = Math.hypot(dragonPos.x - cv.x, dragonPos.z - cv.z);
        if (d < 14 && d < bestD) {
          bestD = d;
          near = `Cave: ${cv.name}`;
        }
      });
      if (near !== lastLabel) {
        lastLabel = near;
        cbRef.current.onNearbyLabel?.(near);
      }

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPD);
      renderer.domElement.removeEventListener('pointerup', onPU);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      landTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, [colorTheme, conqueredCount, exploredCaves, isAdmin, realmLevel]);

  return <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />;
}
