import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  AnimationSpeed,
  BoardCell,
  CameraMode,
  CustomPalette,
  GamePhase,
  MovePreview,
  PlayerId,
  ThemeId,
} from '../game/types';
import { LEFT_MANDARIN, RIGHT_MANDARIN } from '../game/rules';
import { calibrateStoneMaterial, THEMES } from '../themes/themes';
import { createContactShadowTexture, createThemeTextures, type ProceduralTextureSet } from './proceduralTextures';

export interface ProjectedCellCoord {
  index: number;
  x: number;
  y: number;
  visible: boolean;
}

export interface BoardSceneCallbacks {
  onPitHover: (pitIndex: number | null) => void;
  onPitClick: (pitIndex: number) => void;
  onProjectionUpdate: (coords: ProjectedCellCoord[]) => void;
}

interface FlyingStone {
  mesh: THREE.Mesh;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  peakHeight: number;
  elapsed: number;
  duration: number;
  spinAxis: THREE.Vector3;
  onArrive?: () => void;
}

interface ShockwaveEffect {
  mesh: THREE.Mesh;
  elapsed: number;
  duration: number;
  maxScale: number;
}

interface BurstParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  scale: number;
  color: THREE.Color;
}

// Physical board geometry constants (world units)
const PIT_SPACING_X = 1.68;
const ROW_Z = 1.18;
const PIT_HALF_W = 0.68;
const PIT_HALF_D = 0.78;
const MANDARIN_X = 4.95;
const BOARD_THICKNESS = 0.44;
const PIT_FLOOR_Y = 0.08;
const BOARD_TOP_Y = 0.44;

const TRAY_Z_P1 = 3.25;
const TRAY_Z_P2 = -3.25;

// Scratch math objects at module scope (zero GC inside animation loop)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mouse = new THREE.Vector2();

export function getCellWorldCenter(index: number, target = new THREE.Vector3()): THREE.Vector3 {
  if (index === LEFT_MANDARIN) {
    return target.set(-MANDARIN_X, PIT_FLOOR_Y, 0);
  }
  if (index === RIGHT_MANDARIN) {
    return target.set(MANDARIN_X, PIT_FLOOR_Y, 0);
  }
  if (index >= 1 && index <= 5) {
    const col = index - 3; // -2, -1, 0, 1, 2
    return target.set(col * PIT_SPACING_X, PIT_FLOOR_Y, ROW_Z);
  }
  // 7..11: 7 is right (+2), 11 is left (-2)
  const col = 9 - index; // 7 -> +2, 8 -> +1, 9 -> 0, 10 -> -1, 11 -> -2
  return target.set(col * PIT_SPACING_X, PIT_FLOOR_Y, -ROW_Z);
}

/** Deterministic non-overlapping golden-angle spiral offset inside a pit */
function getStoneSlotOffset(
  cellIndex: number,
  slotIndex: number,
  totalInPit: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const isMandarin = cellIndex === LEFT_MANDARIN || cellIndex === RIGHT_MANDARIN;
  const maxRadius = isMandarin ? 0.95 : 0.48;
  const stonesPerLayer = isMandarin ? 10 : 7;
  const layer = Math.floor(slotIndex / stonesPerLayer);
  const idxInLayer = slotIndex % stonesPerLayer;

  // Golden angle distribution prevents overlap naturally
  const goldenAngle = 2.39996323;
  const angle = idxInLayer * goldenAngle + cellIndex * 0.73 + layer * 0.5;
  const normR =
    totalInPit === 1 && !isMandarin
      ? 0
      : Math.sqrt((idxInLayer + 0.5) / Math.min(stonesPerLayer, Math.max(1, totalInPit))) *
        (maxRadius * (layer > 0 ? 0.82 : 0.92));

  let ox = Math.cos(angle) * normR;
  let oz = Math.sin(angle) * normR * (isMandarin ? 1.12 : 1.05);

  // Push dân stones gently outward around the big Mandarin centerpiece if inside Quan pit
  if (isMandarin) {
    const pushDir = cellIndex === LEFT_MANDARIN ? -0.18 : 0.18;
    ox += pushDir;
    const dist = Math.hypot(ox, oz);
    if (dist < 0.55) {
      const k = 0.58 / Math.max(dist, 0.05);
      ox *= k;
      oz *= k;
    }
  }

  const oy = 0.14 + layer * 0.21;
  return out.set(ox, oy, oz);
}

export class BoardScene3D {
  private container: HTMLElement;
  private callbacks: BoardSceneCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private lastRenderTs = 0;

  // Lighting
  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private accentPointLight!: THREE.PointLight;

  // Board & materials
  private boardGroup = new THREE.Group();
  private tableMesh!: THREE.Mesh;
  private boardTopMat!: THREE.MeshStandardMaterial;
  private boardRimMat!: THREE.MeshStandardMaterial;
  private pitFloorMat!: THREE.MeshStandardMaterial;
  private trimMat!: THREE.MeshStandardMaterial;
  private tableMat!: THREE.MeshStandardMaterial;
  private p1TerritoryMat!: THREE.MeshStandardMaterial;
  private p2TerritoryMat!: THREE.MeshStandardMaterial;
  private currentTextures: ProceduralTextureSet | null = null;
  private contactShadowTex: THREE.CanvasTexture;

  // Stone geometries & materials
  private pebbleGeo!: THREE.BufferGeometry;
  private crystalGeo!: THREE.BufferGeometry;
  private stoneMatP1!: THREE.MeshPhysicalMaterial;
  private stoneMatP2!: THREE.MeshPhysicalMaterial;
  private stoneMatNeutral!: THREE.MeshPhysicalMaterial;
  private mandarinMat!: THREE.MeshPhysicalMaterial;
  private mandarinCollarMat!: THREE.MeshStandardMaterial;

  // Dynamic pools
  private staticStonesGroup = new THREE.Group();
  private flyingStonesGroup = new THREE.Group();
  private trayStonesGroup = new THREE.Group();
  private mandarinGroups: Record<number, THREE.Group> = {};
  private flyingStones: FlyingStone[] = [];
  private shockwaves: ShockwaveEffect[] = [];

  // Particle burst pool (zero-GC InstancedMesh)
  private readonly MAX_PARTICLES = 96;
  private particleMesh!: THREE.InstancedMesh;
  private particles: BurstParticle[] = [];

  // Interactive hitboxes & highlight rings
  private hitboxes: THREE.Mesh[] = [];
  private pitHighlightRings: THREE.Mesh[] = [];
  private previewDots: THREE.Mesh[] = [];

  // State mirrors
  private currentTheme: ThemeId = 'heritage-wood';
  private currentPalette: CustomPalette = THEMES['heritage-wood'].defaultPalette;
  private boardCells: BoardCell[] = [];
  private capturedCounts: Record<PlayerId, { stones: number; mandarins: number }> = {
    1: { stones: 0, mandarins: 0 },
    2: { stones: 0, mandarins: 0 },
  };
  private currentPlayer: PlayerId = 1;
  private gamePhase: GamePhase = 'title';
  private cameraMode: CameraMode = 'isometric';
  private hoveredPit: number | null = null;
  private selectedPit: number | null = null;
  private activePreview: MovePreview | null = null;
  private animSpeed: AnimationSpeed = 'normal';

  // Camera transition & dramatic FX state
  private desiredCamPos = new THREE.Vector3(0, 9.6, 10.6);
  private desiredCamTarget = new THREE.Vector3(0, 0.1, 0.25);
  private camTransitionActive = false;
  private trauma = 0;
  private mandarinZoomTimer = 0;
  private mandarinZoomTarget = new THREE.Vector3();
  private titleOrbitAngle = 0;

  // Render loop management (on-demand + paced software WebGL)
  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private disposed = false;
  private lastRaycastTime = 0;
  private resizeObserver: ResizeObserver;
  private lastProjectionTime = 0;

  constructor(container: HTMLElement, callbacks: BoardSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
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

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    this.camera.position.set(0, 9.2, 10.8);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 7.5;
    this.controls.maxDistance = 20;
    this.controls.minPolarAngle = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.43;
    this.controls.target.set(0, 0.15, 0.15);

    this.controls.addEventListener('start', () => {
      this.camTransitionActive = false;
    });
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });

    this.contactShadowTex = createContactShadowTexture();

    this.setupLighting();
    this.setupGeometriesAndMaterials();
    this.buildBoardArchitecture();
    this.buildMandarinPieces();
    this.buildParticlePool();
    this.buildHighlightsAndPreview();
    this.applyTheme(this.currentTheme, this.currentPalette);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.requestRender();
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xffe9cc, 0x2d1c12, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffeed6, 2.3);
    this.keyLight.position.set(6.5, 13.5, 8.2);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 30;
    this.keyLight.shadow.camera.left = -9;
    this.keyLight.shadow.camera.right = 9;
    this.keyLight.shadow.camera.top = 7;
    this.keyLight.shadow.camera.bottom = -7;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xffbe78, 1.0);
    this.rimLight.position.set(-8, 7, -9);
    this.scene.add(this.rimLight);

    // Subtle burst light activated during Ăn Quan
    this.accentPointLight = new THREE.PointLight(0xffcf54, 0, 12);
    this.accentPointLight.position.set(0, 2.2, 0);
    this.scene.add(this.accentPointLight);
  }

  private setupGeometriesAndMaterials(): void {
    // Organic smoothed river pebble geometry (flattened spheroid with subtle sculptural wave)
    const pebble = new THREE.SphereGeometry(0.21, 18, 14);
    pebble.scale(1.12, 0.62, 0.94);
    const pos = pebble.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const organic = 1 + 0.06 * Math.sin(x * 11 + z * 9);
      pos.setXYZ(i, x * organic, y, z * organic);
    }
    pebble.computeVertexNormals();
    this.pebbleGeo = pebble;

    // Faceted crystal gem geometry for Cyberpunk & Crystal look
    const crystal = new THREE.OctahedronGeometry(0.21, 1);
    crystal.scale(1.06, 0.72, 1.06);
    crystal.computeVertexNormals();
    this.crystalGeo = crystal;

    this.boardTopMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.08 });
    this.boardRimMat = new THREE.MeshStandardMaterial({ color: 0x482414, roughness: 0.45, metalness: 0.12 });
    this.pitFloorMat = new THREE.MeshStandardMaterial({ color: 0x3d1e10, roughness: 0.6, metalness: 0.05 });
    this.trimMat = new THREE.MeshStandardMaterial({
      color: 0xd4a656,
      roughness: 0.25,
      metalness: 0.85,
      emissive: new THREE.Color(0x3a2208),
      emissiveIntensity: 0.12,
    });
    this.tableMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.05 });

    this.p1TerritoryMat = new THREE.MeshStandardMaterial({
      color: 0xd6453a,
      roughness: 0.3,
      metalness: 0.35,
      emissive: new THREE.Color(0xd6453a),
      emissiveIntensity: 0.22,
    });
    this.p2TerritoryMat = new THREE.MeshStandardMaterial({
      color: 0x2b8a78,
      roughness: 0.3,
      metalness: 0.35,
      emissive: new THREE.Color(0x2b8a78),
      emissiveIntensity: 0.22,
    });

    this.stoneMatP1 = new THREE.MeshPhysicalMaterial({
      color: 0xd6453a,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    });
    this.stoneMatP2 = new THREE.MeshPhysicalMaterial({
      color: 0x2b8a78,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    });
    this.stoneMatNeutral = new THREE.MeshPhysicalMaterial({
      color: 0xd9cbb8,
      roughness: 0.3,
      metalness: 0.06,
      clearcoat: 0.5,
      clearcoatRoughness: 0.25,
    });
    this.mandarinMat = new THREE.MeshPhysicalMaterial({
      color: 0xe5a93c,
      roughness: 0.18,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: new THREE.Color(0x7a4c08),
      emissiveIntensity: 0.2,
    });
    this.mandarinCollarMat = new THREE.MeshStandardMaterial({
      color: 0xe8c775,
      roughness: 0.22,
      metalness: 0.88,
    });
  }

  /**
   * Builds a multi-part, genuinely carved 3D Ô Ăn Quan board:
   * - Grounded studio tabletop + soft radial contact shadow
   * - Stepped beveled lower base plinth
   * - Extruded upper board deck WITH 12 physical carved cavity holes (10 rounded-rect Dân pits + 2 semicircular Quan bays)
   * - Recessed pit floor deck + raised decorative brass/chalk/neon rim trims
   * - Dedicated Player 1 & Player 2 flanking captured-stone score trays with custom-color inlays
   */
  private buildBoardArchitecture(): void {
    // Grounding tabletop
    const tableGeo = new THREE.PlaneGeometry(75, 75);
    this.tableMesh = new THREE.Mesh(tableGeo, this.tableMat);
    this.tableMesh.rotation.x = -Math.PI / 2;
    this.tableMesh.position.y = -0.34;
    this.tableMesh.receiveShadow = true;
    this.scene.add(this.tableMesh);

    // Contact shadow plane right beneath the board plinth
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(16.4, 9.6),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.31;
    this.scene.add(shadowPlane);

    // Helper for rounded-stadium outer outline (2D shape in XY, rotated onto XZ)
    const createStadiumShape = (rectHalfW: number, halfH: number) => {
      const s = new THREE.Shape();
      s.moveTo(-rectHalfW, -halfH);
      s.lineTo(rectHalfW, -halfH);
      s.absarc(rectHalfW, 0, halfH, -Math.PI / 2, Math.PI / 2, false);
      s.lineTo(-rectHalfW, halfH);
      s.absarc(-rectHalfW, 0, halfH, Math.PI / 2, (Math.PI * 3) / 2, false);
      return s;
    };

    // 1. Stepped lower outer plinth (wider than top deck)
    const plinthShape = createStadiumShape(4.45, 2.62);
    const plinthGeo = new THREE.ExtrudeGeometry(plinthShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.08,
      bevelSegments: 3,
      curveSegments: 32,
    });
    plinthGeo.rotateX(-Math.PI / 2);
    const plinthMesh = new THREE.Mesh(plinthGeo, this.boardRimMat);
    plinthMesh.position.y = -0.26;
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    this.boardGroup.add(plinthMesh);

    // 2. Recessed pit floor slab (visible inside all 12 carved pits)
    const floorShape = createStadiumShape(4.28, 2.38);
    const floorGeo = new THREE.ExtrudeGeometry(floorShape, {
      depth: 0.12,
      bevelEnabled: false,
      curveSegments: 32,
    });
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(floorGeo, this.pitFloorMat);
    floorMesh.position.y = -0.04;
    floorMesh.receiveShadow = true;
    this.boardGroup.add(floorMesh);

    // 3. Carved upper board frame WITH 12 physical pit holes!
    const topShape = createStadiumShape(4.32, 2.44);

    // Helper: add rounded rectangle hole in Shape XY (note: rotateX(-PI/2) maps shape +Y to world -Z!)
    const addRoundedRectHole = (cx: number, cy: number, hw: number, hh: number, r: number) => {
      const p = new THREE.Path();
      p.moveTo(cx - hw + r, cy - hh);
      p.lineTo(cx + hw - r, cy - hh);
      p.quadraticCurveTo(cx + hw, cy - hh, cx + hw, cy - hh + r);
      p.lineTo(cx + hw, cy + hh - r);
      p.quadraticCurveTo(cx + hw, cy + hh, cx + hw - r, cy + hh);
      p.lineTo(cx - hw + r, cy + hh);
      p.quadraticCurveTo(cx - hw, cy + hh, cx - hw, cy + hh - r);
      p.lineTo(cx - hw, cy - hh + r);
      p.quadraticCurveTo(cx - hw, cy - hh, cx - hw + r, cy - hh);
      topShape.holes.push(p);
    };

    // 10 Dân pit holes (5 bottom + 5 top)
    for (let col = -2; col <= 2; col++) {
      const cx = col * PIT_SPACING_X;
      addRoundedRectHole(cx, -ROW_Z, PIT_HALF_W, PIT_HALF_D, 0.2); // world +Z (Player 1)
      addRoundedRectHole(cx, ROW_Z, PIT_HALF_W, PIT_HALF_D, 0.2);  // world -Z (Player 2)
    }

    // Left Mandarin semicircular hole (Quan Trái, X < -4.2)
    const leftHole = new THREE.Path();
    const qStraightX = 4.24;
    const qRadius = 1.92;
    leftHole.moveTo(-qStraightX, -qRadius);
    leftHole.absarc(-qStraightX, 0, qRadius, -Math.PI / 2, Math.PI / 2, true);
    leftHole.lineTo(-qStraightX, -qRadius);
    topShape.holes.push(leftHole);

    // Right Mandarin semicircular hole (Quan Phải, X > +4.2)
    const rightHole = new THREE.Path();
    rightHole.moveTo(qStraightX, qRadius);
    rightHole.absarc(qStraightX, 0, qRadius, Math.PI / 2, -Math.PI / 2, true);
    rightHole.lineTo(qStraightX, qRadius);
    topShape.holes.push(rightHole);

    const carvedDeckGeo = new THREE.ExtrudeGeometry(topShape, {
      depth: BOARD_THICKNESS - 0.1,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 32,
    });
    carvedDeckGeo.rotateX(-Math.PI / 2);
    const carvedDeckMesh = new THREE.Mesh(carvedDeckGeo, this.boardTopMat);
    carvedDeckMesh.position.y = 0.06;
    carvedDeckMesh.castShadow = true;
    carvedDeckMesh.receiveShadow = true;
    this.boardGroup.add(carvedDeckMesh);

    // 4. Decorative inlaid trim rails (outer perimeter rim + divider bars + territory edge strips)
    const outerPoints = createStadiumShape(4.36, 2.48).getPoints(64);
    const outerCurve3D = new THREE.CatmullRomCurve3(
      outerPoints.map((pt) => new THREE.Vector3(pt.x, BOARD_TOP_Y + 0.015, -pt.y)),
      true,
    );
    const outerTrimMesh = new THREE.Mesh(
      new THREE.TubeGeometry(outerCurve3D, 96, 0.036, 8, true),
      this.trimMat,
    );
    this.boardGroup.add(outerTrimMesh);

    // Center longitudinal divider bar between Player 1 & Player 2 rows
    const centerBar = new THREE.Mesh(new THREE.BoxGeometry(8.25, 0.04, 0.08), this.trimMat);
    centerBar.position.set(0, BOARD_TOP_Y + 0.015, 0);
    this.boardGroup.add(centerBar);

    // Vertical column divider bars
    for (let i = 0; i < 6; i++) {
      const x = -4.2 + i * PIT_SPACING_X;
      const len = i === 0 || i === 5 ? 3.92 : 3.92;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.04, len), this.trimMat);
      bar.position.set(x, BOARD_TOP_Y + 0.015, 0);
      this.boardGroup.add(bar);
    }

    // Territory accent bars along South (P1) and North (P2) front edges
    const p1EdgeBar = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.05, 0.11), this.p1TerritoryMat);
    p1EdgeBar.position.set(0, BOARD_TOP_Y + 0.02, 2.26);
    this.boardGroup.add(p1EdgeBar);

    const p2EdgeBar = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.05, 0.11), this.p2TerritoryMat);
    p2EdgeBar.position.set(0, BOARD_TOP_Y + 0.02, -2.26);
    this.boardGroup.add(p2EdgeBar);

    // 5. Flanking carved captured-stone score trays (South = P1, North = P2)
    this.buildScoreTray(TRAY_Z_P1, this.p1TerritoryMat);
    this.buildScoreTray(TRAY_Z_P2, this.p2TerritoryMat);

    // 6. Invisible click/hover hitboxes for all 12 cells (restricted raycasting array!)
    for (let i = 0; i < 12; i++) {
      const center = getCellWorldCenter(i, new THREE.Vector3());
      const isQuan = i === LEFT_MANDARIN || i === RIGHT_MANDARIN;
      const geo = isQuan
        ? new THREE.CylinderGeometry(1.5, 1.5, 0.65, 16)
        : new THREE.BoxGeometry(PIT_HALF_W * 2.05, 0.65, PIT_HALF_D * 2.05);
      const hitMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false }));
      hitMesh.position.set(center.x, 0.34, center.z);
      hitMesh.userData.pitIndex = i;
      this.hitboxes.push(hitMesh);
      this.boardGroup.add(hitMesh);
    }

    this.boardGroup.add(this.staticStonesGroup);
    this.boardGroup.add(this.flyingStonesGroup);
    this.boardGroup.add(this.trayStonesGroup);
    this.scene.add(this.boardGroup);
  }

  private buildScoreTray(zPos: number, accentMat: THREE.MeshStandardMaterial): void {
    const trayGroup = new THREE.Group();
    trayGroup.position.set(0, -0.26, zPos);

    // Outer tray body
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.24, 1.05), this.boardRimMat);
    base.position.y = 0.12;
    base.castShadow = true;
    base.receiveShadow = true;
    trayGroup.add(base);

    // Recessed tray trough floor
    const trough = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.06, 0.72), this.pitFloorMat);
    trough.position.y = 0.22;
    trough.receiveShadow = true;
    trayGroup.add(trough);

    // Player-colored side trim accent
    const frontAccent = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.06, 0.08), accentMat);
    frontAccent.position.set(0, 0.26, zPos > 0 ? 0.48 : -0.48);
    trayGroup.add(frontAccent);

    this.boardGroup.add(trayGroup);
  }

  /**
   * Builds the two sculptural multi-part 3D Quân Quan medallions (4 distinct parts each):
   * cushion base, carved equatorial gold collar, luminous oval relic gem, and lotus finial cap.
   */
  private buildMandarinPieces(): void {
    for (const idx of [LEFT_MANDARIN, RIGHT_MANDARIN]) {
      const group = new THREE.Group();

      // Part 1: Carved pedestal cushion
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.54, 0.14, 24),
        this.mandarinCollarMat,
      );
      base.scale.set(0.88, 1, 1.32);
      base.position.y = 0.07;
      base.castShadow = true;
      group.add(base);

      // Part 2: Primary oval Mandarin gem body
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 18), this.mandarinMat);
      body.scale.set(0.84, 0.72, 1.32);
      body.position.y = 0.34;
      body.castShadow = true;
      group.add(body);

      // Part 3: Equatorial engraved collar ring
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.045, 10, 28),
        this.mandarinCollarMat,
      );
      collar.rotation.x = Math.PI / 2;
      collar.scale.set(0.86, 1.34, 1);
      collar.position.y = 0.32;
      group.add(collar);

      // Part 4: Crown lotus finial on top
      const crown = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        this.mandarinCollarMat,
      );
      crown.scale.set(1.1, 0.75, 1.1);
      crown.position.y = 0.68;
      crown.castShadow = true;
      group.add(crown);

      const center = getCellWorldCenter(idx, new THREE.Vector3());
      group.position.set(center.x, PIT_FLOOR_Y + 0.02, center.z);
      this.mandarinGroups[idx] = group;
      this.boardGroup.add(group);
    }
  }

  private buildParticlePool(): void {
    const geo = new THREE.OctahedronGeometry(0.08, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(geo, mat, this.MAX_PARTICLES);
    this.particleMesh.frustumCulled = false;

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        age: 0,
        life: 1,
        scale: 1,
        color: new THREE.Color(0xffd75e),
      });
      this.particleMesh.setMatrixAt(i, zeroMat);
      this.particleMesh.setColorAt(i, new THREE.Color(0xffd75e));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);
  }

  private buildHighlightsAndPreview(): void {
    for (let i = 0; i < 12; i++) {
      const center = getCellWorldCenter(i, new THREE.Vector3());
      const isQuan = i === LEFT_MANDARIN || i === RIGHT_MANDARIN;
      const ringGeo = isQuan
        ? new THREE.RingGeometry(1.15, 1.32, 32)
        : new THREE.RingGeometry(0.62, 0.72, 4);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffd56b,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      if (!isQuan) {
        ring.rotation.z = Math.PI / 4;
        ring.scale.set(1.18, 1.34, 1);
      }
      ring.position.set(center.x, BOARD_TOP_Y + 0.035, center.z);
      this.pitHighlightRings.push(ring);
      this.boardGroup.add(ring);
    }

    // 12 preview markers (floating luminous discs)
    const dotGeo = new THREE.RingGeometry(0.14, 0.26, 20);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const dot = new THREE.Mesh(dotGeo, mat);
      dot.rotation.x = -Math.PI / 2;
      dot.visible = false;
      this.previewDots.push(dot);
      this.boardGroup.add(dot);
    }
  }

  public applyTheme(themeId: ThemeId, palette: CustomPalette): void {
    this.currentTheme = themeId;
    this.currentPalette = palette;
    const spec = THEMES[themeId];

    // Update scene sky & fog
    const bg = new THREE.Color(spec.bgColor);
    this.scene.background = bg;
    this.scene.fog = new THREE.FogExp2(spec.fogColor, 0.024);

    // Update lighting rig
    this.keyLight.color.set(spec.keyLightColor);
    this.keyLight.intensity = spec.keyLightIntensity;
    this.hemiLight.color.set(spec.hemiSkyColor);
    this.hemiLight.groundColor.set(spec.hemiGroundColor);
    this.hemiLight.intensity = spec.hemiIntensity;
    this.rimLight.color.set(spec.rimLightColor);
    this.rimLight.intensity = spec.rimLightIntensity;

    // Dispose previous procedural textures
    if (this.currentTextures) {
      this.currentTextures.albedo.dispose();
      this.currentTextures.bump.dispose();
      this.currentTextures.tableAlbedo.dispose();
    }
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.currentTextures = createThemeTextures(themeId, maxAniso);

    // Bind textures with white base color (so texture isn't darkened)
    this.boardTopMat.color.set(0xffffff);
    this.boardTopMat.map = this.currentTextures.albedo;
    this.boardTopMat.bumpMap = this.currentTextures.bump;
    this.boardTopMat.bumpScale = themeId === 'terracotta' ? 0.035 : 0.018;
    this.boardTopMat.roughness = spec.boardRoughness;
    this.boardTopMat.metalness = spec.boardMetalness;
    this.boardTopMat.needsUpdate = true;

    this.boardRimMat.color.set(spec.boardRimColor);
    this.boardRimMat.roughness = Math.min(1, spec.boardRoughness + 0.08);
    this.boardRimMat.metalness = spec.boardMetalness;

    this.pitFloorMat.color.set(spec.pitFloorColor);
    this.pitFloorMat.roughness = Math.min(1, spec.boardRoughness + 0.14);

    this.trimMat.color.set(spec.trimColor);
    this.trimMat.emissive.set(spec.trimEmissive);
    this.trimMat.emissiveIntensity = spec.trimEmissiveIntensity;
    this.trimMat.metalness = spec.trimMetalness;
    this.trimMat.roughness = spec.trimRoughness;

    this.tableMat.color.set(0xffffff);
    this.tableMat.map = this.currentTextures.tableAlbedo;
    this.tableMat.needsUpdate = true;

    this.applyPalette(palette);
    this.rebuildStaticStones();
    this.rebuildTrayStones();
    this.requestRender();
  }

  public applyPalette(palette: CustomPalette): void {
    this.currentPalette = palette;
    const spec = THEMES[this.currentTheme];

    const cal1 = calibrateStoneMaterial(palette.p1Color, spec);
    this.stoneMatP1.color.set(palette.p1Color);
    this.stoneMatP1.roughness = cal1.roughness;
    this.stoneMatP1.metalness = cal1.metalness;
    this.stoneMatP1.clearcoat = cal1.clearcoat;
    this.stoneMatP1.clearcoatRoughness = cal1.clearcoatRoughness;
    this.stoneMatP1.emissive.set(palette.p1Color);
    this.stoneMatP1.emissiveIntensity = cal1.emissiveIntensity;

    const cal2 = calibrateStoneMaterial(palette.p2Color, spec);
    this.stoneMatP2.color.set(palette.p2Color);
    this.stoneMatP2.roughness = cal2.roughness;
    this.stoneMatP2.metalness = cal2.metalness;
    this.stoneMatP2.clearcoat = cal2.clearcoat;
    this.stoneMatP2.clearcoatRoughness = cal2.clearcoatRoughness;
    this.stoneMatP2.emissive.set(palette.p2Color);
    this.stoneMatP2.emissiveIntensity = cal2.emissiveIntensity;

    // Neutral mixed stone in Mandarin pits (blends nicely with theme)
    this.stoneMatNeutral.color.set(spec.isDark ? '#e6dccb' : '#4a5d56');
    this.stoneMatNeutral.roughness = cal1.roughness;
    this.stoneMatNeutral.clearcoat = cal1.clearcoat;

    const calM = calibrateStoneMaterial(palette.mandarinColor, spec);
    this.mandarinMat.color.set(palette.mandarinColor);
    this.mandarinMat.roughness = Math.max(0.12, calM.roughness - 0.08);
    this.mandarinMat.metalness = Math.min(0.4, calM.metalness + 0.12);
    this.mandarinMat.clearcoat = 1.0;
    this.mandarinMat.emissive.set(palette.mandarinColor);
    this.mandarinMat.emissiveIntensity = spec.stoneStyle === 'crystal' ? 0.5 : 0.16;

    this.p1TerritoryMat.color.set(palette.p1Color);
    this.p1TerritoryMat.emissive.set(palette.p1Color);
    this.p2TerritoryMat.color.set(palette.p2Color);
    this.p2TerritoryMat.emissive.set(palette.p2Color);

    this.requestRender();
  }

  public setGamePhase(phase: GamePhase): void {
    this.gamePhase = phase;
    this.updateDesiredCamera(this.cameraMode, phase);
    this.requestRender();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.mandarinZoomTimer = 0;
    this.trauma = 0;
    this.updateDesiredCamera(mode, this.gamePhase);
    this.camTransitionActive = true;
    this.requestRender();
  }

  public setAnimationSpeed(speed: AnimationSpeed): void {
    this.animSpeed = speed;
  }

  public clearTransientEffects(): void {
    while (this.flyingStones.length > 0) {
      const fs = this.flyingStones.pop()!;
      this.flyingStonesGroup.remove(fs.mesh);
      if (fs.mesh.geometry !== this.pebbleGeo && fs.mesh.geometry !== this.crystalGeo) {
        fs.mesh.geometry.dispose();
      }
    }
    while (this.shockwaves.length > 0) {
      const sw = this.shockwaves.pop()!;
      this.scene.remove(sw.mesh);
      sw.mesh.geometry.dispose();
      (sw.mesh.material as THREE.Material).dispose();
    }
    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      this.particles[i].active = false;
      this.particleMesh.setMatrixAt(i, zeroMat);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.mandarinZoomTimer = 0;
    this.trauma = 0;
    this.accentPointLight.intensity = 0;
    this.updateDesiredCamera(this.cameraMode, this.gamePhase);
    this.requestRender();
  }

  private getAspectDistanceScale(): number {
    const aspect = this.camera.aspect || 1.6;
    if (aspect >= 1.25) return 1;
    // Scale camera distance smoothly for narrow portrait viewports so the full 13.8-unit wide board stays visible
    return Math.min(2.35, 1.28 / Math.max(aspect, 0.45));
  }

  private updateDesiredCamera(mode: CameraMode, phase: GamePhase): void {
    const scale = this.getAspectDistanceScale();
    this.controls.maxDistance = Math.max(22, 19 * scale);

    if (phase === 'title') {
      this.desiredCamPos.set(2.2 * Math.min(scale, 1.2), 8.6 * scale, 11.4 * scale);
      this.desiredCamTarget.set(0, 0.3, -0.25);
      this.camTransitionActive = true;
      return;
    }
    if (mode === 'topdown') {
      this.desiredCamPos.set(0, 14.4 * scale, 0.8 * scale);
      this.desiredCamTarget.set(0, 0, 0.1);
      this.camTransitionActive = true;
    } else {
      this.desiredCamPos.set(0, 9.6 * scale, 10.2 * scale);
      this.desiredCamTarget.set(0, 0.05, 0.2);
      this.camTransitionActive = true;
    }
  }

  public setBoardState(
    cells: BoardCell[],
    captured: Record<PlayerId, { stones: number; mandarins: number }>,
    currentPlayer: PlayerId,
  ): void {
    this.boardCells = cells.map((c) => ({ ...c }));
    this.capturedCounts = {
      1: { ...captured[1] },
      2: { ...captured[2] },
    };
    this.currentPlayer = currentPlayer;
    this.rebuildStaticStones();
    this.rebuildTrayStones();
    this.updateHighlights();
    this.requestRender();
  }

  public setInteractiveState(
    selectedPit: number | null,
    hoveredPit: number | null,
    preview: MovePreview | null,
  ): void {
    this.selectedPit = selectedPit;
    this.hoveredPit = hoveredPit;
    this.activePreview = preview;
    this.updateHighlights();
    this.requestRender();
  }

  private getStoneGeo(): THREE.BufferGeometry {
    return THEMES[this.currentTheme].stoneStyle === 'crystal' ? this.crystalGeo : this.pebbleGeo;
  }

  private getPitStoneMaterial(pitIndex: number): THREE.MeshPhysicalMaterial {
    if (pitIndex >= 1 && pitIndex <= 5) return this.stoneMatP1;
    if (pitIndex >= 7 && pitIndex <= 11) return this.stoneMatP2;
    return this.stoneMatNeutral;
  }

  private rebuildStaticStones(): void {
    while (this.staticStonesGroup.children.length > 0) {
      this.staticStonesGroup.remove(this.staticStonesGroup.children[0]);
    }

    const geo = this.getStoneGeo();
    const offset = new THREE.Vector3();

    for (const cell of this.boardCells) {
      // Show/hide big sculpted Mandarin piece
      if (cell.isMandarin && this.mandarinGroups[cell.index]) {
        this.mandarinGroups[cell.index].visible = cell.hasMandarin;
      }

      const center = getCellWorldCenter(cell.index, new THREE.Vector3());
      const mat = this.getPitStoneMaterial(cell.index);
      // Cap visible individual 3D pebbles per pit to 26 for pristine visual clarity (exact count always shown on badge)
      const visualCount = Math.min(cell.stones, 26);

      for (let s = 0; s < visualCount; s++) {
        getStoneSlotOffset(cell.index, s, visualCount, offset);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(center.x + offset.x, PIT_FLOOR_Y + offset.y, center.z + offset.z);
        // Subtle organic deterministic rotation & ±10% scale variance
        const seed = cell.index * 31 + s * 17;
        mesh.rotation.set(
          ((seed % 7) - 3) * 0.08,
          (seed * 0.618) % (Math.PI * 2),
          ((seed % 5) - 2) * 0.07,
        );
        const sc = 0.92 + ((seed % 9) / 9) * 0.16;
        mesh.scale.setScalar(sc);
        mesh.castShadow = !this.isSoftwareGl;
        mesh.receiveShadow = true;
        this.staticStonesGroup.add(mesh);
      }
    }
  }

  private rebuildTrayStones(): void {
    while (this.trayStonesGroup.children.length > 0) {
      this.trayStonesGroup.remove(this.trayStonesGroup.children[0]);
    }
    const geo = this.getStoneGeo();

    for (const pid of [1, 2] as PlayerId[]) {
      const zCenter = pid === 1 ? TRAY_Z_P1 : TRAY_Z_P2;
      const mat = pid === 1 ? this.stoneMatP1 : this.stoneMatP2;
      const count = Math.min(this.capturedCounts[pid].stones, 36);

      for (let i = 0; i < count; i++) {
        const col = i % 12;
        const row = Math.floor(i / 12);
        const mesh = new THREE.Mesh(geo, mat);
        const x = -2.45 + col * 0.44 + (row % 2) * 0.12;
        const z = zCenter + (row % 2 === 0 ? -0.14 : 0.14);
        const y = 0.06 + Math.floor(row / 2) * 0.18;
        mesh.position.set(x, y, z);
        mesh.rotation.y = i * 0.7;
        mesh.scale.setScalar(0.84);
        this.trayStonesGroup.add(mesh);
      }

      // Mini Mandarin trophies inside player's tray
      const quanCount = this.capturedCounts[pid].mandarins;
      for (let q = 0; q < quanCount; q++) {
        const trophy = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), this.mandarinMat);
        trophy.scale.set(0.85, 0.72, 1.28);
        trophy.position.set(2.55 - q * 0.65, 0.16, zCenter);
        this.trayStonesGroup.add(trophy);
      }
    }
  }

  private updateHighlights(): void {
    const spec = THEMES[this.currentTheme];
    const activeColor = this.currentPlayer === 1 ? this.currentPalette.p1Color : this.currentPalette.p2Color;

    for (let i = 0; i < 12; i++) {
      const ring = this.pitHighlightRings[i];
      const mat = ring.material as THREE.MeshBasicMaterial;
      const isSelected = this.selectedPit === i;
      const isHovered = this.hoveredPit === i;
      const isCaptureTarget = this.activePreview?.willCaptureIndices.includes(i) ?? false;
      const isLanding = this.activePreview?.landingIndex === i;

      if (isSelected) {
        mat.color.set(activeColor);
        mat.opacity = 0.92;
      } else if (isCaptureTarget) {
        mat.color.set('#fbbf24');
        mat.opacity = 0.92;
      } else if (isLanding) {
        mat.color.set('#38bdf8');
        mat.opacity = 0.78;
      } else if (isHovered) {
        mat.color.set(activeColor);
        mat.opacity = 0.65;
      } else {
        mat.opacity = 0;
      }
    }

    // Update preview breadcrumb trail
    this.previewDots.forEach((dot) => {
      dot.visible = false;
    });
    if (this.activePreview && this.activePreview.pathIndices.length > 0) {
      this.activePreview.pathIndices.forEach((cellIdx, stepNum) => {
        const dot = this.previewDots[stepNum];
        if (!dot) return;
        const pos = getCellWorldCenter(cellIdx, new THREE.Vector3());
        dot.position.set(pos.x, BOARD_TOP_Y + 0.08, pos.z);
        const mat = dot.material as THREE.MeshBasicMaterial;
        mat.color.set(
          stepNum === this.activePreview!.pathIndices.length - 1 ? '#fbbf24' : '#38bdf8',
        );
        mat.opacity = 0.85 - stepNum * 0.04;
        dot.visible = true;
      });
    }
  }

  /** Launches a smooth parabolic 3D stone arc from one pit to another */
  public animateStoneArc(
    fromIndex: number,
    toIndex: number,
    player: PlayerId,
    onArrive?: () => void,
  ): void {
    const startPos = getCellWorldCenter(fromIndex, new THREE.Vector3());
    startPos.y = BOARD_TOP_Y + 0.55;
    const endPos = getCellWorldCenter(toIndex, new THREE.Vector3());
    endPos.y = PIT_FLOOR_Y + 0.2;

    const mat = player === 1 ? this.stoneMatP1 : this.stoneMatP2;
    const mesh = new THREE.Mesh(this.getStoneGeo(), mat);
    mesh.position.copy(startPos);
    mesh.scale.setScalar(1.08);
    this.flyingStonesGroup.add(mesh);

    const speedMult = this.animSpeed === 'slow' ? 1.55 : this.animSpeed === 'fast' ? 0.5 : 1.0;
    const dist = startPos.distanceTo(endPos);

    this.flyingStones.push({
      mesh,
      startPos,
      endPos,
      peakHeight: Math.min(2.2, 1.05 + dist * 0.14),
      elapsed: 0,
      duration: 0.24 * speedMult,
      spinAxis: new THREE.Vector3(Math.random() - 0.5, 1, Math.random() - 0.5).normalize(),
      onArrive,
    });
    this.requestRender();
  }

  /** Launches a dramatic capture cascade from a pit into the player's score tray */
  public triggerCaptureEffect(
    pitIndex: number,
    player: PlayerId,
    stonesCount: number,
    isMandarin: boolean,
    comboCount: number,
  ): void {
    const origin = getCellWorldCenter(pitIndex, new THREE.Vector3());
    const trayZ = player === 1 ? TRAY_Z_P1 : TRAY_Z_P2;
    const mat = isMandarin ? this.mandarinMat : player === 1 ? this.stoneMatP1 : this.stoneMatP2;
    const flyCount = Math.min(Math.max(stonesCount, 1), 8) + (isMandarin ? 1 : 0);

    for (let i = 0; i < flyCount; i++) {
      const isBig = isMandarin && i === 0;
      const mesh = new THREE.Mesh(
        isBig ? new THREE.SphereGeometry(0.32, 16, 12) : this.getStoneGeo(),
        isBig ? this.mandarinMat : mat,
      );
      if (isBig) mesh.scale.set(0.85, 0.72, 1.25);
      const start = origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.25, (Math.random() - 0.5) * 0.5));
      const end = new THREE.Vector3((Math.random() - 0.5) * 4.2, 0.15, trayZ);
      mesh.position.copy(start);
      this.flyingStonesGroup.add(mesh);

      this.flyingStones.push({
        mesh,
        startPos: start,
        endPos: end,
        peakHeight: isBig ? 3.2 : 2.1 + Math.random() * 0.7,
        elapsed: -i * 0.03,
        duration: isBig ? 0.65 : 0.45,
        spinAxis: new THREE.Vector3(1, 0.6, 0.3).normalize(),
      });
    }

    // Expanding luminous shockwave ring
    const ringGeo = new THREE.RingGeometry(0.3, 0.58, 32);
    const ringColor = isMandarin ? '#fbbf24' : comboCount >= 2 ? '#f43f5e' : '#38bdf8';
    const ringMat = new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(origin.x, BOARD_TOP_Y + 0.08, origin.z);
    this.scene.add(ringMesh);
    this.shockwaves.push({
      mesh: ringMesh,
      elapsed: 0,
      duration: isMandarin ? 0.85 : 0.55,
      maxScale: isMandarin ? 5.6 : 3.2 + comboCount * 0.6,
    });

    // Spawn pooled burst particles
    this.spawnParticles(origin, isMandarin ? 32 : 14 + comboCount * 5, ringColor);

    if (isMandarin) {
      this.trauma = Math.min(1, this.trauma + 0.72);
      this.mandarinZoomTimer = 1.25;
      this.mandarinZoomTarget.set(origin.x * 0.42, 0.2, origin.z * 0.2);
      this.accentPointLight.position.set(origin.x, 1.8, origin.z);
      this.accentPointLight.color.set('#ffcf54');
      this.accentPointLight.intensity = 10;
    } else if (comboCount >= 2) {
      this.trauma = Math.min(0.6, this.trauma + 0.36);
    }

    this.requestRender();
  }

  private spawnParticles(origin: THREE.Vector3, count: number, hexColor: string): void {
    let spawned = 0;
    const baseColor = new THREE.Color(hexColor);
    for (let i = 0; i < this.MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.age = 0;
        p.life = 0.55 + Math.random() * 0.45;
        p.scale = 0.75 + Math.random() * 0.85;
        p.pos.set(origin.x, BOARD_TOP_Y + 0.25, origin.z);
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 3.4;
        p.vel.set(Math.cos(angle) * speed, 3.2 + Math.random() * 3.6, Math.sin(angle) * speed);
        p.color.copy(baseColor).offsetHSL((Math.random() - 0.5) * 0.06, 0, (Math.random() - 0.5) * 0.15);
        this.particleMesh.setColorAt(i, p.color);
        spawned++;
      }
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private getHitPit(clientX: number, clientY: number): number | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_mouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitboxes, false);
    if (hits.length > 0) {
      return hits[0].object.userData.pitIndex as number;
    }
    return null;
  }

  private onPointerMove = (e: PointerEvent) => {
    if (this.gamePhase !== 'playing' || e.pointerType === 'touch') return;
    const now = performance.now();
    if (now - this.lastRaycastTime < 36) return;
    this.lastRaycastTime = now;

    const hit = this.getHitPit(e.clientX, e.clientY);
    if (hit !== this.hoveredPit) {
      this.hoveredPit = hit;
      this.renderer.domElement.style.cursor = hit !== null ? 'pointer' : 'grab';
      this.callbacks.onPitHover(hit);
      this.updateHighlights();
      this.requestRender();
    }
  };

  private pointerStart: { id: number; x: number; y: number; pit: number | null } | null = null;
  private onPointerDown = (e: PointerEvent) => {
    if (!e.isPrimary) { this.pointerStart = null; return; }
    if (e.button !== 0 || this.gamePhase !== 'playing') return;
    this.pointerStart = { id: e.pointerId, x: e.clientX, y: e.clientY, pit: this.getHitPit(e.clientX, e.clientY) };
  };
  private onPointerUp = (e: PointerEvent) => {
    const start = this.pointerStart;
    this.pointerStart = null;
    if (!start || start.id !== e.pointerId || start.pit === null || this.gamePhase !== 'playing') return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) return;
    if (this.getHitPit(e.clientX, e.clientY) === start.pit) this.callbacks.onPitClick(start.pit);
  };
  private onPointerCancel = () => { this.pointerStart = null; };

  private handleResize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.mandarinZoomTimer = 0;
    this.updateDesiredCamera(this.cameraMode, this.gamePhase);
    // Reframe smoothly (snap directly if viewport switched between landscape and portrait)
    this.camera.position.copy(this.desiredCamPos);
    this.controls.target.copy(this.desiredCamTarget);
    this.controls.update();
    this.camTransitionActive = false;
    this.requestRender();
  }

  private emitProjections(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const bounds = this.container.getBoundingClientRect();
    const coords: ProjectedCellCoord[] = [];
    for (let i = 0; i < 12; i++) {
      getCellWorldCenter(i, _v3A);
      _v3A.y = BOARD_TOP_Y + 0.16;
      _v3A.project(this.camera);
      const visible = _v3A.z >= -1 && _v3A.z <= 1;
      coords.push({
        index: i,
        x: bounds.left + ((_v3A.x + 1) / 2) * width,
        y: bounds.top + ((-_v3A.y + 1) / 2) * height,
        visible,
      });
    }
    this.callbacks.onProjectionUpdate(coords);
  }

  private hasActiveMotion(): boolean {
    return (
      this.flyingStones.length > 0 ||
      this.shockwaves.length > 0 ||
      this.camTransitionActive ||
      this.trauma > 0.004 ||
      this.mandarinZoomTimer > 0 ||
      this.accentPointLight.intensity > 0.05 ||
      this.particles.some((p) => p.active) ||
      (this.gamePhase === 'title' && !this.isSoftwareGl)
    );
  }

  private stepSimulation(dt: number): void {
    // Gentle turntable orbit on title screen (GPU only; static hero frame on software GL to keep startup crisp)
    if (this.gamePhase === 'title' && !this.isSoftwareGl) {
      this.titleOrbitAngle += dt * 0.18;
      const radius = 11.4;
      this.camera.position.set(
        Math.sin(this.titleOrbitAngle) * 3.4,
        8.6,
        Math.cos(this.titleOrbitAngle) * 0.8 + radius - 0.8,
      );
      this.controls.target.set(0, 0.35, -0.35);
    } else if (this.camTransitionActive) {
      const k = 1 - Math.exp(-6.5 * dt);
      this.camera.position.lerp(this.desiredCamPos, k);
      this.controls.target.lerp(this.desiredCamTarget, k);
      if (
        this.camera.position.distanceTo(this.desiredCamPos) < 0.03 &&
        this.controls.target.distanceTo(this.desiredCamTarget) < 0.03
      ) {
        this.camera.position.copy(this.desiredCamPos);
        this.controls.target.copy(this.desiredCamTarget);
        this.camTransitionActive = false;
      }
    }

    // Dramatic temporary zoom toward captured Mandarin pit
    if (this.mandarinZoomTimer > 0) {
      this.mandarinZoomTimer = Math.max(0, this.mandarinZoomTimer - dt);
      const pull = this.mandarinZoomTimer > 0.45 ? 1 : 0;
      const k = 1 - Math.exp(-5.0 * dt);
      if (pull > 0) {
        _v3B.copy(this.desiredCamPos).multiplyScalar(0.84).add(this.mandarinZoomTarget);
        this.camera.position.lerp(_v3B, k);
        this.controls.target.lerp(this.mandarinZoomTarget, k);
      } else {
        this.camera.position.lerp(this.desiredCamPos, k);
        this.controls.target.lerp(this.desiredCamTarget, k);
      }
      if (this.mandarinZoomTimer === 0) {
        this.camTransitionActive = true;
      }
    }

    // Subtle trauma camera shake
    if (this.trauma > 0.001) {
      const shake = this.trauma * this.trauma * 0.24;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake * 0.6;
      this.trauma = Math.max(0, this.trauma - dt * 1.65);
    }

    // Accent point light fade
    if (this.accentPointLight.intensity > 0.01) {
      this.accentPointLight.intensity = THREE.MathUtils.damp(
        this.accentPointLight.intensity,
        0,
        4.2,
        dt,
      );
    }

    // Advance flying stone parabolic arcs
    for (let i = this.flyingStones.length - 1; i >= 0; i--) {
      const fs = this.flyingStones[i];
      fs.elapsed += dt;
      if (fs.elapsed < 0) continue;
      const t = Math.min(1, fs.elapsed / fs.duration);
      const smooth = t * t * (3 - 2 * t);
      fs.mesh.position.lerpVectors(fs.startPos, fs.endPos, smooth);
      fs.mesh.position.y += Math.sin(t * Math.PI) * fs.peakHeight;
      fs.mesh.rotateOnAxis(fs.spinAxis, dt * 8.5);

      if (t >= 1) {
        this.flyingStonesGroup.remove(fs.mesh);
        if (fs.mesh.geometry !== this.pebbleGeo && fs.mesh.geometry !== this.crystalGeo) {
          fs.mesh.geometry.dispose();
        }
        const cb = fs.onArrive;
        this.flyingStones.splice(i, 1);
        cb?.();
      }
    }

    // Advance shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.elapsed += dt;
      const t = Math.min(1, sw.elapsed / sw.duration);
      const s = 1 + t * (sw.maxScale - 1);
      sw.mesh.scale.setScalar(s);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      if (t >= 1) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      }
    }

    // Advance pooled particles
    let particleDirty = false;
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      particleDirty = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vel.y -= 9.8 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const rem = 1 - p.age / p.life;
      _scale.setScalar(p.scale * rem);
      _quat.setFromAxisAngle(_v3B.set(0, 1, 0), p.age * 5);
      _mat4.compose(p.pos, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
    }
    if (particleDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }

    this.controls.update();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  public requestRender(): void {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;

    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      const now = performance.now();
      const rawDt = this.lastRenderTs > 0 ? (now - this.lastRenderTs) / 1000 : 0.016;
      this.lastRenderTs = now;
      // On GPU clamp to 0.05s; on paced software WebGL allow real wall-clock advancement up to 0.25s so animations never run in slow motion
      const dt = Math.min(Math.max(rawDt, 0.008), this.isSoftwareGl ? 0.25 : 0.05);

      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);

      // Emit projected 2D pit coordinates at most ~20Hz or whenever camera settles
      if (now - this.lastProjectionTime > 40 || !this.hasActiveMotion()) {
        this.lastProjectionTime = now;
        this.emitProjections();
      }

      const done = () => {
        this.renderBusy = false;
        if (this.disposed) return;
        if (this.renderDirty || this.hasActiveMotion()) {
          this.requestRender();
        } else {
          this.lastRenderTs = 0;
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerCancel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    this.controls.dispose();
    if (this.currentTextures) {
      this.currentTextures.albedo.dispose();
      this.currentTextures.bump.dispose();
      this.currentTextures.tableAlbedo.dispose();
    }
    this.contactShadowTex.dispose();
    this.pebbleGeo.dispose();
    this.crystalGeo.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
