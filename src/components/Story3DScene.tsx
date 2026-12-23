import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { Chess } from 'chess.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { HeroPieceRole, KingColorTheme } from '../data/storyCampaign';
import {
  BOARD_EXTENT,
  BOARD_TOP_Y,
  SQUARE_SIZE,
  buildChessPiece3D,
  createContactShadowTexture,
  createMarbleTexture,
  createPieceMaterialSet,
  createStoneFloorTexture,
  disposeObject3D,
  squareToWorld,
} from '../three/chessPieces3D';

export type CameraFocusMode = 'overview' | 'king' | 'hero' | 'enemy' | 'victory';

export interface Story3DSceneHandle {
  syncBoard: (fen: string) => void;
  focusCamera: (mode: CameraFocusMode, square?: string) => void;
  animateMove: (
    from: string,
    to: string,
    opts: {
      isCapture?: boolean;
      isKnight?: boolean;
      promoteTo?: HeroPieceRole;
      isMate?: boolean;
      isEnemy?: boolean;
    },
  ) => Promise<void>;
  resetVictory: () => void;
}

interface Story3DSceneProps {
  fen: string;
  colorTheme: KingColorTheme;
  arenaTint: number;
  fogHex: number;
  playerSide?: 'w' | 'b';
  activeSquare: string | null;
  targetSquare: string | null;
  legalTargetSquares?: string[];
  interactive: boolean;
  onSquareClick: (sq: string) => void;
}

interface ActiveMoveAnim {
  from: THREE.Vector3;
  to: THREE.Vector3;
  attacker: THREE.Group;
  attackerSq: string;
  toSq: string;
  victim?: THREE.Group;
  elapsed: number;
  duration: number;
  isKnight: boolean;
  isCapture: boolean;
  impactFired: boolean;
  promoteTo?: HeroPieceRole;
  isMate?: boolean;
  resolve: () => void;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface TumblingPiece {
  group: THREE.Group;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  life: number;
}

const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _tmpVec2 = new THREE.Vector3();

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export const Story3DScene = forwardRef<Story3DSceneHandle, Story3DSceneProps>(
  function Story3DScene(
    {
      fen,
      colorTheme,
      arenaTint,
      fogHex,
      playerSide = 'w',
      activeSquare,
      targetSquare,
      legalTargetSquares = [],
      interactive,
      onSquareClick,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const onSquareClickRef = useRef(onSquareClick);
    onSquareClickRef.current = onSquareClick;
    const interactiveRef = useRef(interactive);
    interactiveRef.current = interactive;
    const colorThemeRef = useRef(colorTheme);
    colorThemeRef.current = colorTheme;
    const playerSideRef = useRef<'w' | 'b'>(playerSide);
    playerSideRef.current = playerSide;
    const activeSqRef = useRef(activeSquare);
    activeSqRef.current = activeSquare;
    const targetSqRef = useRef(targetSquare);
    targetSqRef.current = targetSquare;
    const legalSqsRef = useRef<string[]>(legalTargetSquares);
    legalSqsRef.current = legalTargetSquares;

    const apiRef = useRef<{
      syncBoard: (nextFen: string) => void;
      updateTheme: (theme: KingColorTheme) => void;
      updateArenaMood: (tint: number, fog: number) => void;
      updatePlayerSide: (side: 'w' | 'b') => void;
      updateMarkers: (activeSq: string | null, targetSq: string | null) => void;
      updateLegalTargets: (squares: string[]) => void;
      focusCamera: (mode: CameraFocusMode, square?: string) => void;
      animateMove: Story3DSceneHandle['animateMove'];
      resetVictory: () => void;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      syncBoard: (nextFen) => apiRef.current?.syncBoard(nextFen),
      focusCamera: (mode, square) => apiRef.current?.focusCamera(mode, square),
      animateMove: (from, to, opts) =>
        apiRef.current ? apiRef.current.animateMove(from, to, opts) : Promise.resolve(),
      resetVictory: () => apiRef.current?.resetVictory(),
    }));

    // Initialize Three.js WebGL scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        try {
          const gl = document.createElement('canvas').getContext('webgl2');
          if (!gl) return true;
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
          const gpu = String(gl.getParameter(param));
          gl.getExtension('WEBGL_lose_context')?.loseContext();
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return true;
        }
      })();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth || 800, container.clientHeight || 560);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(fogHex);
      scene.fog = new THREE.FogExp2(fogHex, 0.036);

      // Studio environment reflections for gold, silver, obsidian & clearcoat
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(
        40,
        (container.clientWidth || 800) / Math.max(1, container.clientHeight || 560),
        0.1,
        120,
      );
      camera.position.set(0, 7.6, 10.6);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.minDistance = 4.2;
      controls.maxDistance = 17.5;
      controls.minPolarAngle = 0.25;
      controls.maxPolarAngle = Math.PI * 0.47;
      controls.target.set(0, 0.5, 0);

      let camScriptActive = false;
      let victoryOrbit = false;
      let shakeIntensity = 0;

      controls.addEventListener('start', () => {
        camScriptActive = false;
        victoryOrbit = false;
      });

      // Warm / cool lighting rig (≤ 1 shadow-casting directional key)
      const hemi = new THREE.HemisphereLight(0x88b4e6, 0x241d15, 0.72);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffe7b8, 2.2);
      keyLight.position.set(6.5, 11, 7.5);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 30;
      keyLight.shadow.camera.left = -7.5;
      keyLight.shadow.camera.right = 7.5;
      keyLight.shadow.camera.top = 7.5;
      keyLight.shadow.camera.bottom = -7.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(arenaTint, 0.95);
      rimLight.position.set(-7, 6, -8);
      scene.add(rimLight);

      // Procedural textures
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const lightTileTex = createMarbleTexture(true, maxAniso);
      const darkTileTex = createMarbleTexture(false, maxAniso);
      const stoneTex = createStoneFloorTexture(maxAniso);
      const shadowTex = createContactShadowTexture();

      // Grand Stone Courtyard Floor (extending smoothly to horizon fog)
      const arenaFloor = new THREE.Mesh(
        new THREE.CircleGeometry(46, 48),
        new THREE.MeshStandardMaterial({
          map: stoneTex,
          roughness: 0.78,
          metalness: 0.14,
        }),
      );
      arenaFloor.rotation.x = -Math.PI / 2;
      arenaFloor.position.y = -0.45;
      arenaFloor.receiveShadow = true;
      scene.add(arenaFloor);

      // Stepped Courtyard Dais under Board
      const daisMat = new THREE.MeshStandardMaterial({
        color: 0x161d26,
        roughness: 0.62,
        metalness: 0.25,
      });
      const daisLower = new THREE.Mesh(new THREE.CylinderGeometry(8.1, 8.7, 0.34, 8), daisMat);
      daisLower.position.y = -0.28;
      daisLower.rotation.y = Math.PI / 8;
      daisLower.receiveShadow = true;
      scene.add(daisLower);

      const daisGoldTrim = new THREE.Mesh(
        new THREE.TorusGeometry(7.92, 0.065, 10, 8),
        new THREE.MeshStandardMaterial({
          color: 0xc9a45c,
          roughness: 0.22,
          metalness: 0.88,
        }),
      );
      daisGoldTrim.rotation.x = Math.PI / 2;
      daisGoldTrim.rotation.z = Math.PI / 8;
      daisGoldTrim.position.y = -0.11;
      scene.add(daisGoldTrim);

      // Board Plinth & Gilded Frame
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(BOARD_EXTENT + 0.96, 0.42, BOARD_EXTENT + 0.96),
        new THREE.MeshStandardMaterial({
          color: 0x11151b,
          roughness: 0.36,
          metalness: 0.35,
        }),
      );
      plinth.position.y = 0.0;
      plinth.receiveShadow = true;
      plinth.castShadow = !isSoftwareGl;
      scene.add(plinth);

      const frameMat = new THREE.MeshStandardMaterial({
        color: 0xc9a45c,
        roughness: 0.2,
        metalness: 0.9,
      });
      const borderHalf = BOARD_EXTENT / 2 + 0.2;
      const hBarGeo = new THREE.BoxGeometry(BOARD_EXTENT + 0.56, 0.14, 0.14);
      const vBarGeo = new THREE.BoxGeometry(0.14, 0.14, BOARD_EXTENT + 0.56);
      [-borderHalf, borderHalf].forEach((pos) => {
        const hb = new THREE.Mesh(hBarGeo, frameMat);
        hb.position.set(0, 0.26, pos);
        scene.add(hb);
        const vb = new THREE.Mesh(vBarGeo, frameMat);
        vb.position.set(pos, 0.26, 0);
        scene.add(vb);
      });

      // 64 Chessboard Tiles + invisible raycast proxies on layer 1
      const tileGeo = new THREE.BoxGeometry(SQUARE_SIZE - 0.012, 0.12, SQUARE_SIZE - 0.012);
      const lightTileMat = new THREE.MeshStandardMaterial({
        map: lightTileTex,
        roughness: 0.32,
        metalness: 0.06,
      });
      const darkTileMat = new THREE.MeshStandardMaterial({
        map: darkTileTex,
        roughness: 0.3,
        metalness: 0.1,
      });
      const proxyGeo = new THREE.PlaneGeometry(SQUARE_SIZE, SQUARE_SIZE);
      const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
      const proxyMeshes: THREE.Mesh[] = [];

      for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
          const sq = `${FILES[f]}${r + 1}`;
          const pos = squareToWorld(sq, _tmpVec);
          const isLight = (f + r) % 2 === 1;
          const tile = new THREE.Mesh(tileGeo, isLight ? lightTileMat : darkTileMat);
          tile.position.set(pos.x, BOARD_TOP_Y - 0.06, pos.z);
          tile.receiveShadow = true;
          scene.add(tile);

          const proxy = new THREE.Mesh(proxyGeo, proxyMat);
          proxy.rotation.x = -Math.PI / 2;
          proxy.position.set(pos.x, BOARD_TOP_Y + 0.015, pos.z);
          proxy.layers.set(1);
          proxy.userData.square = sq;
          scene.add(proxy);
          proxyMeshes.push(proxy);
        }
      }

      // 4 Architectural Fluted Pillars + Glowing Braziers (natural royal perimeter)
      const brazierLights: THREE.PointLight[] = [];
      const pillarMat = new THREE.MeshStandardMaterial({
        color: 0x1e2630,
        roughness: 0.65,
        metalness: 0.22,
      });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd073 });
      const pillarCoords: [number, number][] = [
        [-6.6, -6.6],
        [6.6, -6.6],
        [-6.6, 6.6],
        [6.6, 6.6],
      ];
      pillarCoords.forEach(([px, pz]) => {
        const col = new THREE.Group();
        col.position.set(px, -0.45, pz);
        const plinthB = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 1.1), pillarMat);
        plinthB.position.y = 0.275;
        col.add(plinthB);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 3.6, 12), pillarMat);
        shaft.position.y = 2.35;
        shaft.castShadow = !isSoftwareGl;
        col.add(shaft);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.34, 0.38, 10), frameMat);
        bowl.position.y = 4.28;
        col.add(bowl);
        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), flameMat);
        flame.position.y = 4.65;
        col.add(flame);
        scene.add(col);

        const pl = new THREE.PointLight(0xffb85c, 5.5, 14, 1.8);
        pl.position.set(px, 4.5, pz);
        scene.add(pl);
        brazierLights.push(pl);
      });

      // Distant Royal Battlement Arches fading into atmospheric fog
      const outerArchMat = new THREE.MeshStandardMaterial({
        color: 0x151c24,
        roughness: 0.85,
        metalness: 0.1,
      });
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2 + 0.13;
        const radius = 16.5;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.2, 1.4), outerArchMat);
        pillar.position.set(Math.cos(angle) * radius, 3.1, Math.sin(angle) * radius);
        pillar.lookAt(0, 3.1, 0);
        scene.add(pillar);
      }

      // Ambient drifting golden dust motes
      const moteCount = 90;
      const motePositions = new Float32Array(moteCount * 3);
      for (let i = 0; i < moteCount; i++) {
        motePositions[i * 3] = (Math.random() - 0.5) * 20;
        motePositions[i * 3 + 1] = 0.6 + Math.random() * 6.5;
        motePositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
      const moteMat = new THREE.PointsMaterial({
        color: 0xe6cd8d,
        size: 0.085,
        transparent: true,
        opacity: 0.55,
      });
      const motes = new THREE.Points(moteGeo, moteMat);
      scene.add(motes);

      // Active hero ring & attack target beacon
      const activeRing = new THREE.Mesh(
        new THREE.RingGeometry(0.41, 0.52, 32),
        new THREE.MeshBasicMaterial({
          color: 0xe6cd8d,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        }),
      );
      activeRing.rotation.x = -Math.PI / 2;
      activeRing.position.y = BOARD_TOP_Y + 0.025;
      activeRing.visible = false;
      scene.add(activeRing);

      const targetRing = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.49, 32),
        new THREE.MeshBasicMaterial({
          color: 0x34d399,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        }),
      );
      targetRing.rotation.x = -Math.PI / 2;
      targetRing.position.y = BOARD_TOP_Y + 0.03;
      targetRing.visible = false;
      scene.add(targetRing);

      const targetBeacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.34, 1.8, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      targetBeacon.position.y = BOARD_TOP_Y + 0.9;
      targetBeacon.visible = false;
      scene.add(targetBeacon);

      const hoverRing = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.5, 4),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        }),
      );
      hoverRing.rotation.x = -Math.PI / 2;
      hoverRing.rotation.z = Math.PI / 4;
      hoverRing.position.y = BOARD_TOP_Y + 0.022;
      hoverRing.visible = false;
      scene.add(hoverRing);

      // Pooled legal target rings for independent 3D tactical play
      const legalRingsGroup = new THREE.Group();
      scene.add(legalRingsGroup);
      const legalRingGeo = new THREE.RingGeometry(0.18, 0.36, 28);
      const legalRingMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      });

      // Piece storage
      const piecesGroup = new THREE.Group();
      scene.add(piecesGroup);
      const pieceMap = new Map<string, { group: THREE.Group; role: HeroPieceRole; color: 'w' | 'b' }>();

      let playerMats = createPieceMaterialSet(colorThemeRef.current, true);
      let enemyMats = createPieceMaterialSet(colorThemeRef.current, false);

      const fxGroup = new THREE.Group();
      scene.add(fxGroup);
      const sparks: SparkParticle[] = [];
      const shockwaves: ShockwaveRing[] = [];
      const tumbling: TumblingPiece[] = [];
      const sparkGeo = new THREE.OctahedronGeometry(0.085, 0);
      const shockGeo = new THREE.RingGeometry(0.15, 0.34, 32);

      let currentMoveAnim: ActiveMoveAnim | null = null;
      let defeatedEnemyKing: { group: THREE.Group; progress: number } | null = null;
      let currentFen = fen;

      function clearPieces() {
        pieceMap.forEach((entry) => {
          piecesGroup.remove(entry.group);
          // Only dispose non-shared geometries; materials are reused via playerMats/enemyMats
          entry.group.traverse((child) => {
            const m = child as THREE.Mesh;
            if (m.geometry) m.geometry.dispose();
            if (m.material && !Array.isArray(m.material)) {
              const mat = m.material;
              if (
                mat !== playerMats.body &&
                mat !== playerMats.accent &&
                mat !== playerMats.felt &&
                mat !== enemyMats.body &&
                mat !== enemyMats.accent &&
                mat !== enemyMats.felt
              ) {
                mat.dispose();
              }
            }
          });
        });
        pieceMap.clear();
        defeatedEnemyKing = null;
      }

      function syncBoard(nextFen: string) {
        currentFen = nextFen;
        clearPieces();
        let chess: Chess;
        try {
          chess = new Chess(nextFen);
        } catch {
          chess = new Chess();
        }
        const grid = chess.board();
        for (let r = 0; r < 8; r++) {
          for (let f = 0; f < 8; f++) {
            const sqObj = grid[r][f];
            if (!sqObj) continue;
            const rank = 8 - r;
            const sq = `${FILES[f]}${rank}`;
            const role = sqObj.type as HeroPieceRole;
            const color = sqObj.color as 'w' | 'b';
            const grp = buildChessPiece3D(
              role,
              color,
              color === playerSideRef.current ? playerMats : enemyMats,
              shadowTex,
            );
            squareToWorld(sq, grp.position);
            piecesGroup.add(grp);
            pieceMap.set(sq, { group: grp, role, color });
          }
        }
      }

      function updateTheme(theme: KingColorTheme) {
        colorThemeRef.current = theme;
        const oldP = playerMats;
        const oldE = enemyMats;
        playerMats = createPieceMaterialSet(theme, true);
        enemyMats = createPieceMaterialSet(theme, false);
        syncBoard(currentFen);
        oldP.body.dispose();
        oldP.accent.dispose();
        oldP.felt.dispose();
        oldE.body.dispose();
        oldE.accent.dispose();
        oldE.felt.dispose();
      }

      function updatePlayerSide(side: 'w' | 'b') {
        if (playerSideRef.current === side) return;
        playerSideRef.current = side;
        syncBoard(currentFen);
      }

      function updateArenaMood(tint: number, nextFog: number) {
        scene.background = new THREE.Color(nextFog);
        scene.fog = new THREE.FogExp2(nextFog, 0.036);
        rimLight.color.setHex(tint);
      }

      function updateMarkers(activeSq: string | null, targetSq: string | null) {
        if (activeSq) {
          squareToWorld(activeSq, _tmpVec);
          activeRing.position.set(_tmpVec.x, BOARD_TOP_Y + 0.025, _tmpVec.z);
          activeRing.visible = true;
        } else {
          activeRing.visible = false;
        }

        if (targetSq) {
          squareToWorld(targetSq, _tmpVec);
          targetRing.position.set(_tmpVec.x, BOARD_TOP_Y + 0.03, _tmpVec.z);
          targetBeacon.position.set(_tmpVec.x, BOARD_TOP_Y + 0.9, _tmpVec.z);
          targetRing.visible = true;
          targetBeacon.visible = true;
        } else {
          targetRing.visible = false;
          targetBeacon.visible = false;
        }
      }

      function updateLegalTargets(squares: string[]) {
        while (legalRingsGroup.children.length > 0) {
          legalRingsGroup.remove(legalRingsGroup.children[0]);
        }
        legalRingsGroup.visible = true;
        squares.forEach((sq) => {
          squareToWorld(sq, _tmpVec);
          const ring = new THREE.Mesh(legalRingGeo, legalRingMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(_tmpVec.x, BOARD_TOP_Y + 0.024, _tmpVec.z);
          legalRingsGroup.add(ring);
        });
      }

      function focusCamera(mode: CameraFocusMode, square?: string) {
        victoryOrbit = mode === 'victory';
        const dir = playerSideRef.current === 'b' ? -1 : 1;
        if (mode === 'overview') {
          _camGoalPos.set(0, 7.6, 10.6 * dir);
          _camGoalTarget.set(0, 0.45, -0.35 * dir);
          camScriptActive = true;
          return;
        }
        if (mode === 'victory') {
          _camGoalTarget.set(0, 0.7, -1.6 * dir);
          camScriptActive = true;
          return;
        }
        const defaultKing = playerSideRef.current === 'b' ? 'e8' : 'g1';
        const defaultEnemy = playerSideRef.current === 'b' ? 'g1' : 'g8';
        const sq = square || (mode === 'king' ? defaultKing : mode === 'enemy' ? defaultEnemy : 'e4');
        squareToWorld(sq, _tmpVec);
        if (mode === 'king') {
          _camGoalPos.set(_tmpVec.x * 0.72 + 1.8 * dir, 3.8, _tmpVec.z + 4.4 * dir);
          _camGoalTarget.set(_tmpVec.x, BOARD_TOP_Y + 0.95, _tmpVec.z);
        } else if (mode === 'enemy') {
          _camGoalPos.set(_tmpVec.x * 0.55 + 2.4 * dir, 4.6, _tmpVec.z + 6.4 * dir);
          _camGoalTarget.set(_tmpVec.x, BOARD_TOP_Y + 0.85, _tmpVec.z);
        } else {
          // Dramatic hero shoulder view behind the commanded piece looking toward the enemy
          _camGoalPos.set(
            THREE.MathUtils.clamp(_tmpVec.x * 0.95 + 1.35 * dir, -6.2, 6.2),
            4.35,
            THREE.MathUtils.clamp(_tmpVec.z + 4.8 * dir, -9.8, 9.8),
          );
          _camGoalTarget.set(
            _tmpVec.x * 0.55,
            BOARD_TOP_Y + 0.65,
            THREE.MathUtils.clamp(_tmpVec.z - 2.3 * dir, -3.6, 3.6),
          );
        }
        camScriptActive = true;
      }

      function spawnCaptureBurst(origin: THREE.Vector3, count = 26, colorHex = 0xffcf6b) {
        for (let i = 0; i < count; i++) {
          const mat = new THREE.MeshBasicMaterial({
            color: i % 3 === 0 ? 0xffffff : i % 2 === 0 ? colorHex : 0xff7b39,
          });
          const m = new THREE.Mesh(sparkGeo, mat);
          m.position.copy(origin);
          m.position.y += 0.45;
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.8 + Math.random() * 4.4;
          const vel = new THREE.Vector3(Math.cos(ang) * spd, 2.2 + Math.random() * 3.8, Math.sin(ang) * spd);
          fxGroup.add(m);
          sparks.push({ mesh: m, vel, life: 0, maxLife: 0.55 + Math.random() * 0.45 });
        }

        const sw = new THREE.Mesh(
          shockGeo,
          new THREE.MeshBasicMaterial({
            color: colorHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
          }),
        );
        sw.rotation.x = -Math.PI / 2;
        sw.position.set(origin.x, BOARD_TOP_Y + 0.06, origin.z);
        fxGroup.add(sw);
        shockwaves.push({ mesh: sw, life: 0, maxLife: 0.52 });
      }

      function animateMove(
        from: string,
        to: string,
        opts: {
          isCapture?: boolean;
          isKnight?: boolean;
          promoteTo?: HeroPieceRole;
          isMate?: boolean;
          isEnemy?: boolean;
        },
      ): Promise<void> {
        const entry = pieceMap.get(from);
        if (!entry) return Promise.resolve();
        const victimEntry = pieceMap.get(to);
        const startPos = squareToWorld(from, new THREE.Vector3());
        const endPos = squareToWorld(to, new THREE.Vector3());

        // Aim camera slightly toward the impact square
        if (!opts.isEnemy) {
          _camGoalTarget.set(endPos.x * 0.65, BOARD_TOP_Y + 0.75, endPos.z * 0.75);
          camScriptActive = true;
        }

        return new Promise((resolve) => {
          legalRingsGroup.visible = false;
          currentMoveAnim = {
            from: startPos,
            to: endPos,
            attacker: entry.group,
            attackerSq: from,
            toSq: to,
            victim: victimEntry?.group,
            elapsed: 0,
            duration: opts.isKnight ? 0.62 : 0.54,
            isKnight: Boolean(opts.isKnight),
            isCapture: Boolean(opts.isCapture || victimEntry),
            impactFired: false,
            promoteTo: opts.promoteTo,
            isMate: opts.isMate,
            resolve,
          };
        });
      }

      function resetVictory() {
        victoryOrbit = false;
        defeatedEnemyKing = null;
      }

      // Initialize board & starting camera
      syncBoard(fen);
      updateMarkers(activeSquare, targetSquare);
      updateLegalTargets(legalSqsRef.current);
      focusCamera('overview');

      // Raycasting on layer 1 (fast invisible proxy tiles)
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);
      const pointer = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };
      let lastHover = 0;

      const updatePointer = (ev: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerMove = (ev: PointerEvent) => {
        if (!interactiveRef.current) {
          hoverRing.visible = false;
          return;
        }
        const now = performance.now();
        if (now - lastHover < 45) return;
        lastHover = now;
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(proxyMeshes, false);
        if (hits.length > 0) {
          const sq = hits[0].object.userData.square as string;
          squareToWorld(sq, _tmpVec2);
          hoverRing.position.set(_tmpVec2.x, BOARD_TOP_Y + 0.022, _tmpVec2.z);
          hoverRing.visible = true;
          renderer.domElement.style.cursor = 'pointer';
        } else {
          hoverRing.visible = false;
          renderer.domElement.style.cursor = 'grab';
        }
      };

      const onPointerDown = (ev: PointerEvent) => {
        downPos = { x: ev.clientX, y: ev.clientY };
      };

      const onPointerUp = (ev: PointerEvent) => {
        if (!interactiveRef.current) return;
        const dist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
        if (dist > 8) return; // drag orbit, not click
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(proxyMeshes, false);
        if (hits.length > 0) {
          const sq = hits[0].object.userData.square as string;
          onSquareClickRef.current(sq);
        }
      };

      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth || 800;
        const h = Math.max(1, container.clientHeight || 560);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(container);

      // Expose imperative bridge
      apiRef.current = {
        syncBoard,
        updateTheme,
        updateArenaMood,
        updatePlayerSide,
        updateMarkers,
        updateLegalTargets,
        focusCamera,
        animateMove,
        resetVictory,
      };

      // Pre-warm shaders on hardware GPUs
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Animation loop with software WebGL pacing
      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      }

      function tick() {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.getElapsedTime();

        // Subtle brazier flicker + mote float
        for (let i = 0; i < brazierLights.length; i++) {
          brazierLights[i].intensity = 5.2 + Math.sin(t * 5.2 + i * 1.7) * 0.65;
        }
        motes.rotation.y = t * 0.025;

        // Subtle breathing on command rings
        if (activeRing.visible) {
          const s = 1 + Math.sin(t * 3.8) * 0.055;
          activeRing.scale.set(s, s, 1);
        }
        if (targetRing.visible) {
          const s = 1 + Math.sin(t * 5.0) * 0.08;
          targetRing.scale.set(s, s, 1);
          targetBeacon.rotation.y = t * 1.4;
        }

        // Advance active piece attack/move animation
        if (currentMoveAnim) {
          const a = currentMoveAnim;
          a.elapsed += dt;
          const p = Math.min(1, a.elapsed / a.duration);
          const ease = 1 - Math.pow(1 - p, 3);

          a.attacker.position.lerpVectors(a.from, a.to, ease);
          const arcH = a.isKnight ? 1.85 : a.isCapture ? 0.65 : 0.22;
          a.attacker.position.y = BOARD_TOP_Y + Math.sin(p * Math.PI) * arcH;

          // Impact tilt
          a.attacker.rotation.x = Math.sin(p * Math.PI) * (a.isCapture ? 0.28 : 0.14);

          if (!a.impactFired && a.isCapture && p >= 0.72) {
            a.impactFired = true;
            shakeIntensity = 0.28;
            spawnCaptureBurst(a.to, 30, 0xffd069);

            if (a.victim) {
              piecesGroup.remove(a.victim);
              const pushDir = _tmpVec.subVectors(a.to, a.from).normalize();
              tumbling.push({
                group: a.victim,
                vel: new THREE.Vector3(pushDir.x * 4.2, 4.6, pushDir.z * 4.2),
                spin: new THREE.Vector3(5.5, 3.8, -4.2),
                life: 0,
              });
              fxGroup.add(a.victim);
            }
          }

          if (p >= 1) {
            a.attacker.position.copy(a.to);
            a.attacker.rotation.x = 0;

            // Update pieceMap cleanly
            const movingEntry = pieceMap.get(a.attackerSq);
            pieceMap.delete(a.attackerSq);
            if (movingEntry) {
              if (a.promoteTo) {
                piecesGroup.remove(movingEntry.group);
                const queenGrp = buildChessPiece3D(
                  a.promoteTo,
                  movingEntry.color,
                  movingEntry.color === playerSideRef.current ? playerMats : enemyMats,
                  shadowTex,
                );
                queenGrp.position.copy(a.to);
                piecesGroup.add(queenGrp);
                pieceMap.set(a.toSq, { group: queenGrp, role: a.promoteTo, color: movingEntry.color });
                spawnCaptureBurst(a.to, 38, 0xe6cd8d);
              } else {
                pieceMap.set(a.toSq, movingEntry);
              }
            }

            if (a.isMate) {
              shakeIntensity = 0.36;
              spawnCaptureBurst(a.to, 50, 0xe6cd8d);
              const defeatedColor: 'w' | 'b' = movingEntry?.color === 'b' ? 'w' : 'b';
              // Find enemy King and topple it dramatically!
              pieceMap.forEach((entry) => {
                if (entry.role === 'k' && entry.color === defeatedColor) {
                  defeatedEnemyKing = { group: entry.group, progress: 0 };
                  spawnCaptureBurst(entry.group.position, 42, 0x6ee7b7);
                }
              });
            }

            const done = a.resolve;
            currentMoveAnim = null;
            done();
          }
        }

        // Defeated King tips over gracefully
        if (defeatedEnemyKing && defeatedEnemyKing.progress < 1) {
          defeatedEnemyKing.progress = Math.min(1, defeatedEnemyKing.progress + dt * 1.4);
          const ep = 1 - Math.pow(1 - defeatedEnemyKing.progress, 2);
          defeatedEnemyKing.group.rotation.z = -ep * (Math.PI * 0.48);
        }

        // Tumbling captured pieces
        for (let i = tumbling.length - 1; i >= 0; i--) {
          const tb = tumbling[i];
          tb.life += dt;
          tb.vel.y -= 12.5 * dt;
          tb.group.position.addScaledVector(tb.vel, dt);
          tb.group.rotation.x += tb.spin.x * dt;
          tb.group.rotation.y += tb.spin.y * dt;
          tb.group.rotation.z += tb.spin.z * dt;
          if (tb.life > 1.25) {
            fxGroup.remove(tb.group);
            tumbling.splice(i, 1);
          }
        }

        // Sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life += dt;
          sp.vel.y -= 9.5 * dt;
          sp.mesh.position.addScaledVector(sp.vel, dt);
          sp.mesh.scale.setScalar(Math.max(0.01, 1 - sp.life / sp.maxLife));
          if (sp.life >= sp.maxLife) {
            fxGroup.remove(sp.mesh);
            (sp.mesh.material as THREE.Material).dispose();
            sparks.splice(i, 1);
          }
        }

        // Shockwave rings
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.life += dt;
          const prog = sw.life / sw.maxLife;
          sw.mesh.scale.setScalar(1 + prog * 4.4);
          (sw.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 * (1 - prog));
          if (prog >= 1) {
            fxGroup.remove(sw.mesh);
            (sw.mesh.material as THREE.Material).dispose();
            shockwaves.splice(i, 1);
          }
        }

        // Smooth camera damping / victory orbit
        if (victoryOrbit) {
          const r = 9.4;
          _camGoalPos.set(Math.sin(t * 0.42) * r, 5.4 + Math.sin(t * 0.6) * 0.5, Math.cos(t * 0.42) * r);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 3.2, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 3.2, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 3.2, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 3.2, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 3.2, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 3.2, dt);
        } else if (camScriptActive) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 4.4, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 4.4, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 4.4, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 4.4, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 4.4, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 4.4, dt);
          if (
            camera.position.distanceTo(_camGoalPos) < 0.08 &&
            controls.target.distanceTo(_camGoalTarget) < 0.08
          ) {
            camScriptActive = false;
          }
        }

        // Apply crisp micro camera shake on attack hits
        if (shakeIntensity > 0.005) {
          camera.position.x += (Math.random() - 0.5) * shakeIntensity;
          camera.position.y += (Math.random() - 0.5) * shakeIntensity * 0.7;
          shakeIntensity = Math.max(0, shakeIntensity - dt * 1.35);
        }

        controls.update();
        renderer.render(scene, camera);

        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      }

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        controls.dispose();
        clearPieces();
        playerMats.body.dispose();
        playerMats.accent.dispose();
        playerMats.felt.dispose();
        enemyMats.body.dispose();
        enemyMats.accent.dispose();
        enemyMats.felt.dispose();
        lightTileTex.dispose();
        darkTileTex.dispose();
        stoneTex.dispose();
        shadowTex.dispose();
        envTex.dispose();
        sparkGeo.dispose();
        shockGeo.dispose();
        legalRingGeo.dispose();
        legalRingMat.dispose();
        disposeObject3D(scene);
        renderer.dispose();
        apiRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // React to prop updates without tearing down WebGL canvas
    useEffect(() => {
      apiRef.current?.updateTheme(colorTheme);
    }, [colorTheme]);

    useEffect(() => {
      apiRef.current?.updateArenaMood(arenaTint, fogHex);
    }, [arenaTint, fogHex]);

    useEffect(() => {
      apiRef.current?.updatePlayerSide(playerSide);
    }, [playerSide]);

    useEffect(() => {
      apiRef.current?.updateMarkers(activeSquare, targetSquare);
    }, [activeSquare, targetSquare]);

    useEffect(() => {
      apiRef.current?.updateLegalTargets(legalTargetSquares);
    }, [legalTargetSquares]);

    return (
      <div
        ref={mountRef}
        className="w-full h-full touch-none select-none"
        aria-label="Interactive 3D Story Mode chessboard arena"
      />
    );
  },
);
