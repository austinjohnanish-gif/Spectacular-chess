import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CASTLE_EPISODES,
  HERO_COUNCIL_SPOTS,
  HERO_LIVING_SPOTS,
  type CastleEpisodeId,
} from '../data/castleStories';
import {
  CASTLE_ZONES,
  TOWN_HOUSES_DATA,
  TOWN_PROBLEMS,
  type CastleZoneId,
  type MiniGameId,
  type RealmTownDef,
  type TownTierInfo,
} from '../data/kingdomWorld';
import {
  HERO_NAMES,
  type HeroPieceRole,
  type KingColorTheme,
} from '../data/storyCampaign';
import {
  buildChessPiece3D,
  createContactShadowTexture,
  createPieceMaterialSet,
  createStoneFloorTexture,
  disposeObject3D,
} from '../three/chessPieces3D';

export interface CastleCouncil3DProps {
  colorTheme: KingColorTheme;
  controlledHero: HeroPieceRole;
  activeSpeaker: HeroPieceRole;
  speakerBubbleText: string;
  speakerBubbleTag?: string;
  heroLevels: Record<HeroPieceRole, number>;
  castleMode: 'living' | 'council';
  episodeId: CastleEpisodeId;
  episodeResolved: boolean;
  foundClues: string[];
  rescueDone: string[];
  townTier: TownTierInfo;
  activeTown: RealmTownDef;
  dragonUnlocked: boolean;
  goldAmount: number;
  fixedTownProblems: string[];
  focusZoneRequest?: { id: CastleZoneId; nonce: number } | null;
  cameraResetNonce?: number;
  onHeroClick: (role: HeroPieceRole) => void;
  onClueClick?: (clueId: string) => void;
  onSpyClick?: () => void;
  onRescueObjectiveClick?: (objId: string) => void;
  onStationClick?: (gameId: MiniGameId) => void;
  onPuzzlePaintingClick?: (role: HeroPieceRole) => void;
  onHistoryPortraitClick?: (role: HeroPieceRole) => void;
  onDragonClick?: () => void;
  onHouseClick?: (houseId: string) => void;
  onTownProblemClick?: (problemId: string) => void;
  onSwitchWhoosh?: () => void;
  onZoneLabelChange?: (label: string) => void;
  onSpyReachedTable?: () => void;
}

const HERO_ROLES: HeroPieceRole[] = ['k', 'q', 'r', 'b', 'n', 'p'];
const TABLE_CENTER = new THREE.Vector3(0, 0, -1.5);
const TABLE_RADIUS = 2.65;

function createMapTableTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 24, 256, 256, 256);
  grad.addColorStop(0, '#c8a972');
  grad.addColorStop(0.68, '#9b7b48');
  grad.addColorStop(1, '#584122');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#4e6f4a';
  ctx.beginPath();
  ctx.moveTo(95, 290);
  ctx.bezierCurveTo(115, 165, 240, 125, 360, 155);
  ctx.bezierCurveTo(445, 210, 425, 335, 330, 385);
  ctx.bezierCurveTo(225, 420, 115, 385, 95, 290);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 217, 138, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 226, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createGrassTexture(maxAniso: number, baseHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 5, 3 + Math.random() * 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createChessTileTexture(maxAniso: number, repeatX = 8, repeatY = 6): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const sz = 64;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const light = (r + col) % 2 === 0;
      ctx.fillStyle = light ? '#ebe4d3' : '#232a33';
      ctx.fillRect(col * sz, r * sz, sz, sz);
      ctx.strokeStyle = light ? 'rgba(180,165,130,0.28)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * sz + 1, r * sz + 1, sz - 2, sz - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createCobblestoneTexture(maxAniso: number, repeatX = 6, repeatY = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6f675b';
  ctx.fillRect(0, 0, 256, 256);
  const shades = ['#9a9184', '#8b8275', '#a89f92', '#7e7568', '#968c7d'];
  for (let r = 0; r < 8; r++) {
    const offset = r % 2 === 0 ? 0 : 18;
    for (let col = -1; col < 8; col++) {
      ctx.fillStyle = shades[(r * 7 + col + 10) % shades.length];
      ctx.beginPath();
      ctx.roundRect(col * 36 + offset + 2, r * 32 + 2, 32, 28, 7);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createVillagerFaceTexture(skinHex: string, hairHex: string, smileVariant = 0): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 256, 256);
  // Hair cap wrapping top and back
  ctx.fillStyle = hairHex;
  ctx.fillRect(0, 0, 256, 86);
  // Face center positioned at u=0.5 (front of sphere!)
  const cx = 128;
  // Soft bangs framing forehead
  ctx.beginPath();
  ctx.arc(cx - 28, 86, 22, 0, Math.PI * 2);
  ctx.arc(cx + 28, 86, 22, 0, Math.PI * 2);
  ctx.arc(cx, 82, 26, 0, Math.PI * 2);
  ctx.fill();
  // Eyebrows
  ctx.strokeStyle = hairHex;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 34, 114);
  ctx.quadraticCurveTo(cx - 22, 108, cx - 10, 114);
  ctx.moveTo(cx + 10, 114);
  ctx.quadraticCurveTo(cx + 22, 108, cx + 34, 114);
  ctx.stroke();
  // Bright eyes + pupils + sparkle highlights
  for (const ex of [cx - 22, cx + 22]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, 130, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(ex, 131, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2, 128, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rosy cheeks
  ctx.fillStyle = 'rgba(239, 118, 122, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx - 34, 152, 12, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 34, 152, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Subtle nose dot
  ctx.fillStyle = 'rgba(130, 82, 58, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, 146, 4.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Warm smile
  ctx.strokeStyle = '#7c2d2d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (smileVariant % 2 === 0) {
    ctx.arc(cx, 156, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  } else {
    ctx.moveTo(cx - 16, 166);
    ctx.quadraticCurveTo(cx, 180, cx + 16, 166);
  }
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPaintingTexture(role: HeroPieceRole, isHistory: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  const info = HERO_NAMES[role];

  if (isHistory) {
    // Regal sepia-and-gold portrait plaque
    const grad = ctx.createLinearGradient(0, 0, 0, 320);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#e6cd8d';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 232, 296);
    ctx.fillStyle = '#e6cd8d';
    ctx.font = 'bold 124px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(info.glyph, 128, 175);
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(info.name, 128, 235);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '18px sans-serif';
    ctx.fillText('READ HISTORY', 128, 272);
  } else {
    // Puzzle Room Chess-Board Painting!
    ctx.fillStyle = '#141b24';
    ctx.fillRect(0, 0, 256, 320);
    const sq = 44;
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        ctx.fillStyle = (r + col) % 2 === 0 ? '#efe7d2' : '#2d5c48';
        ctx.fillRect(40 + col * sq, 28 + r * sq, sq, sq);
      }
    }
    ctx.strokeStyle = '#e6cd8d';
    ctx.lineWidth = 8;
    ctx.strokeRect(36, 24, 184, 184);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(info.glyph, 128, 136);
    ctx.fillStyle = '#e6cd8d';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`${info.title.toUpperCase()} PUZZLE`, 128, 258);
    ctx.fillStyle = '#6ee7b7';
    ctx.font = '16px sans-serif';
    ctx.fillText('CLICK TO PRACTICE', 128, 288);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNoticeSignTexture(label: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#efe0b9';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#6b4724';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 178);
  ctx.fillStyle = '#b45309';
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 128, 86);
  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(label.slice(0, 18), 128, 138);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAwningTexture(stripeHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeHex : '#f5eedc';
    ctx.fillRect(i * 16, 0, 16, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStainedGlassTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#f5c76e');
  grad.addColorStop(0.38, '#5aa2e8');
  grad.addColorStop(0.74, '#36b584');
  grad.addColorStop(1, '#c98548');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = 'rgba(15, 19, 25, 0.85)';
  ctx.lineWidth = 7;
  for (let y = -64; y < 580; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, y);
    ctx.lineTo(0, y + 256);
    ctx.stroke();
  }
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 498);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBookshelfTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#312116';
  ctx.fillRect(0, 0, 256, 256);
  const colors = ['#7f1d1d', '#1e3a5f', '#14532d', '#78350f', '#4c1d95', '#92400e'];
  for (let row = 0; row < 4; row++) {
    const sy = 14 + row * 60;
    ctx.fillStyle = '#1f140d';
    ctx.fillRect(10, sy, 236, 46);
    let bx = 14;
    while (bx < 236) {
      const w = 10 + Math.floor(Math.random() * 14);
      const h = 30 + Math.floor(Math.random() * 14);
      ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      ctx.fillRect(bx, sy + 46 - h, w - 2, h);
      bx += w;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function clampHeroToWorld(pos: THREE.Vector3): void {
  pos.x = Math.max(-28, Math.min(28, pos.x));
  pos.z = Math.max(-13.5, Math.min(59, pos.z));
  if (pos.y < 2.2) {
    const tx = pos.x - TABLE_CENTER.x;
    const tz = pos.z - TABLE_CENTER.z;
    const tDist = Math.hypot(tx, tz);
    if (tDist < TABLE_RADIUS) {
      const ang = tDist < 0.001 ? 0 : Math.atan2(tz, tx);
      pos.x = TABLE_CENTER.x + Math.cos(ang) * TABLE_RADIUS;
      pos.z = TABLE_CENTER.z + Math.sin(ang) * TABLE_RADIUS;
    }
    const fDist = Math.hypot(pos.x, pos.z - 17.5);
    if (fDist < 1.9) {
      const ang = fDist < 0.001 ? Math.PI / 2 : Math.atan2(pos.z - 17.5, pos.x);
      pos.x = Math.cos(ang) * 1.9;
      pos.z = 17.5 + Math.sin(ang) * 1.9;
    }
  }
}

export function CastleCouncil3D({
  colorTheme,
  controlledHero,
  activeSpeaker,
  speakerBubbleText,
  speakerBubbleTag,
  heroLevels,
  castleMode,
  episodeId,
  episodeResolved,
  foundClues,
  rescueDone,
  townTier,
  activeTown,
  dragonUnlocked,
  goldAmount,
  fixedTownProblems,
  focusZoneRequest,
  cameraResetNonce = 0,
  onHeroClick,
  onClueClick,
  onSpyClick,
  onRescueObjectiveClick,
  onStationClick,
  onPuzzlePaintingClick,
  onHistoryPortraitClick,
  onDragonClick,
  onHouseClick,
  onTownProblemClick,
  onSwitchWhoosh,
  onZoneLabelChange,
  onSpyReachedTable,
}: CastleCouncil3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    controlledHero,
    activeSpeaker,
    castleMode,
    episodeId,
    episodeResolved,
    foundClues,
    rescueDone,
    heroLevels,
    townTier,
    activeTown,
    dragonUnlocked,
    goldAmount,
    fixedTownProblems,
    onHeroClick,
    onClueClick,
    onSpyClick,
    onRescueObjectiveClick,
    onStationClick,
    onPuzzlePaintingClick,
    onHistoryPortraitClick,
    onDragonClick,
    onHouseClick,
    onTownProblemClick,
    onSwitchWhoosh,
    onZoneLabelChange,
    onSpyReachedTable,
  });
  propsRef.current = {
    controlledHero,
    activeSpeaker,
    castleMode,
    episodeId,
    episodeResolved,
    foundClues,
    rescueDone,
    heroLevels,
    townTier,
    activeTown,
    dragonUnlocked,
    goldAmount,
    fixedTownProblems,
    onHeroClick,
    onClueClick,
    onSpyClick,
    onRescueObjectiveClick,
    onStationClick,
    onPuzzlePaintingClick,
    onHistoryPortraitClick,
    onDragonClick,
    onHouseClick,
    onTownProblemClick,
    onSwitchWhoosh,
    onZoneLabelChange,
    onSpyReachedTable,
  };

  const skySwitchRef = useRef<{
    phase: 'idle' | 'sky_up' | 'sky_pan' | 'sky_drop';
    t: number;
    fromCamPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toCamPos: THREE.Vector3;
    toTarget: THREE.Vector3;
  } | null>(null);

  const prevControlledRef = useRef<HeroPieceRole>(controlledHero);
  const prevModeRef = useRef<'living' | 'council'>(castleMode);
  const prevZoneNonceRef = useRef<number>(focusZoneRequest?.nonce || 0);
  const prevResetRef = useRef<number>(cameraResetNonce);

  const triggerHeroSkyRef = useRef<((toRole: HeroPieceRole) => void) | null>(null);
  const triggerZoneSkyRef = useRef<((zoneId: CastleZoneId) => void) | null>(null);
  const snapModeCamRef = useRef<((mode: 'living' | 'council') => void) | null>(null);
  const syncWorldRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (prevControlledRef.current !== controlledHero) {
      prevControlledRef.current = controlledHero;
      triggerHeroSkyRef.current?.(controlledHero);
    }
  }, [controlledHero]);

  useEffect(() => {
    if (focusZoneRequest && focusZoneRequest.nonce !== prevZoneNonceRef.current) {
      prevZoneNonceRef.current = focusZoneRequest.nonce;
      triggerZoneSkyRef.current?.(focusZoneRequest.id);
    }
  }, [focusZoneRequest]);

  useEffect(() => {
    if (prevModeRef.current !== castleMode) {
      prevModeRef.current = castleMode;
      snapModeCamRef.current?.(castleMode);
    }
  }, [castleMode]);

  useEffect(() => {
    if (prevResetRef.current !== cameraResetNonce) {
      prevResetRef.current = cameraResetNonce;
      snapModeCamRef.current?.(castleMode);
    }
  }, [cameraResetNonce, castleMode]);

  useEffect(() => {
    syncWorldRef.current?.();
  }, [episodeId, episodeResolved, foundClues, rescueDone, castleMode, townTier.tier, goldAmount, fixedTownProblems, activeTown, dragonUnlocked]);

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
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(activeTown.skyHex);
    scene.fog = new THREE.FogExp2(activeTown.skyHex, 0.008);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.25, 240);
    camera.position.set(0, 12.2, 16.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 4.2;
    controls.maxDistance = 76;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(0, 2.0, -3.5);
    controls.update();
    controls.addEventListener('start', () => {
      skySwitchRef.current = null;
    });

    // Lighting
    scene.add(new THREE.HemisphereLight(0xd6e8ff, 0x2c271f, 0.98));
    const sun = new THREE.DirectionalLight(0xffe9bf, 1.65);
    sun.position.set(28, 48, 36);
    sun.castShadow = true;
    sun.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sun.shadow.camera.left = -52;
    sun.shadow.camera.right = 52;
    sun.shadow.camera.top = 60;
    sun.shadow.camera.bottom = -40;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const hallLight = new THREE.PointLight(0xffcb80, 28, 30, 1.5);
    hallLight.position.set(0, 7.2, -3.0);
    scene.add(hallLight);
    const upperLight = new THREE.PointLight(0xffe4ad, 24, 34, 1.5);
    upperLight.position.set(0, 13.5, -10.0);
    scene.add(upperLight);
    const townGlow = new THREE.PointLight(0xffcc70, 26, 36, 1.4);
    townGlow.position.set(0, 9.5, 42.0);
    scene.add(townGlow);

    // Textures & Shared Realistic Materials
    const stoneFloorTex = createStoneFloorTexture(maxAniso);
    const chessFloorTex = createChessTileTexture(maxAniso, 8, 6);
    const chessCourtyardTex = createChessTileTexture(maxAniso, 3, 5);
    const cobbleTex = createCobblestoneTexture(maxAniso, 8, 2);
    const grassTex = createGrassTexture(maxAniso, `#${activeTown.grassHex.toString(16).padStart(6, '0')}`);
    const stainedTex = createStainedGlassTexture();
    const bookTex = createBookshelfTexture();
    const mapTex = createMapTableTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    const redAwningTex = createAwningTexture('#9b2c2c');
    const blueAwningTex = createAwningTexture('#25537c');
    const faceTextures = [
      createVillagerFaceTexture('#f2cfb3', '#4b2e19', 0),
      createVillagerFaceTexture('#e3b896', '#211b18', 1),
      createVillagerFaceTexture('#c68c65', '#1d1816', 0),
      createVillagerFaceTexture('#f5d7c4', '#9c5a2a', 1),
    ];

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x76808c, roughness: 0.82, metalness: 0.05 });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x3b4450, roughness: 0.78, metalness: 0.08 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe3e7ec, roughness: 0.34, metalness: 0.08 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x624227, roughness: 0.72, metalness: 0.04 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe0b963, roughness: 0.24, metalness: 0.86 });
    const roofNavyMat = new THREE.MeshStandardMaterial({ color: 0x1e4369, roughness: 0.52, metalness: 0.14 });
    const roofCrimsonMat = new THREE.MeshStandardMaterial({ color: 0x8f2828, roughness: 0.54, metalness: 0.1 });
    const carpetMat = new THREE.MeshStandardMaterial({ color: 0x18573d, roughness: 0.9 });
    const bannerMat = new THREE.MeshStandardMaterial({ color: colorTheme.bodyHex, roughness: 0.65, side: THREE.DoubleSide });
    const cobbleMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.88 });

    // Ground Terrain & Cobblestone Roads
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 });
    const worldGrass = new THREE.Mesh(new THREE.CircleGeometry(130, 64), grassMat);
    worldGrass.rotation.x = -Math.PI / 2;
    worldGrass.position.set(0, -0.04, 24);
    worldGrass.receiveShadow = true;
    worldGrass.layers.enable(1);
    worldGrass.userData = { walkGround: true };
    scene.add(worldGrass);

    // Grand Throne Hall Floor with REAL Ivory & Obsidian Checkered Chess Marble!
    const castleFloor = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.16, 26),
      new THREE.MeshStandardMaterial({ map: chessFloorTex, roughness: 0.34, metalness: 0.08 }),
    );
    castleFloor.position.set(0, -0.08, -3.0);
    castleFloor.receiveShadow = true;
    castleFloor.layers.enable(1);
    castleFloor.userData = { walkGround: true };
    scene.add(castleFloor);

    const runner = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.03, 22), carpetMat);
    runner.position.set(0, 0.015, -1.0);
    scene.add(runner);
    for (const sx of [-1.52, 1.52]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 22), goldMat);
      trim.position.set(sx, 0.016, -1.0);
      scene.add(trim);
    }

    const courtyardSlab = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.06, 17),
      new THREE.MeshStandardMaterial({ map: stoneFloorTex, color: 0xaab4be, roughness: 0.82 }),
    );
    courtyardSlab.position.set(0, -0.02, 18.2);
    courtyardSlab.receiveShadow = true;
    courtyardSlab.layers.enable(1);
    courtyardSlab.userData = { walkGround: true };
    scene.add(courtyardSlab);

    // Chess-patterned royal entrance runner across the courtyard!
    const courtChessPath = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.04, 15.8),
      new THREE.MeshStandardMaterial({ map: chessCourtyardTex, roughness: 0.38 }),
    );
    courtChessPath.position.set(0, 0.015, 18.2);
    courtChessPath.receiveShadow = true;
    scene.add(courtChessPath);

    const moat = new THREE.Mesh(
      new THREE.BoxGeometry(92, 0.05, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x1e6d99, roughness: 0.12, metalness: 0.38 }),
    );
    moat.position.set(0, -0.03, 28.5);
    scene.add(moat);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.24, 6.2), stoneMat);
    bridge.position.set(0, 0.0, 28.5);
    bridge.receiveShadow = true;
    bridge.layers.enable(1);
    bridge.userData = { walkGround: true };
    scene.add(bridge);

    // Town Square Plaza + Cobblestone Road Network linking Gate -> Houses -> Ponds -> Dragon Cave!
    const townPlaza = new THREE.Mesh(
      new THREE.BoxGeometry(44, 0.06, 28),
      new THREE.MeshStandardMaterial({ map: stoneFloorTex, color: 0x9b9485, roughness: 0.86 }),
    );
    townPlaza.position.set(0, -0.02, 45.0);
    townPlaza.receiveShadow = true;
    townPlaza.layers.enable(1);
    townPlaza.userData = { walkGround: true };
    scene.add(townPlaza);

    const roadDefs: [number, number, number, number][] = [
      [0, 31.8, 7.6, 12.0],    // Bridge -> Town Square main avenue
      [0, 44.5, 42.0, 5.2],    // East-West cross avenue
      [18.0, 22.0, 14.5, 4.0], // Courtyard -> East Dragon Cave road
      [25.5, 29.0, 4.2, 22.0], // Side avenue connecting Dragon Cave to town
    ];
    roadDefs.forEach(([rx, rz, rw, rd]) => {
      const road = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.05, rd), cobbleMat);
      road.position.set(rx, 0.01, rz);
      road.receiveShadow = true;
      road.layers.enable(1);
      road.userData = { walkGround: true };
      scene.add(road);
    });

    // =========================================================================
    // 4-STORY ROYAL CASTLE! (Back Grand Tower + 3 Elevated Playable Floors!)
    // =========================================================================
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(34, 19.2, 1.1), stoneMat);
    backWall.position.set(0, 9.6, -15.6);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Side & front cutaway walls
    for (const sx of [-16.6, 16.6]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.8, 25.5), darkStoneMat);
      side.position.set(sx, 3.4, -3.0);
      side.castShadow = true;
      scene.add(side);
    }
    for (const fx of [-10.5, 10.5]) {
      const fw = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.2, 1.0), darkStoneMat);
      fw.position.set(fx, 1.6, 9.8);
      scene.add(fw);
    }
    for (const gx of [-4.6, 4.6]) {
      const gt = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8.6, 2.4), darkStoneMat);
      gt.position.set(gx, 4.3, 9.8);
      gt.castShadow = true;
      scene.add(gt);
      const gr = new THREE.Mesh(new THREE.ConeGeometry(2.0, 3.6, 4), roofNavyMat);
      gr.position.set(gx, 10.4, 9.8);
      gr.rotation.y = Math.PI / 4;
      scene.add(gr);
    }

    // 4 SOARING CORNER TURRETS
    const bannerMeshes: THREE.Mesh[] = [];
    [
      [-16.8, -15.6, 21.0],
      [16.8, -15.6, 21.0],
      [-16.8, 9.8, 12.2],
      [16.8, 9.8, 12.2],
    ].forEach(([tx, tz, h]) => {
      const tc = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, h, 14), stoneMat);
      tc.position.set(tx, h / 2, tz);
      tc.castShadow = true;
      scene.add(tc);
      const tr = new THREE.Mesh(new THREE.ConeGeometry(2.85, 5.2, 14), tx > 0 ? roofCrimsonMat : roofNavyMat);
      tr.position.set(tx, h + 2.6, tz);
      scene.add(tr);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), goldMat);
      pole.position.set(tx, h + 6.2, tz);
      scene.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.1), bannerMat);
      flag.position.set(tx + 1.05, h + 6.8, tz);
      scene.add(flag);
      bannerMeshes.push(flag);
    });

    // Colorful Royal Tapestries & Banners draped along the Grand Castle Facade!
    const bannerPalette = [0x1c6b4a, 0x25537c, 0x9b2c2c, 0xc9a45c];
    [-12.6, -5.8, 5.8, 12.6].forEach((bx, i) => {
      const drape = new THREE.Mesh(
        new THREE.PlaneGeometry(1.4, 3.2),
        new THREE.MeshStandardMaterial({ color: bannerPalette[i % bannerPalette.length], side: THREE.DoubleSide, roughness: 0.72 }),
      );
      drape.position.set(bx, 2.4, -14.85);
      scene.add(drape);
      bannerMeshes.push(drape);
    });

    // Stained Glass Windows flanking Floor 1
    for (const wx of [-9.5, 9.5]) {
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 3.4),
        new THREE.MeshStandardMaterial({ map: stainedTex, emissiveMap: stainedTex, emissive: 0xffffff, emissiveIntensity: 0.68 }),
      );
      pane.position.set(wx, 2.4, -14.95);
      scene.add(pane);
    }

    // Solid Ceiling Slab + Timber Cross Beams covering Ground Floor (NO missing ceilings!)
    const f1Ceil = new THREE.Mesh(new THREE.BoxGeometry(34.2, 0.44, 6.2), darkStoneMat);
    f1Ceil.position.set(0, 4.42, -12.6);
    scene.add(f1Ceil);
    for (let bx = -12; bx <= 12; bx += 6) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 6.1), woodMat);
      beam.position.set(bx, 4.18, -12.6);
      scene.add(beam);
    }

    // ELEVATED FLOORS 2, 3, 4 — Neatly Enclosed Architectural Castle Rooms!
    const floorHeights = [
      { y: 4.6, label: 'F2', w: 29.2, d: 6.8, z: -11.9, rugColor: 0x3b264d, wallH: 4.5 },
      { y: 9.2, label: 'F3', w: 27.6, d: 6.4, z: -12.1, rugColor: 0x5c222a, wallH: 4.5 },
      { y: 13.8, label: 'F4', w: 23.6, d: 5.8, z: -12.3, rugColor: 0x1c4a3e, wallH: 0 },
    ];
    const sconceBulbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    floorHeights.forEach((fl) => {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(fl.w, 0.38, fl.d), darkStoneMat);
      deck.position.set(0, fl.y - 0.19, fl.z);
      deck.castShadow = true;
      deck.receiveShadow = true;
      deck.layers.enable(1);
      deck.userData = { walkGround: true };
      scene.add(deck);

      // Woven runner rug inside each floor room
      const rug = new THREE.Mesh(
        new THREE.PlaneGeometry(fl.w - 4.2, fl.d - 2.0),
        new THREE.MeshStandardMaterial({ color: fl.rugColor, roughness: 0.92 }),
      );
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(0, fl.y + 0.02, fl.z + 0.25);
      scene.add(rug);

      // Enclosed room side walls + framing front corner pillars + ceiling cornice (F2 & F3)
      if (fl.wallH > 0) {
        for (const side of [-1, 1]) {
          const sx = side * (fl.w / 2 - 0.35);
          const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.7, fl.wallH, fl.d), stoneMat);
          sideWall.position.set(sx, fl.y + fl.wallH / 2, fl.z);
          sideWall.castShadow = true;
          sideWall.receiveShadow = true;
          scene.add(sideWall);

          const frontPilaster = new THREE.Mesh(new THREE.BoxGeometry(0.95, fl.wallH, 0.95), darkStoneMat);
          frontPilaster.position.set(sx, fl.y + fl.wallH / 2, fl.z + fl.d / 2 - 0.45);
          scene.add(frontPilaster);
        }

        // Neatly spaced arched interior pillars + wall sconces dividing rooms
        const pillarXs = fl.label === 'F2' ? [-8.4, 0, 8.4] : [-5.5, 5.5];
        pillarXs.forEach((px) => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, fl.wallH, 0.65), darkStoneMat);
          col.position.set(px, fl.y + fl.wallH / 2, fl.z + fl.d / 2 - 0.4);
          scene.add(col);
          // Warm sconce lantern mounted on each pillar
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.24), sconceBulbMat);
          lamp.position.set(px, fl.y + 2.6, fl.z + fl.d / 2 + 0.04);
          scene.add(lamp);
        });

        // Solid Ceiling Slab + Exposed Wooden Cross-Beams (zero missing ceilings!)
        const ceilingSlab = new THREE.Mesh(new THREE.BoxGeometry(fl.w + 0.4, 0.36, fl.d + 0.3), darkStoneMat);
        ceilingSlab.position.set(0, fl.y + fl.wallH - 0.08, fl.z);
        ceilingSlab.castShadow = true;
        ceilingSlab.receiveShadow = true;
        scene.add(ceilingSlab);
        for (let bx = -fl.w / 2 + 3.5; bx <= fl.w / 2 - 3.5; bx += 4.8) {
          const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, fl.d - 0.2), woodMat);
          crossBeam.position.set(bx, fl.y + fl.wallH - 0.3, fl.z);
          scene.add(crossBeam);
        }

        // Neat wooden ceiling beam & gold front lintel trim framing the room opening
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(fl.w, 0.42, 0.65), woodMat);
        lintel.position.set(0, fl.y + fl.wallH - 0.16, fl.z + fl.d / 2 - 0.32);
        scene.add(lintel);

        // Low waist-high stone parapet with gold cap rail
        const parapet = new THREE.Mesh(new THREE.BoxGeometry(fl.w - 1.2, 0.62, 0.28), darkStoneMat);
        parapet.position.set(0, fl.y + 0.31, fl.z + fl.d / 2 - 0.16);
        scene.add(parapet);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(fl.w - 1.0, 0.12, 0.36), goldMat);
        cap.position.set(0, fl.y + 0.66, fl.z + fl.d / 2 - 0.16);
        scene.add(cap);
      } else {
        // Floor 4 — Open Sky Observatory with stone battlements (merlons)
        const parapet = new THREE.Mesh(new THREE.BoxGeometry(fl.w, 0.72, 0.32), darkStoneMat);
        parapet.position.set(0, fl.y + 0.36, fl.z + fl.d / 2 - 0.16);
        scene.add(parapet);
        for (let mx = -fl.w / 2 + 1.1; mx <= fl.w / 2 - 1.1; mx += 2.6) {
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.38), stoneMat);
          merlon.position.set(mx, fl.y + 1.04, fl.z + fl.d / 2 - 0.16);
          scene.add(merlon);
        }
        const trim = new THREE.Mesh(new THREE.BoxGeometry(fl.w, 0.12, 0.38), goldMat);
        trim.position.set(0, fl.y + 0.74, fl.z + fl.d / 2 - 0.16);
        scene.add(trim);
      }
    });

    // FLOOR 2 — FRAMED WALL PAINTINGS (Puzzle Room! NO floating gems!)
    HERO_ROLES.forEach((role, i) => {
      const px = -7.5 + i * 3.0;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.75, 0.18), goldMat);
      frame.position.set(px, 6.75, -14.92);
      scene.add(frame);
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(1.95, 2.45),
        new THREE.MeshBasicMaterial({ map: createPaintingTexture(role, false) }),
      );
      art.position.set(px, 6.75, -14.8);
      art.layers.enable(1);
      art.userData = { puzzleRole: role };
      scene.add(art);
    });

    // Floor 2 West — Grand Library Bookshelves + Grounded Scroll Lectern (Memory Match!)
    for (let i = 0; i < 2; i++) {
      const sh = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 3.3, 0.65),
        new THREE.MeshStandardMaterial({ map: bookTex, roughness: 0.8 }),
      );
      sh.position.set(-12.2 + i * 2.7, 6.25, -14.65);
      scene.add(sh);
    }
    const lectern = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.15, 8), woodMat);
    lectern.position.set(-12.0, 5.18, -10.8);
    lectern.layers.enable(1);
    lectern.userData = { stationId: 'memory' };
    scene.add(lectern);
    const openBook = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.12, 0.58),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xa78bfa, emissiveIntensity: 0.25 }),
    );
    openBook.position.set(-12.0, 5.82, -10.8);
    openBook.rotation.x = 0.28;
    openBook.layers.enable(1);
    openBook.userData = { stationId: 'memory' };
    scene.add(openBook);

    // FLOOR 3 — HALL OF HERO HISTORIES (6 Gilded Portrait Plaques!)
    HERO_ROLES.forEach((role, i) => {
      const px = -8.75 + i * 3.5;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.55, 3.05, 0.2), goldMat);
      frame.position.set(px, 11.45, -14.92);
      scene.add(frame);
      const portrait = new THREE.Mesh(
        new THREE.PlaneGeometry(2.25, 2.75),
        new THREE.MeshBasicMaterial({ map: createPaintingTexture(role, true) }),
      );
      portrait.position.set(px, 11.45, -14.8);
      portrait.layers.enable(1);
      portrait.userData = { historyRole: role };
      scene.add(portrait);
    });

    // FLOOR 4 — SKY OBSERVATORY & PERCHED ROYAL DRAGON (Unlocks War 30!)
    const teleStand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 1.4, 8), goldMat);
    teleStand.position.set(6.5, 14.5, -11.5);
    scene.add(teleStand);
    const teleTube = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.1, 10), goldMat);
    teleTube.rotation.z = -Math.PI / 3;
    teleTube.position.set(6.8, 15.35, -11.5);
    scene.add(teleTube);

    const dragonPerch = new THREE.Group();
    dragonPerch.position.set(0, 14.2, -12.0);
    const dBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.6, 8, 10), new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.35, metalness: 0.3 }));
    dBody.rotation.x = Math.PI / 2;
    dBody.position.y = 1.05;
    dBody.layers.enable(1);
    dBody.userData = { isDragon: true };
    dragonPerch.add(dBody);
    const dHead = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 1.0), new THREE.MeshStandardMaterial({ color: 0x166534 }));
    dHead.position.set(0, 1.75, 1.3);
    dHead.layers.enable(1);
    dHead.userData = { isDragon: true };
    dragonPerch.add(dHead);
    const dWingL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.2), new THREE.MeshStandardMaterial({ color: 0x0f2e24 }));
    dWingL.position.set(-1.55, 1.45, 0.1);
    dWingL.layers.enable(1);
    dWingL.userData = { isDragon: true };
    dragonPerch.add(dWingL);
    const dWingR = dWingL.clone();
    dWingR.position.x = 1.55;
    dragonPerch.add(dWingR);
    scene.add(dragonPerch);

    // FLOOR 1 PROPS: Round War Table (Clickable Atlas!), Golden Throne, Treasury Chest & Coin Piles, Armory
    const tGroup = new THREE.Group();
    tGroup.position.copy(TABLE_CENTER);
    const tPed = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 1.05, 16), darkStoneMat);
    tPed.position.y = 0.525;
    tGroup.add(tPed);
    const tTop = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.25, 0.22, 32), woodMat);
    tTop.position.y = 1.12;
    tTop.castShadow = true;
    tTop.layers.enable(1);
    tTop.userData = { stationId: 'kingdom_map' };
    tGroup.add(tTop);
    const tMap = new THREE.Mesh(
      new THREE.CylinderGeometry(2.08, 2.08, 0.03, 32),
      new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.55 }),
    );
    tMap.position.y = 1.24;
    tMap.layers.enable(1);
    tMap.userData = { stationId: 'kingdom_map' };
    tGroup.add(tMap);
    scene.add(tGroup);

    // Golden Throne
    const tDais = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.4, 3.6), darkStoneMat);
    tDais.position.set(0, 0.2, -9.2);
    scene.add(tDais);
    const tSeat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.78, 1.3), goldMat);
    tSeat.position.set(0, 0.79, -9.2);
    scene.add(tSeat);
    const tBack = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.1, 0.32), goldMat);
    tBack.position.set(0, 1.95, -9.75);
    scene.add(tBack);

    // Royal Treasury Vault Chest (Vault Math Mini-Game!) + Dynamic Gold Piles
    const vaultChest = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 1.1), woodMat);
    vaultChest.position.set(12.2, 0.575, -3.2);
    vaultChest.castShadow = true;
    vaultChest.layers.enable(1);
    vaultChest.userData = { stationId: 'vault' };
    scene.add(vaultChest);
    const vaultTrim = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.2, 1.16), goldMat);
    vaultTrim.position.set(12.2, 0.95, -3.2);
    vaultTrim.layers.enable(1);
    vaultTrim.userData = { stationId: 'vault' };
    scene.add(vaultTrim);

    const coinPiles: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const pile = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.8 + i * 0.22, 12), goldMat);
      pile.position.set(13.6 + (i % 2) * 1.3, 0.4, -0.5 + Math.floor(i / 2) * 1.4);
      scene.add(pile);
      coinPiles.push(pile);
    }

    // Courtyard Fountain & Grounded Shield Target Rack (Reflex Game!)
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.7, 24), marbleMat);
    fBase.position.set(0, 0.35, 17.5);
    scene.add(fBase);
    const fWater = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.45, 0.08, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1 }),
    );
    fWater.position.set(0, 0.68, 17.5);
    scene.add(fWater);

    const dummyPost = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.2, 8), woodMat);
    dummyPost.position.set(8.8, 1.1, 18.2);
    dummyPost.layers.enable(1);
    dummyPost.userData = { stationId: 'dummy' };
    scene.add(dummyPost);
    const targetShield = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 16), goldMat);
    targetShield.rotation.x = Math.PI / 2;
    targetShield.position.set(8.8, 1.55, 18.42);
    targetShield.layers.enable(1);
    targetShield.userData = { stationId: 'dummy' };
    scene.add(targetShield);

    // =========================================================================
    // CARVED STONE DRAGON CAVE (East Cliffside — Sealed Realms 1–2, Opens Realm 3!)
    // =========================================================================
    const dragonCaveGrp = new THREE.Group();
    dragonCaveGrp.position.set(27.5, 0, 17.5);
    dragonCaveGrp.rotation.y = -Math.PI / 2.2;
    const caveRockMat = new THREE.MeshStandardMaterial({ color: 0x4e555e, roughness: 0.94 });
    const caveMound = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8, 1), caveRockMat);
    caveMound.scale.set(1.25, 0.92, 0.95);
    caveMound.position.set(0, 2.8, -1.6);
    caveMound.castShadow = true;
    dragonCaveGrp.add(caveMound);
    for (const [bx, by, bz, br] of [[-5.0, 1.4, 1.2, 2.4], [5.0, 1.6, 1.0, 2.5], [0, 6.2, -1.2, 2.6]]) {
      const bld = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 0), caveRockMat);
      bld.position.set(bx, by, bz);
      dragonCaveGrp.add(bld);
    }
    const caveInterior = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 16),
      new THREE.MeshBasicMaterial({ color: 0x0b080a }),
    );
    caveInterior.position.set(0, 2.35, 3.05);
    caveInterior.layers.enable(1);
    caveInterior.userData = { isDragon: true };
    dragonCaveGrp.add(caveInterior);
    const caveArch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.55, 10, 22, Math.PI), darkStoneMat);
    caveArch.position.set(0, 2.35, 3.15);
    dragonCaveGrp.add(caveArch);

    // Glowing amber ember ring visible once Dragon Cave opens in Realm 3!
    const caveGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.14, 8, 22, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
    );
    caveGlowRing.position.set(0, 2.35, 3.08);
    dragonCaveGrp.add(caveGlowRing);

    // Heavy iron bars sealing the cave during Realms 1–2!
    const caveGateBars = new THREE.Group();
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.85 });
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 6), ironMat);
      bar.position.set(i * 0.72, 2.3, 3.28);
      bar.layers.enable(1);
      bar.userData = { isDragon: true };
      caveGateBars.add(bar);
    }
    const lockBeam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 0.2), ironMat);
    lockBeam.position.set(0, 2.2, 3.35);
    caveGateBars.add(lockBeam);
    dragonCaveGrp.add(caveGateBars);

    // Resting Royal Dragon greeting players right at the cave mouth when unlocked!
    const caveDragon = new THREE.Group();
    caveDragon.position.set(0, 0.15, 3.9);
    const cdBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.58, 1.8, 8, 10), new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.34, metalness: 0.3 }));
    cdBody.rotation.x = Math.PI / 2;
    cdBody.position.y = 1.05;
    cdBody.layers.enable(1);
    cdBody.userData = { isDragon: true };
    caveDragon.add(cdBody);
    const cdHead = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.56, 1.1), new THREE.MeshStandardMaterial({ color: 0x166534 }));
    cdHead.position.set(0, 1.75, 1.45);
    cdHead.layers.enable(1);
    cdHead.userData = { isDragon: true };
    caveDragon.add(cdHead);
    for (const ex of [-0.22, 0.22]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      eye.position.set(ex, 1.82, 1.98);
      caveDragon.add(eye);
    }
    const cdWingL = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 1.25), new THREE.MeshStandardMaterial({ color: 0x0f2e24 }));
    cdWingL.position.set(-1.6, 1.5, 0.0);
    cdWingL.layers.enable(1);
    cdWingL.userData = { isDragon: true };
    caveDragon.add(cdWingL);
    const cdWingR = cdWingL.clone();
    cdWingR.position.x = 1.6;
    caveDragon.add(cdWingR);
    dragonCaveGrp.add(caveDragon);
    scene.add(dragonCaveGrp);

    // =========================================================================
    // SINGLE RICHLY DEVELOPED TOWN: OAKHAVEN (Detailed Houses, Clickable Doors,
    // Glowing Windows, Chimneys, Crystal Ponds, Articulated Horses!)
    // =========================================================================
    const houseGroups: { grp: THREE.Group; roofMat: THREE.MeshStandardMaterial; upperFloor: THREE.Mesh; minTier: number }[] = [];
    const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe094 });
    const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x3a2617, roughness: 0.7 });
    const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.65 });

    TOWN_HOUSES_DATA.forEach((cfg) => {
      const grp = new THREE.Group();
      grp.position.set(cfg.x, 0, cfg.z);
      grp.rotation.y = cfg.rot;

      // Stone foundation plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.35, 4.15), darkStoneMat);
      plinth.position.y = 0.17;
      grp.add(plinth);

      // Plaster & timber house body with unique cozy color
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 2.85, 3.8),
        new THREE.MeshStandardMaterial({ color: cfg.wallHex, roughness: 0.82 }),
      );
      body.position.y = 1.7;
      body.castShadow = true;
      body.receiveShadow = true;
      body.layers.enable(1);
      body.userData = { houseId: cfg.id };
      grp.add(body);

      // Recessed Timber Front Door (clickable to enter detailed interior!)
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.88, 0.14), winFrameMat);
      doorFrame.position.set(0, 1.12, 1.9);
      grp.add(doorFrame);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.74, 0.18), doorWoodMat);
      door.position.set(0, 1.06, 1.93);
      door.layers.enable(1);
      door.userData = { houseId: cfg.id };
      grp.add(door);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), goldMat);
      knob.position.set(0.3, 1.02, 2.04);
      grp.add(knob);

      // Framed Glowing Windows with mullions (front & side!)
      for (const wx of [-1.42, 1.42]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.94, 0.12), winFrameMat);
        frame.position.set(wx, 1.85, 1.91);
        grp.add(frame);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.78), windowGlowMat);
        win.position.set(wx, 1.85, 1.98);
        grp.add(win);
      }
      for (const side of [-1, 1]) {
        const sWin = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), windowGlowMat);
        sWin.position.set(side * 2.22, 1.85, 0);
        sWin.rotation.y = side * (Math.PI / 2);
        grp.add(sWin);
      }

      // Upper story (unlocks Tier 3+)
      const upperFloor = new THREE.Mesh(
        new THREE.BoxGeometry(4.65, 2.55, 4.05),
        new THREE.MeshStandardMaterial({ color: cfg.wallHex, roughness: 0.75 }),
      );
      upperFloor.position.y = 4.35;
      grp.add(upperFloor);

      // Pitched Roof + Stone Chimney!
      const roofMat = new THREE.MeshStandardMaterial({ color: cfg.roofHex, roughness: 0.62 });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.85, 2.85, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.45;
      roof.castShadow = true;
      roof.name = 'houseRoof';
      grp.add(roof);

      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.1, 0.68), darkStoneMat);
      chimney.position.set(1.15, 5.1, -0.85);
      chimney.name = 'houseChimney';
      grp.add(chimney);

      scene.add(grp);
      houseGroups.push({ grp, roofMat, upperFloor, minTier: cfg.minTier });
    });

    // Two Sparkling Crystal Ponds with Stone Edging & Green Lily Pads!
    const pondWaterMat = new THREE.MeshStandardMaterial({ color: 0x228be6, roughness: 0.12, metalness: 0.32 });
    const lilyMat = new THREE.MeshStandardMaterial({ color: 0x2f9e44, roughness: 0.7 });
    [
      { x: -25.5, z: 37.5, r: 5.4 },
      { x: 26.8, z: 46.5, r: 4.8 },
    ].forEach((pd) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(pd.r, 0.45, 8, 24), stoneMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(pd.x, 0.08, pd.z);
      scene.add(rim);
      const water = new THREE.Mesh(new THREE.CircleGeometry(pd.r, 24), pondWaterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(pd.x, 0.04, pd.z);
      scene.add(water);
      for (let i = 0; i < 4; i++) {
        const ang = i * 1.55 + 0.4;
        const pad = new THREE.Mesh(new THREE.CircleGeometry(0.65, 10), lilyMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(pd.x + Math.cos(ang) * (pd.r * 0.48), 0.08, pd.z + Math.sin(ang) * (pd.r * 0.48));
        scene.add(pad);
      }
    });

    // Articulated 3D Horses beside Wooden Hitching Posts!
    const horses: { neckGrp: THREE.Group; tail: THREE.Mesh; phase: number }[] = [];
    const horseSpecs = [
      { x: 14.5, z: 31.8, rot: -0.6, coat: 0x7c4a26 },
      { x: 19.2, z: 32.2, rot: -1.1, coat: 0xe5e0d8 },
      { x: -21.0, z: 31.5, rot: 0.7, coat: 0x3b2c26 },
    ];
    horseSpecs.forEach((hs, idx) => {
      const hg = new THREE.Group();
      hg.position.set(hs.x, 0, hs.z);
      hg.rotation.y = hs.rot;
      const coatMat = new THREE.MeshStandardMaterial({ color: hs.coat, roughness: 0.72 });
      const maneMat = new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.9 });
      const hBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 2.0), coatMat);
      hBody.position.set(0, 1.3, 0);
      hBody.castShadow = true;
      hg.add(hBody);
      for (const [lx, lz] of [[-0.32, 0.7], [0.32, 0.7], [-0.32, -0.7], [0.32, -0.7]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 1.0, 6), coatMat);
        leg.position.set(lx, 0.5, lz);
        hg.add(leg);
      }
      const neckGrp = new THREE.Group();
      neckGrp.position.set(0, 1.55, 0.82);
      const hNeck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.95, 0.52), coatMat);
      hNeck.position.set(0, 0.36, 0.14);
      hNeck.rotation.x = 0.42;
      neckGrp.add(hNeck);
      const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.88), coatMat);
      hHead.position.set(0, 0.78, 0.52);
      neckGrp.add(hHead);
      const hMane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.18), maneMat);
      hMane.position.set(0, 0.45, -0.1);
      hMane.rotation.x = 0.42;
      neckGrp.add(hMane);
      hg.add(neckGrp);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.85, 6), maneMat);
      tail.position.set(0, 1.08, -1.08);
      tail.rotation.x = -0.35;
      hg.add(tail);
      scene.add(hg);
      horses.push({ neckGrp, tail, phase: idx * 2.1 });
    });

    // Windmill
    const millTower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 7.6, 10), new THREE.MeshStandardMaterial({ color: 0xd9cbb5, roughness: 0.8 }));
    millTower.position.set(-14.5, 3.8, 42.5);
    scene.add(millTower);
    const sailsPivot = new THREE.Group();
    sailsPivot.position.set(-14.5, 6.6, 44.15);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.1, 0.08), new THREE.MeshStandardMaterial({ color: 0xf4ead2 }));
      blade.position.y = 2.0;
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      arm.add(blade);
      sailsPivot.add(arm);
    }
    scene.add(sailsPivot);

    // Market Stalls + Wooden Town Benches (for Sitting Villagers!)
    [
      { x: -6.2, z: 37.5, tex: redAwningTex },
      { x: 6.2, z: 37.5, tex: blueAwningTex },
    ].forEach((st) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 1.5), woodMat);
      base.position.set(st.x, 0.45, st.z);
      scene.add(base);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 2.2), new THREE.MeshStandardMaterial({ map: st.tex }));
      awning.position.set(st.x, 2.35, st.z);
      scene.add(awning);
    });
    const benchCoords: [number, number][] = [
      [-3.4, 41.2], [3.4, 41.2], [-3.4, 47.0], [3.4, 47.0],
    ];
    benchCoords.forEach(([bx, bz]) => {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.72), woodMat);
      bench.position.set(bx, 0.21, bz);
      scene.add(bench);
    });

    // Realistic Wooden Quest Signboards for Town Problems (NO floating gems!)
    const problemSigns = new Map<string, THREE.Group>();
    TOWN_PROBLEMS.forEach((prob) => {
      const grp = new THREE.Group();
      grp.position.set(prob.x, 0, prob.z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.2, 6), woodMat);
      post.position.y = 1.1;
      post.layers.enable(1);
      post.userData = { townProblemId: prob.id };
      grp.add(post);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 1.2, 0.16),
        new THREE.MeshBasicMaterial({ map: createNoticeSignTexture(prob.title) }),
      );
      board.position.y = 2.0;
      board.layers.enable(1);
      board.userData = { townProblemId: prob.id };
      grp.add(board);
      scene.add(grp);
      problemSigns.set(prob.id, grp);
    });

    // Living Realistic Villagers: Strolling, SITTING on benches, & PLAYING ball!
    const playBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }),
    );
    playBall.position.set(0, 0.22, 44.5);
    scene.add(playBall);

    const villagers: { grp: THREE.Group; tunicMat: THREE.MeshStandardMaterial; role: 'sit' | 'play' | 'walk'; baseX: number; baseZ: number; phase: number }[] = [];
    for (let i = 0; i < 24; i++) {
      const grp = new THREE.Group();
      const tunicMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 });
      const role: 'sit' | 'play' | 'walk' = i < 4 ? 'sit' : i < 7 ? 'play' : 'walk';
      const bodyH = role === 'sit' ? 0.62 : 0.95;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, bodyH, 10), tunicMat);
      body.position.y = role === 'sit' ? 0.62 : 0.48;
      grp.add(body);
      // Detailed painted smiling villager face!
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 12),
        new THREE.MeshStandardMaterial({ map: faceTextures[i % faceTextures.length], roughness: 0.68 }),
      );
      head.position.y = 1.16;
      head.rotation.y = -Math.PI / 2;
      grp.add(head);

      // Cute royal sun hats on select villagers for charm
      if (i % 3 === 0) {
        const hat = new THREE.Mesh(
          new THREE.ConeGeometry(0.29, 0.24, 8),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x1c6b4a : 0x9b4232, roughness: 0.75 }),
        );
        hat.position.y = 1.42;
        grp.add(hat);
      }

      let bx = ((i % 6) - 2.5) * 4.2;
      let bz = 34 + Math.floor(i / 6) * 5.2;
      if (role === 'sit') {
        [bx, bz] = benchCoords[i % benchCoords.length];
      } else if (role === 'play') {
        const ang = (i - 4) * ((Math.PI * 2) / 3);
        bx = Math.cos(ang) * 2.2;
        bz = 44.5 + Math.sin(ang) * 2.2;
      }
      grp.position.set(bx, 0, bz);
      scene.add(grp);
      villagers.push({ grp, tunicMat, role, baseX: bx, baseZ: bz, phase: i * 1.3 });
    }

    // Capital Landmark (Tier 4/5)
    const capitalLandmark = new THREE.Group();
    capitalLandmark.position.set(0, 0, 58.5);
    const cathBase = new THREE.Mesh(new THREE.BoxGeometry(10.5, 6.2, 5.5), marbleMat);
    cathBase.position.y = 3.1;
    capitalLandmark.add(cathBase);
    const cathSpire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8.8, 8), goldMat);
    cathSpire.position.y = 10.6;
    capitalLandmark.add(cathSpire);
    scene.add(capitalLandmark);

    // Dense Lush Surrounding Forest (150 Pine & Oak Trees framing Castle, Town, Ponds & Cave!)
    const treeCount = 150;
    const trk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 2.3, 7), woodMat, treeCount);
    const lvs = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 5.1, 7), new THREE.MeshStandardMaterial({ color: 0x2a6139, roughness: 0.88 }), treeCount);
    const dm = new THREE.Object3D();
    const treeCol = new THREE.Color();
    let placed = 0;
    for (let i = 0; i < treeCount * 3 && placed < treeCount; i++) {
      const ring = placed % 3;
      const ang = (placed / treeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const radiusX = ring === 0 ? 36 + Math.random() * 8 : ring === 1 ? 47 + Math.random() * 14 : 64 + Math.random() * 24;
      const radiusZ = ring === 0 ? 46 + Math.random() * 8 : ring === 1 ? 58 + Math.random() * 14 : 74 + Math.random() * 22;
      const tx = Math.cos(ang) * radiusX;
      const tz = 24 + Math.sin(ang) * radiusZ;
      if (Math.abs(tx) < 8 && tz > 56) continue;
      if (Math.hypot(tx + 25.5, tz - 37.5) < 7.5) continue;
      if (Math.hypot(tx - 26.8, tz - 46.5) < 7.0) continue;
      if (Math.hypot(tx - 27.5, tz - 17.5) < 9.5) continue;
      const sc = 0.85 + Math.random() * 0.65;
      dm.position.set(tx, 1.15 * sc, tz);
      dm.scale.setScalar(sc);
      dm.updateMatrix();
      trk.setMatrixAt(placed, dm.matrix);
      dm.position.set(tx, 4.15 * sc, tz);
      dm.updateMatrix();
      lvs.setMatrixAt(placed, dm.matrix);
      treeCol.setHSL(0.32 + (Math.random() - 0.5) * 0.06, 0.42, 0.24 + (Math.random() - 0.5) * 0.08);
      lvs.setColorAt(placed, treeCol);
      placed++;
    }
    trk.count = placed;
    lvs.count = placed;
    if (lvs.instanceColor) lvs.instanceColor.needsUpdate = true;
    scene.add(trk, lvs);

    // =========================================================================
    // 6 LIVING CHESS HEROES + DETECTIVE-ONLY CLUE GEMS
    // =========================================================================
    const playerMats = createPieceMaterialSet(colorTheme, true);
    const enemyMats = createPieceMaterialSet(colorTheme, false);

    const heroGroups = new Map<HeroPieceRole, THREE.Group>();
    const heroPos = new Map<HeroPieceRole, THREE.Vector3>();
    const heroRotY = new Map<HeroPieceRole, number>();
    const heroWalkTarget = new Map<HeroPieceRole, THREE.Vector3 | null>();
    const heroRings = new Map<HeroPieceRole, THREE.Mesh>();

    HERO_ROLES.forEach((role) => {
      const grp = buildChessPiece3D(role, 'w', playerMats, shadowTex);
      grp.scale.setScalar(role === 'k' ? 1.24 : role === 'q' ? 1.18 : 1.12);
      const spot = propsRef.current.castleMode === 'council' ? HERO_COUNCIL_SPOTS[role] : HERO_LIVING_SPOTS[role];
      grp.position.set(spot.x, 0, spot.z);
      heroPos.set(role, new THREE.Vector3(spot.x, 0, spot.z));
      heroRotY.set(role, spot.rotY);
      heroWalkTarget.set(role, null);
      grp.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.layers.enable(1);
          child.userData.heroRole = role;
        }
      });
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.58, 0.055, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.06;
      grp.add(ring);
      heroRings.set(role, ring);
      scene.add(grp);
      heroGroups.set(role, grp);
    });

    // ONLY Detective Mystery Clues use glowing gems!
    const clueMeshes = new Map<string, THREE.Mesh>();
    CASTLE_EPISODES.detective.clues?.forEach((c) => {
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.4, 0),
        new THREE.MeshStandardMaterial({ color: c.color, emissive: c.color, emissiveIntensity: 0.95 }),
      );
      gem.position.set(c.x, 0.95, c.z);
      gem.layers.enable(1);
      gem.userData = { clueId: c.id };
      scene.add(gem);
      clueMeshes.set(c.id, gem);
    });

    const spyGroup = buildChessPiece3D('b', 'b', enemyMats, shadowTex);
    spyGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.layers.enable(1);
        c.userData = { isSpy: true };
      }
    });
    spyGroup.visible = false;
    scene.add(spyGroup);

    const cageGroup = new THREE.Group();
    cageGroup.position.set(0, 0, 24.4);
    const barMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.85 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 8), barMat);
      bar.position.set(Math.cos(a) * 1.15, 1.35, Math.sin(a) * 1.15);
      cageGroup.add(bar);
    }
    cageGroup.visible = false;
    scene.add(cageGroup);

    // Sync world visuals cleanly
    const syncWorldVisuals = () => {
      const p = propsRef.current;
      const tier = p.townTier.tier;
      const roofCol = new THREE.Color(tier >= 4 ? p.townTier.roofColor : p.activeTown.roofHex);
      const tunicCol = new THREE.Color(p.activeTown.bannerHex);

      houseGroups.forEach((h) => {
        h.grp.visible = tier >= h.minTier;
        h.upperFloor.visible = tier >= 3;
        if (tier >= 4) h.roofMat.color.copy(roofCol);
        const roofMesh = h.grp.getObjectByName('houseRoof');
        if (roofMesh) roofMesh.position.y = tier >= 3 ? 6.8 : 4.4;
        const chim = h.grp.getObjectByName('houseChimney');
        if (chim) chim.position.y = tier >= 3 ? 7.4 : 5.1;
      });
      capitalLandmark.visible = tier >= 4;
      cathSpire.visible = tier >= 5;
      dragonPerch.visible = p.dragonUnlocked;
      caveGateBars.visible = !p.dragonUnlocked;
      caveGlowRing.visible = p.dragonUnlocked;
      caveDragon.visible = p.dragonUnlocked;

      villagers.forEach((v, i) => {
        v.grp.visible = i < p.townTier.villagerCount;
        v.tunicMat.color.copy(tunicCol);
      });

      const goldScale = Math.min(2.4, Math.max(0.25, p.goldAmount / 240));
      coinPiles.forEach((pile, idx) => {
        pile.visible = p.goldAmount >= idx * 45;
        pile.scale.set(1, goldScale, 1);
      });

      problemSigns.forEach((grp, id) => {
        grp.visible = !p.fixedTownProblems.includes(id);
      });

      const showDet = p.episodeId === 'detective' && !p.episodeResolved && p.castleMode === 'living';
      clueMeshes.forEach((m, id) => (m.visible = showDet && !p.foundClues.includes(id)));
      const showDetSpy = showDet && p.foundClues.length >= 3;
      const showStealth = p.episodeId === 'spy' && !p.episodeResolved && p.castleMode === 'living';
      spyGroup.visible = showDetSpy || showStealth;
      if (showDetSpy) spyGroup.position.set(-7.6, 0, 15.5);
      else if (showStealth) spyGroup.position.set(1.8, 0, 13.8);

      cageGroup.visible = p.episodeId === 'rescue' && !p.episodeResolved && p.castleMode === 'living';
    };
    syncWorldRef.current = syncWorldVisuals;
    syncWorldVisuals();

    // GTA 5 Sky-Cam Switching
    const _v = new THREE.Vector3();
    const _v2 = new THREE.Vector3();
    const _proj = new THREE.Vector3();
    let lastZoneLabel = 'Floor 1 · Grand Throne Hall';

    const launchSkyCam = (toCamPos: THREE.Vector3, toTarget: THREE.Vector3) => {
      skySwitchRef.current = {
        phase: 'sky_up',
        t: 0,
        fromCamPos: camera.position.clone(),
        fromTarget: controls.target.clone(),
        toCamPos: toCamPos.clone(),
        toTarget: toTarget.clone(),
      };
      propsRef.current.onSwitchWhoosh?.();
    };

    triggerHeroSkyRef.current = (toRole) => {
      const dest = heroPos.get(toRole) || new THREE.Vector3();
      launchSkyCam(new THREE.Vector3(dest.x + 5.5, dest.y + 7.2, dest.z + 10.5), new THREE.Vector3(dest.x, dest.y + 1.4, dest.z));
    };

    triggerZoneSkyRef.current = (zoneId) => {
      const z = CASTLE_ZONES.find((item) => item.id === zoneId);
      if (!z) return;
      const hp = heroPos.get(propsRef.current.controlledHero)!;
      hp.set(z.walkPos[0], z.walkPos[1], z.walkPos[2]);
      heroWalkTarget.set(propsRef.current.controlledHero, null);
      propsRef.current.onZoneLabelChange?.(z.label);
      launchSkyCam(new THREE.Vector3(...z.camPos), new THREE.Vector3(...z.target));
    };

    snapModeCamRef.current = (mode) => {
      if (mode === 'council') launchSkyCam(new THREE.Vector3(0, 9.2, 8.6), new THREE.Vector3(0, 1.35, -1.5));
      else {
        const hp = heroPos.get(propsRef.current.controlledHero) || new THREE.Vector3();
        launchSkyCam(new THREE.Vector3(hp.x + 6, hp.y + 8.5, hp.z + 12), new THREE.Vector3(hp.x, hp.y + 1.4, hp.z));
      }
    };

    // Controls
    const keys = new Set<string>();
    const onKD = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keys.add(k);
        heroWalkTarget.set(propsRef.current.controlledHero, null);
      }
    };
    const onKU = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);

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
      for (const hit of hits) {
        const obj = hit.object;
        if (!obj.visible) continue;
        if (obj.userData.isDragon) {
          propsRef.current.onDragonClick?.();
          return;
        }
        if (obj.userData.puzzleRole) {
          propsRef.current.onPuzzlePaintingClick?.(obj.userData.puzzleRole as HeroPieceRole);
          return;
        }
        if (obj.userData.historyRole) {
          propsRef.current.onHistoryPortraitClick?.(obj.userData.historyRole as HeroPieceRole);
          return;
        }
        if (obj.userData.stationId) {
          propsRef.current.onStationClick?.(obj.userData.stationId as MiniGameId);
          return;
        }
        if (obj.userData.houseId) {
          propsRef.current.onHouseClick?.(obj.userData.houseId as string);
          return;
        }
        if (obj.userData.townProblemId) {
          propsRef.current.onTownProblemClick?.(obj.userData.townProblemId as string);
          return;
        }
        if (obj.userData.isSpy) {
          propsRef.current.onSpyClick?.();
          return;
        }
        if (obj.userData.clueId) {
          propsRef.current.onClueClick?.(obj.userData.clueId);
          return;
        }
        if (obj.userData.heroRole) {
          propsRef.current.onHeroClick(obj.userData.heroRole as HeroPieceRole);
          return;
        }
        if (obj.userData.walkGround && propsRef.current.castleMode === 'living') {
          const wy = hit.point.y > 12 ? 13.8 : hit.point.y > 7.5 ? 9.2 : hit.point.y > 3.0 ? 4.6 : 0;
          const dest = new THREE.Vector3(hit.point.x, wy, hit.point.z);
          clampHeroToWorld(dest);
          heroWalkTarget.set(propsRef.current.controlledHero, dest);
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
    let rafId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const p = propsRef.current;

      bannerMeshes.forEach((b, i) => (b.rotation.y = Math.sin(elapsed * 2.5 + i) * 0.16));
      if (p.fixedTownProblems.includes('broken_mill') || p.townTier.tier >= 2) {
        sailsPivot.rotation.z -= dt * 0.9;
      }
      if (dragonPerch.visible) {
        const wingFlap = Math.sin(elapsed * 2.2) * 0.15;
        dWingL.rotation.z = wingFlap;
        dWingR.rotation.z = -wingFlap;
      }
      if (caveDragon.visible) {
        const cFlap = Math.sin(elapsed * 1.9 + 0.5) * 0.12;
        cdWingL.rotation.z = cFlap;
        cdWingR.rotation.z = -cFlap;
        cdHead.position.y = 1.75 + Math.sin(elapsed * 1.6) * 0.08;
      }
      horses.forEach((hs) => {
        hs.neckGrp.rotation.x = Math.sin(elapsed * 1.1 + hs.phase) * 0.12;
        hs.tail.rotation.z = Math.sin(elapsed * 2.4 + hs.phase) * 0.22;
      });

      // Playing villagers toss ball smoothly between each other!
      playBall.position.set(
        Math.cos(elapsed * 2.1) * 1.4,
        0.22 + Math.abs(Math.sin(elapsed * 4.2)) * 0.85,
        44.5 + Math.sin(elapsed * 2.1) * 1.4,
      );

      villagers.forEach((v) => {
        if (!v.grp.visible) return;
        if (v.role === 'sit') {
          v.grp.position.set(v.baseX, 0, v.baseZ);
          v.grp.rotation.y = Math.sin(elapsed * 0.4 + v.phase) * 0.18;
        } else if (v.role === 'play') {
          const hop = Math.abs(Math.sin(elapsed * 5.2 + v.phase)) * 0.22;
          v.grp.position.set(v.baseX, hop, v.baseZ);
          v.grp.lookAt(playBall.position.x, 0, playBall.position.z);
        } else {
          const dx = Math.sin(elapsed * 0.55 + v.phase) * 3.8;
          v.grp.position.set(v.baseX + dx, Math.abs(Math.sin(elapsed * 5 + v.phase)) * 0.06, v.baseZ);
        }
      });

      clueMeshes.forEach((m) => {
        if (m.visible) m.rotation.y = elapsed * 2.2;
      });
      if (spyGroup.visible && p.episodeId === 'spy' && !p.episodeResolved) {
        spyGroup.position.z = Math.max(-0.4, spyGroup.position.z - dt * 1.15);
        spyGroup.position.x = Math.sin(elapsed * 1.6) * 2.5;
        if (spyGroup.position.z <= -0.1) {
          spyGroup.position.z = 13.8;
          p.onSpyReachedTable?.();
        }
      }

      // Movement
      if (p.castleMode === 'living') {
        const ctrl = p.controlledHero;
        const hp = heroPos.get(ctrl)!;
        let mx = 0;
        let mz = 0;
        if (keys.has('w') || keys.has('arrowup')) mz -= 1;
        if (keys.has('s') || keys.has('arrowdown')) mz += 1;
        if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
        if (keys.has('d') || keys.has('arrowright')) mx += 1;
        if (mx !== 0 || mz !== 0) {
          camera.getWorldDirection(_v);
          _v.y = 0;
          if (_v.lengthSq() > 0.001) _v.normalize();
          _v2.crossVectors(_v, THREE.Object3D.DEFAULT_UP).normalize();
          const speed = 9.5;
          const dx = (_v.x * -mz + _v2.x * mx) * speed * dt;
          const dz = (_v.z * -mz + _v2.z * mx) * speed * dt;
          hp.x += dx;
          hp.z += dz;
          clampHeroToWorld(hp);
          heroRotY.set(ctrl, Math.atan2(dx, dz));
          controls.target.x += dx * 0.72;
          controls.target.z += dz * 0.72;
          camera.position.x += dx * 0.72;
          camera.position.z += dz * 0.72;
        } else {
          const wt = heroWalkTarget.get(ctrl);
          if (wt) {
            const dx = wt.x - hp.x;
            const dz = wt.z - hp.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.2) heroWalkTarget.set(ctrl, null);
            else {
              const step = Math.min(dist, 9.0 * dt);
              hp.x += (dx / dist) * step;
              hp.z += (dz / dist) * step;
              hp.y += (wt.y - hp.y) * Math.min(1, dt * 6);
              clampHeroToWorld(hp);
              heroRotY.set(ctrl, Math.atan2(dx, dz));
            }
          }
        }

        let lbl = 'Floor 1 · Grand Throne Hall';
        if (hp.y > 12) lbl = 'Floor 4 · Dragon Roost & Observatory';
        else if (hp.y > 7.5) lbl = 'Floor 3 · Hall of Hero Histories';
        else if (hp.y > 3.0) lbl = 'Floor 2 · Puzzle Painting Gallery';
        else if (hp.z > 29.5) lbl = `${p.activeTown.name} · Tier ${p.townTier.tier}`;
        else if (hp.z > 10.2) lbl = 'Castle Courtyard & Fountain';
        if (lbl !== lastZoneLabel) {
          lastZoneLabel = lbl;
          p.onZoneLabelChange?.(lbl);
        }
      }

      // Position Heroes
      HERO_ROLES.forEach((role, idx) => {
        const grp = heroGroups.get(role)!;
        const hp = heroPos.get(role)!;
        const ring = heroRings.get(role)!;
        if (p.episodeId === 'rescue' && !p.episodeResolved && role === 'q' && p.castleMode === 'living') {
          hp.set(0, 0, 24.4);
        } else if (p.castleMode === 'council') {
          const cs = HERO_COUNCIL_SPOTS[role];
          hp.x += (cs.x - hp.x) * Math.min(1, dt * 4.5);
          hp.z += (cs.z - hp.z) * Math.min(1, dt * 4.5);
          hp.y += (0 - hp.y) * Math.min(1, dt * 4.5);
          heroRotY.set(role, cs.rotY);
        } else if (role !== p.controlledHero) {
          const ls = HERO_LIVING_SPOTS[role];
          hp.x += (ls.x - hp.x) * Math.min(1, dt * 2.2);
          hp.z += (ls.z - hp.z) * Math.min(1, dt * 2.2);
          hp.y += (0 - hp.y) * Math.min(1, dt * 2.2);
          heroRotY.set(role, ls.rotY + Math.sin(elapsed * 0.6 + idx) * 0.12);
        }
        grp.position.set(hp.x, hp.y + Math.sin(elapsed * 2.2 + idx) * 0.03, hp.z);
        grp.rotation.y = heroRotY.get(role) || 0;
        const rMat = ring.material as THREE.MeshBasicMaterial;
        rMat.opacity = role === p.controlledHero ? 0.9 : role === p.activeSpeaker ? 0.65 : 0;
        rMat.color.setHex(role === p.controlledHero ? 0x6ee7b7 : 0xe6cd8d);
      });

      // GTA Sky-Cam Transition
      const sw = skySwitchRef.current;
      if (sw && sw.phase !== 'idle') {
        sw.t += dt;
        if (sw.phase === 'sky_up') {
          const u = Math.min(1, sw.t / 0.32);
          const ease = 1 - Math.pow(1 - u, 3);
          camera.position.lerpVectors(sw.fromCamPos, _v.set(sw.fromTarget.x, 38, sw.fromTarget.z + 10), ease);
          if (u >= 1) {
            sw.phase = 'sky_pan';
            sw.t = 0;
            sw.fromCamPos.copy(camera.position);
            sw.fromTarget.copy(controls.target);
          }
        } else if (sw.phase === 'sky_pan') {
          const u = Math.min(1, sw.t / 0.42);
          const ease = u * u * (3 - 2 * u);
          camera.position.lerpVectors(sw.fromCamPos, _v.set(sw.toTarget.x, 38, sw.toTarget.z + 10), ease);
          controls.target.lerpVectors(sw.fromTarget, sw.toTarget, ease);
          if (u >= 1) {
            sw.phase = 'sky_drop';
            sw.t = 0;
            sw.fromCamPos.copy(camera.position);
            sw.fromTarget.copy(controls.target);
          }
        } else if (sw.phase === 'sky_drop') {
          const u = Math.min(1, sw.t / 0.42);
          const ease = 1 - Math.pow(1 - u, 3);
          camera.position.lerpVectors(sw.fromCamPos, sw.toCamPos, ease);
          controls.target.lerpVectors(sw.fromTarget, sw.toTarget, ease);
          if (u >= 1) skySwitchRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      const bEl = bubbleRef.current;
      if (bEl) {
        const sPos = heroPos.get(p.activeSpeaker);
        if (sPos) {
          _proj.set(sPos.x, sPos.y + 2.85, sPos.z).project(camera);
          if (_proj.z >= -1 && _proj.z <= 1) {
            const cw = renderer.domElement.clientWidth;
            const ch = renderer.domElement.clientHeight;
            const px = Math.min(cw - 140, Math.max(140, (_proj.x * 0.5 + 0.5) * cw));
            const py = Math.min(ch - 140, Math.max(106, (-_proj.y * 0.5 + 0.5) * ch));
            bEl.style.opacity = '1';
            bEl.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
          } else bEl.style.opacity = '0';
        }
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKD);
      window.removeEventListener('keyup', onKU);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      stoneFloorTex.dispose();
      chessFloorTex.dispose();
      chessCourtyardTex.dispose();
      cobbleTex.dispose();
      grassTex.dispose();
      stainedTex.dispose();
      bookTex.dispose();
      mapTex.dispose();
      shadowTex.dispose();
      redAwningTex.dispose();
      blueAwningTex.dispose();
      faceTextures.forEach((t) => t.dispose());
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, [colorTheme, activeTown.id]);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div
        ref={bubbleRef}
        className="pointer-events-none absolute top-0 left-0 z-10 max-w-[260px] transition-opacity duration-150"
        style={{ opacity: 0, willChange: 'transform' }}
      >
        <div className="relative rounded-2xl bg-[#fff8e7] text-[#111827] border-2 border-[#c9a45c] shadow-xl px-3.5 py-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#7c5617]">
            <span>{HERO_NAMES[activeSpeaker].glyph}</span>
            <span>{HERO_NAMES[activeSpeaker].name}</span>
            {speakerBubbleTag && (
              <span className="ml-auto text-[#1c6b4a] font-semibold normal-case">
                {speakerBubbleTag}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-[13px] font-semibold leading-snug text-[#182029] mt-0.5">
            {speakerBubbleText}
          </p>
          <span className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 bg-[#fff8e7] border-r-2 border-b-2 border-[#c9a45c] rotate-45" />
        </div>
      </div>
    </div>
  );
}
