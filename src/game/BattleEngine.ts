import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  BattleConfig,
  BattleHUDState,
  BattleMapId,
  BattleResult,
  CameraMode,
  DamageCallout,
  FactionId,
  KillFeedItem,
  OrderGroup,
  OrderType,
  TroopCounts,
  TroopType,
  WeaponSlot,
} from './types';
import { FACTION_INFO, TROOP_INFO, WEAPON_NAMES } from './constants';
import { createGroundTextureSet, createSkyDome } from './textures';
import { getMapPalette, groundHeightAt, PLAYABLE_RADIUS, TERRAIN_SIZE } from './terrain';
import { buildCastleKeep, buildHorseRig, buildSoldierRig, buildTerrainDecorations, HorseRig, initModelTextures, SoldierRig } from './models';
import { audioEngine } from './audio';

// Reusable module-scope math objects (zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();

interface UnitEntity {
  id: number;
  team: 'ally' | 'enemy';
  faction: FactionId;
  type: TroopType;
  isPlayer: boolean;
  isLord?: boolean;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  range: number;
  cooldownDuration: number;
  cooldown: number;
  alive: boolean;
  rig: SoldierRig;
  horseRig?: HorseRig;
  root: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  animPhase: number;
  attackAnim: number; // 0..1 swing arc
  swingDir: number; // -1 or 1
  hitFlash: number;
  deathProgress: number;
  formationOffset: THREE.Vector3;
  blocking: boolean;
  strafeSign: number;
  aiTargetId: number | null;
  name: string;
}

interface ArrowEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  team: 'ally' | 'enemy';
  ownerId: number;
  damage: number;
  life: number;
  stuck: boolean;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  scale0: number;
}

interface EngineCallbacks {
  onHUDUpdate: (state: BattleHUDState) => void;
  onBattleEnd: (result: BattleResult) => void;
}

export class BattleEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private frameId = 0;
  private lastTime = 0;
  private destroyed = false;

  // World & lighting
  private mapId: BattleMapId = 'valley';
  private worldGroup = new THREE.Group();
  private brazierFlames: THREE.Mesh[] = [];
  private brazierLights: THREE.PointLight[] = [];
  private atmoPoints: THREE.Points | null = null;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private pmremGenerator: THREE.PMREMGenerator;
  private envTex: THREE.Texture;

  // Active battle state
  private config: BattleConfig | null = null;
  private mode: 'attract' | 'battle' | 'ended' = 'attract';
  private paused = false;
  private battleElapsed = 0;
  private hitstopTimer = 0;
  private hudSyncAccum = 0;
  private nextEntityId = 1;
  private nextFeedId = 1;
  private nextCalloutId = 1;

  // Entities
  private units: UnitEntity[] = [];
  private playerUnit: UnitEntity | null = null;
  private playerHorse: HorseRig | null = null;
  private playerHorsePos = new THREE.Vector3(0, 0, 28);
  private playerHorseYaw = 0;
  private playerMounted = true;
  private playerHorseHp = 180;
  private playerHorseMaxHp = 180;
  private playerArrows = 28;
  private playerWeapon: WeaponSlot = 0;
  private playerBowCharge = 0;
  private playerDrawingBow = false;
  private playerBlocking = false;
  private playerKills = 0;
  private playerHitFlash = 0;
  private playerBlockFlash = 0;
  private playerJumpVel = 0;
  private playerAirY = 0;
  private hoofTimer = 0;

  private arrows: ArrowEntity[] = [];
  private particles: ParticleEntity[] = [];
  private arrowGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.05, 5);
  private sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.22);
  private dustGeo = new THREE.DodecahedronGeometry(0.28, 0);
  private swingArcMesh: THREE.Mesh;

  // Camera
  private camYaw = 0;
  private camPitch = 0.22;
  private cameraMode: CameraMode = 'third';
  private currentCamPos = new THREE.Vector3(0, 12, 46);
  private currentCamLook = new THREE.Vector3(0, 2, 0);
  private pointerLocked = false;
  private dragLooking = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private attractAngle = 0;

  // Orders
  private selectedGroup: OrderGroup = 'all';
  private orders: Record<TroopType, OrderType> = {
    infantry: 'charge',
    archer: 'hold',
    cavalry: 'charge',
  };
  private holdPositions: Record<TroopType, THREE.Vector3> = {
    infantry: new THREE.Vector3(0, 0, 14),
    archer: new THREE.Vector3(0, 0, 24),
    cavalry: new THREE.Vector3(16, 0, 18),
  };
  private enemyAdvanceTimer = 0;

  // Feed & banners
  private killFeed: KillFeedItem[] = [];
  private lastDamage: DamageCallout | null = null;
  private bannerMessage: string | null = null;
  private bannerTimer = 0;
  private initialAllyCounts: TroopCounts = { infantry: 8, archer: 4, cavalry: 3 };
  private allyTotal = 0;
  private enemyTotal = 0;

  // Input
  private keys = new Set<string>();
  private mouseDownLeft = false;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    initModelTextures(this.maxAnisotropy);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.25, 360);

    // Mandatory studio environment map for glinting PBR steel armor & blades
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTex = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;

    // Warm golden-hour key light + cool sky/ground hemisphere fill
    this.hemiLight = new THREE.HemisphereLight(0x9ec8e8, 0x5b6036, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffefc2, 2.75);
    this.sunLight.position.set(58, 74, 42);
    this.sunLight.castShadow = !this.isSoftwareGl;
    const shadowRes = this.isSoftwareGl ? 1024 : 4096;
    this.sunLight.shadow.mapSize.width = shadowRes;
    this.sunLight.shadow.mapSize.height = shadowRes;
    this.sunLight.shadow.radius = 2.6;
    this.sunLight.shadow.camera.near = 8;
    this.sunLight.shadow.camera.far = 220;
    const d = 74;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.022;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Crisp cool-sky rim backlight for dramatic gleaming steel silhouettes
    const rim = new THREE.DirectionalLight(0xaad0f6, 0.92);
    rim.position.set(-54, 34, -60);
    this.scene.add(rim);

    // Warm horizon bounce fill light
    const bounce = new THREE.DirectionalLight(0xe5b878, 0.34);
    bounce.position.set(-22, 6, 48);
    this.scene.add(bounce);

    // Hardware HDR Post-Processing (UnrealBloomPass glints off forged steel, sun & braziers)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.composer.setSize(w, h);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        0.26, // subtle cinematic steel & flame bloom
        0.55,
        0.86
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // Rotate arrow geometry so local +Z is forward tip
    this.arrowGeo.rotateX(Math.PI / 2);

    // Steel swing trail ribbon mesh
    this.swingArcMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 2.15, 16, 1, -0.5, 1.8),
      new THREE.MeshBasicMaterial({
        color: 0xf4e8ce,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.swingArcMesh.rotation.x = -Math.PI / 2;
    this.scene.add(this.swingArcMesh);

    this.scene.add(this.worldGroup);

    // Load live attract-mode diorama battle valley immediately
    this.buildAttractScene();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
  }

  private buildAttractScene(): void {
    this.mode = 'attract';
    this.paused = false;
    this.clearWorld();
    this.mapId = 'valley';
    this.buildEnvironment('valley');

    // Showcase two opposing medieval formations on the sunlit valley
    this.spawnFormation('ally', 'empire', { infantry: 7, archer: 3, cavalry: 3 }, 20, 0);
    this.spawnFormation('enemy', 'north', { infantry: 7, archer: 3, cavalry: 3 }, -20, Math.PI);
  }

  public startBattle(config: BattleConfig): void {
    audioEngine.unlock();
    this.config = config;
    this.mode = 'battle';
    this.paused = false;
    this.battleElapsed = 0;
    this.hitstopTimer = 0;
    this.killFeed = [];
    this.lastDamage = null;
    this.playerKills = 0;
    this.playerHitFlash = 0;
    this.playerBlockFlash = 0;
    this.playerArrows = 28;
    this.playerWeapon = 0;
    this.playerBowCharge = 0;
    this.playerDrawingBow = false;
    this.playerBlocking = false;
    this.playerJumpVel = 0;
    this.playerAirY = 0;
    this.enemyAdvanceTimer = 0;
    this.selectedGroup = 'all';
    this.orders = {
      infantry: 'hold',
      archer: 'hold',
      cavalry: 'follow',
    };

    this.clearWorld();
    this.mapId = config.mapId;
    this.buildEnvironment(config.mapId);

    this.initialAllyCounts = { ...config.playerArmy };

    // Spawn player mounted commander
    const upgrades = config.upgrades;
    const playerMaxHp = 135 + (upgrades.armorTier - 1) * 32;
    this.playerHorseMaxHp = 165 + (upgrades.horseTier - 1) * 45;
    this.playerHorseHp = this.playerHorseMaxHp;
    this.playerMounted = true;

    const banner = config.banner;
    const pPrimaryColor = new THREE.Color(banner.primaryHex).getHex();
    const pSecondaryColor = new THREE.Color(banner.secondaryHex).getHex();
    const pInfo = {
      ...FACTION_INFO.empire,
      name: banner.kingdomName,
      shortName: banner.kingdomName,
      primaryHex: banner.primaryHex,
      secondaryHex: banner.secondaryHex,
      primaryColor: pPrimaryColor,
      secondaryColor: pSecondaryColor,
    };
    const pRig = buildSoldierRig({
      primaryColor: pInfo.primaryColor,
      secondaryColor: pInfo.secondaryColor,
      primaryHex: pInfo.primaryHex,
      secondaryHex: pInfo.secondaryHex,
      bannerPattern: banner.pattern,
      bannerEmblem: banner.emblem,
      troopType: 'cavalry',
      isPlayer: true,
      isStandardBearer: false,
      armorTier: upgrades.armorTier,
    });
    const horseRig = buildHorseRig({
      coatColor: upgrades.horseTier >= 4 ? 0xf0ece3 : upgrades.horseTier >= 3 ? 0x26211e : 0x5c3c24,
      caparisonColor: pInfo.primaryColor,
      trimColor: pInfo.secondaryColor,
    });
    this.playerHorse = horseRig;
    const pStartZ = config.mapId === 'siege' ? 34 : 30;
    this.playerHorsePos.set(0, groundHeightAt(0, pStartZ, this.mapId), pStartZ);
    this.playerHorseYaw = 0;
    horseRig.group.position.copy(this.playerHorsePos);
    horseRig.saddleMount.add(pRig.group);
    pRig.group.position.set(0, 0, 0);
    this.worldGroup.add(horseRig.group);

    this.playerUnit = {
      id: this.nextEntityId++,
      team: 'ally',
      faction: 'empire',
      type: 'cavalry',
      isPlayer: true,
      hp: playerMaxHp,
      maxHp: playerMaxHp,
      speed: 6.2,
      damage: 34 + (upgrades.weaponTier - 1) * 10,
      range: 2.85,
      cooldownDuration: 0.42,
      cooldown: 0,
      alive: true,
      rig: pRig,
      horseRig,
      root: horseRig.group,
      pos: this.playerHorsePos.clone(),
      vel: new THREE.Vector3(),
      yaw: 0,
      animPhase: 0,
      attackAnim: 0,
      swingDir: 1,
      hitFlash: 0,
      deathProgress: 0,
      formationOffset: new THREE.Vector3(),
      blocking: false,
      strafeSign: 1,
      aiTargetId: null,
      name: 'Komutan',
    };
    this.units.push(this.playerUnit);

    // Spawn allied army (or march out solo if 0 recruits!)
    this.spawnFormation(
      'ally',
      'empire',
      config.playerArmy,
      config.mapId === 'siege' ? 25 : 22,
      0,
      pInfo,
      banner.pattern,
      banner.emblem
    );
    this.holdPositions = {
      infantry: new THREE.Vector3(0, 0, config.mapId === 'siege' ? 22 : 16),
      archer: new THREE.Vector3(0, 0, config.mapId === 'siege' ? 30 : 25),
      cavalry: new THREE.Vector3(18, 0, config.mapId === 'siege' ? 26 : 20),
    };

    // Spawn enemy army on north side
    const enemyZ = config.mapId === 'siege' ? -22 : -24;
    this.spawnFormation('enemy', config.enemyFaction, config.enemyArmy, enemyZ, Math.PI);

    // If fighting a Lord, spawn the crowned mounted Lord Commander carrying his house banner!
    if (config.isLordBattle) {
      const lordInfo = FACTION_INFO[config.enemyFaction];
      this.spawnUnit(
        'enemy',
        config.enemyFaction,
        'cavalry',
        0,
        enemyZ - 5,
        Math.PI,
        new THREE.Vector3(0, 0, -4),
        true,
        lordInfo,
        'crossField',
        'crown',
        true,
        config.settlementName
      );
    }

    this.allyTotal = this.units.filter((u) => u.team === 'ally').length;
    this.enemyTotal = this.units.filter((u) => u.team === 'enemy').length;

    // Reset camera behind commander
    this.camYaw = 0;
    this.camPitch = 0.2;
    this.currentCamPos.set(0, this.playerHorsePos.y + 6.5, pStartZ + 11);
    this.currentCamLook.set(0, this.playerHorsePos.y + 2.2, pStartZ - 12);

    this.showBanner(`Savaş Başladı — ${config.settlementName}`, 3.2);
    audioEngine.playWarHorn();
    this.emitHUD();
  }

  public returnToAttract(): void {
    this.releasePointerLock();
    this.buildAttractScene();
  }

  private clearWorld(): void {
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
    }
    this.units = [];
    this.arrows = [];
    this.particles = [];
    this.brazierFlames = [];
    this.brazierLights = [];
    this.atmoPoints = null;
    this.playerUnit = null;
    this.playerHorse = null;
    (this.swingArcMesh.material as THREE.MeshBasicMaterial).opacity = 0;
  }

  private buildEnvironment(mapId: BattleMapId): void {
    const palette = getMapPalette(mapId);
    this.scene.background = new THREE.Color(palette.fogColor);
    this.scene.fog = new THREE.FogExp2(palette.fogColor, palette.fogDensity);
    this.sunLight.color.setHex(palette.sunColor);
    this.sunLight.intensity = palette.sunIntensity;
    this.hemiLight.color.setHex(palette.hemiSky);
    this.hemiLight.groundColor.setHex(palette.hemiGround);

    // Sky dome
    const sky = createSkyDome(mapId);
    this.worldGroup.add(sky);

    // High-resolution rolling heightfield PBR terrain
    const segs = this.isSoftwareGl ? 60 : 136;
    const terrainGeo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, groundHeightAt(x, z, mapId));
    }
    terrainGeo.computeVertexNormals();

    const groundSet = createGroundTextureSet(mapId, this.maxAnisotropy);
    const terrainMat = new THREE.MeshStandardMaterial({
      map: groundSet.map,
      bumpMap: groundSet.bumpMap,
      bumpScale: 0.24,
      roughnessMap: groundSet.roughnessMap,
      roughness: 0.92,
      metalness: 0.03,
      envMapIntensity: 0.58,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    this.worldGroup.add(terrain);

    // Scenic castle keep or siege fortress wall flying defending kingdom banners
    const defInfo = FACTION_INFO[this.config?.enemyFaction ?? 'north'];
    const isCity = this.config?.settlementKind === 'city';
    const castleRes = buildCastleKeep(
      this.maxAnisotropy,
      mapId === 'siege',
      defInfo.primaryHex,
      defInfo.secondaryHex,
      isCity
    );
    this.brazierFlames = castleRes.brazierFlames;
    this.brazierLights = castleRes.brazierLights;
    const castle = castleRes.group;
    if (mapId === 'siege') {
      const cz = -28;
      castle.position.set(0, groundHeightAt(0, cz, mapId) - 0.6, cz);
      castle.rotation.y = 0;
    } else {
      const cx = -34;
      const cz = -38;
      castle.position.set(cx, groundHeightAt(cx, cz, mapId) - 0.6, cz);
      castle.rotation.y = 0.55;
    }
    this.worldGroup.add(castle);

    // Instanced trees & rocks
    buildTerrainDecorations(this.worldGroup, (x, z) => groundHeightAt(x, z, mapId), mapId);

    // Subtle volumetric golden-hour god-ray cones across the sunlit valley
    const rayGeo = new THREE.ConeGeometry(28, 120, 14, 1, true);
    const rayMat = new THREE.MeshBasicMaterial({
      color: mapId === 'siege' ? 0xe0b58a : 0xffe4aa,
      transparent: true,
      opacity: mapId === 'siege' ? 0.032 : 0.045,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let r = 0; r < 3; r++) {
      const beam = new THREE.Mesh(rayGeo, rayMat);
      beam.position.set(-22 + r * 28, 42, -32 + r * 14);
      beam.rotation.z = 0.42;
      beam.rotation.x = 0.16;
      this.worldGroup.add(beam);
    }

    // Drifting atmospheric golden dust motes (or glowing war embers during siege)
    const moteCount = this.isSoftwareGl ? 120 : 480;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 140;
      motePositions[i * 3 + 1] = 1.5 + Math.random() * 24;
      motePositions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteSpriteCanvas = document.createElement('canvas');
    moteSpriteCanvas.width = 32;
    moteSpriteCanvas.height = 32;
    const mCtx = moteSpriteCanvas.getContext('2d')!;
    const mg = mCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
    mg.addColorStop(0, 'rgba(255, 245, 200, 1)');
    mg.addColorStop(0.45, mapId === 'siege' ? 'rgba(255, 145, 65, 0.7)' : 'rgba(255, 224, 150, 0.55)');
    mg.addColorStop(1, 'rgba(255, 180, 90, 0)');
    mCtx.fillStyle = mg;
    mCtx.fillRect(0, 0, 32, 32);
    const moteMat = new THREE.PointsMaterial({
      size: mapId === 'siege' ? 0.55 : 0.42,
      map: new THREE.CanvasTexture(moteSpriteCanvas),
      transparent: true,
      opacity: mapId === 'siege' ? 0.85 : 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.atmoPoints = new THREE.Points(moteGeo, moteMat);
    this.worldGroup.add(this.atmoPoints);
  }

  private spawnFormation(
    team: 'ally' | 'enemy',
    faction: FactionId,
    counts: TroopCounts,
    centerZ: number,
    facingYaw: number,
    overrideInfo?: (typeof FACTION_INFO)[FactionId],
    bannerPattern = 'chevron',
    bannerEmblem = 'shield'
  ): void {
    const fInfo = overrideInfo ?? FACTION_INFO[faction];
    const dir = team === 'ally' ? 1 : -1;

    // Infantry front shield-wall line
    const infTotal = counts.infantry;
    for (let i = 0; i < infTotal; i++) {
      const col = (i % 8) - Math.min(infTotal, 8) / 2 + 0.5;
      const row = Math.floor(i / 8);
      const x = col * 2.15;
      const z = centerZ - dir * (4 - row * 2.2);
      const isStd = i === Math.floor(infTotal / 2);
      this.spawnUnit(
        team,
        faction,
        'infantry',
        x,
        z,
        facingYaw,
        new THREE.Vector3(col * 2.1, 0, row * 2.2),
        isStd,
        fInfo,
        bannerPattern,
        bannerEmblem
      );
    }

    // Archers slightly behind infantry
    const arcTotal = counts.archer;
    for (let i = 0; i < arcTotal; i++) {
      const col = (i % 8) - Math.min(arcTotal, 8) / 2 + 0.5;
      const row = Math.floor(i / 8);
      const x = col * 2.6;
      const z = centerZ + dir * (4.5 + row * 2.4);
      this.spawnUnit(
        team,
        faction,
        'archer',
        x,
        z,
        facingYaw,
        new THREE.Vector3(col * 2.5, 0, row * 2.2),
        false,
        fInfo,
        bannerPattern,
        bannerEmblem
      );
    }

    // Cavalry on right/left flank
    const cavTotal = counts.cavalry;
    for (let i = 0; i < cavTotal; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const idx = Math.floor(i / 2);
      const x = side * (16 + idx * 3.1);
      const z = centerZ + dir * (1.2 + (idx % 2) * 3.2);
      const isStd = i === 0;
      this.spawnUnit(
        team,
        faction,
        'cavalry',
        x,
        z,
        facingYaw,
        new THREE.Vector3(side * (idx * 2.8), 0, 0),
        isStd,
        fInfo,
        bannerPattern,
        bannerEmblem
      );
    }
  }

  private spawnUnit(
    team: 'ally' | 'enemy',
    faction: FactionId,
    type: TroopType,
    x: number,
    z: number,
    yaw: number,
    offset: THREE.Vector3,
    isStandardBearer: boolean,
    fInfo: (typeof FACTION_INFO)[FactionId],
    bannerPattern = 'chevron',
    bannerEmblem = 'shield',
    isLord = false,
    customName?: string
  ): void {
    const spec = TROOP_INFO[type];
    const rig = buildSoldierRig({
      primaryColor: fInfo.primaryColor,
      secondaryColor: fInfo.secondaryColor,
      primaryHex: fInfo.primaryHex,
      secondaryHex: fInfo.secondaryHex,
      bannerPattern,
      bannerEmblem,
      troopType: type,
      isLord,
      isStandardBearer,
      armorTier: isLord ? 4 : 1,
    });

    const root = new THREE.Group();
    let horseRig: HorseRig | undefined;
    if (type === 'cavalry') {
      const coats = [0x6e472b, 0x3b2a1d, 0x8f7758, 0x2a2623, 0xcac2b5];
      horseRig = buildHorseRig({
        coatColor: isLord ? 0xf2eee6 : coats[Math.floor(Math.random() * coats.length)],
        caparisonColor: fInfo.primaryColor,
        trimColor: fInfo.secondaryColor,
      });
      horseRig.saddleMount.add(rig.group);
      root.add(horseRig.group);
    } else {
      root.add(rig.group);
    }

    const y = groundHeightAt(x, z, this.mapId);
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    this.worldGroup.add(root);

    const hpScale = this.config && team === 'enemy' ? 0.96 : 1.0;
    const baseHp = isLord ? 235 : Math.round(spec.hp * hpScale);
    const unit: UnitEntity = {
      id: this.nextEntityId++,
      team,
      faction,
      type,
      isPlayer: false,
      isLord,
      hp: baseHp,
      maxHp: baseHp,
      speed: isLord ? spec.speed * 1.12 : spec.speed * (0.94 + Math.random() * 0.12),
      damage: isLord ? 34 : spec.damage,
      range: isLord ? 3.25 : spec.range,
      cooldownDuration: isLord ? 0.95 : spec.attackCooldown,
      cooldown: Math.random() * 0.6,
      alive: true,
      rig,
      horseRig,
      root,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      yaw,
      animPhase: Math.random() * Math.PI * 2,
      attackAnim: 0,
      swingDir: Math.random() > 0.5 ? 1 : -1,
      hitFlash: 0,
      deathProgress: 0,
      formationOffset: offset,
      blocking: false,
      strafeSign: Math.random() > 0.5 ? 1 : -1,
      aiTargetId: null,
      name: customName ?? `${fInfo.shortName} ${spec.name}`,
    };
    this.units.push(unit);
  }

  // Public UI actions
  public selectGroup(group: OrderGroup): void {
    this.selectedGroup = group;
    audioEngine.playOrderDrum();
    this.emitHUD();
  }

  public issueOrder(order: OrderType): void {
    const targets: TroopType[] =
      this.selectedGroup === 'all' ? ['infantry', 'archer', 'cavalry'] : [this.selectedGroup];
    targets.forEach((t) => {
      this.orders[t] = order;
      if (order === 'hold' && this.playerUnit) {
        this.holdPositions[t].set(this.playerUnit.pos.x, 0, this.playerUnit.pos.z - 5);
      }
    });

    const groupNames: Record<OrderGroup, string> = {
      all: 'Tüm Ordu',
      infantry: 'Piyadeler',
      archer: 'Okçular',
      cavalry: 'Süvariler',
    };
    const orderNames: Record<OrderType, string> = {
      charge: 'Hücum!',
      follow: 'Beni Takip Et',
      hold: 'Pozisyon Al / Kalkan Duvarı',
      retreat: 'Geri Çekil',
    };
    this.showBanner(`${groupNames[this.selectedGroup]}: ${orderNames[order]}`, 2.2);
    if (order === 'charge') audioEngine.playWarHorn();
    else audioEngine.playOrderDrum();
    this.emitHUD();
  }

  public toggleMount(): void {
    if (!this.playerUnit || !this.playerUnit.alive || !this.playerHorse || this.playerHorseHp <= 0) return;
    if (this.playerMounted) {
      // Dismount to left side of horse
      this.playerHorse.saddleMount.remove(this.playerUnit.rig.group);
      this.worldGroup.add(this.playerUnit.rig.group);
      const disX = this.playerHorsePos.x - Math.cos(this.playerHorseYaw) * 1.45;
      const disZ = this.playerHorsePos.z + Math.sin(this.playerHorseYaw) * 1.45;
      this.playerUnit.pos.set(disX, groundHeightAt(disX, disZ, this.mapId), disZ);
      this.playerUnit.root = this.playerUnit.rig.group;
      this.playerUnit.root.position.copy(this.playerUnit.pos);
      this.playerUnit.root.rotation.y = this.playerHorseYaw;
      this.playerMounted = false;
      this.showBanner('Attan İndin', 1.4);
    } else {
      const dist = this.playerUnit.pos.distanceTo(this.playerHorsePos);
      if (dist > 4.2) {
        this.showBanner('Atına daha yakın olmalısın', 1.4);
        return;
      }
      this.worldGroup.remove(this.playerUnit.rig.group);
      this.playerHorse.saddleMount.add(this.playerUnit.rig.group);
      this.playerUnit.rig.group.position.set(0, 0, 0);
      this.playerUnit.rig.group.rotation.set(0, 0, 0);
      this.playerUnit.root = this.playerHorse.group;
      this.playerUnit.pos.copy(this.playerHorsePos);
      this.playerMounted = true;
      this.showBanner('Savaş Atına Bindin', 1.4);
    }
    this.emitHUD();
  }

  public setWeaponSlot(slot: WeaponSlot): void {
    this.playerWeapon = slot;
    this.playerDrawingBow = false;
    this.playerBowCharge = 0;
    if (this.playerUnit) {
      const { swordMesh, spearMesh, bowMesh, shieldPivot } = this.playerUnit.rig;
      if (swordMesh) swordMesh.visible = slot === 0;
      if (spearMesh) spearMesh.visible = slot === 1;
      if (bowMesh) bowMesh.visible = slot === 2;
      shieldPivot.visible = slot === 0 || slot === 1;
    }
    this.showBanner(WEAPON_NAMES[slot], 1.2);
    this.emitHUD();
  }

  public toggleCameraMode(): void {
    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.showBanner(this.cameraMode === 'first' ? '1. Şahıs Kamera' : '3. Şahıs Kamera', 1.2);
    this.emitHUD();
  }

  public togglePause(): void {
    if (this.mode !== 'battle') return;
    this.paused = !this.paused;
    if (this.paused) this.releasePointerLock();
    this.emitHUD();
  }

  public requestPointerLock(): void {
    if (this.mode !== 'battle' || this.paused) return;
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Safe fallback in restricted iframes — drag-to-look remains active
    }
  }

  public releasePointerLock(): void {
    try {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  private showBanner(msg: string, duration = 2.4): void {
    this.bannerMessage = msg;
    this.bannerTimer = duration;
  }

  // Input listeners
  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keys.add(code);
    if (this.mode !== 'battle') return;

    if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault();
      this.togglePause();
      return;
    }
    if (this.paused) return;

    if (code === 'KeyE') this.toggleMount();
    else if (code === 'KeyV') this.toggleCameraMode();
    else if (code === 'KeyQ') this.setWeaponSlot((((this.playerWeapon + 1) % 3) as WeaponSlot));
    else if (code === 'Digit1') this.setWeaponSlot(0);
    else if (code === 'Digit2') this.setWeaponSlot(1);
    else if (code === 'Digit3') this.setWeaponSlot(2);
    else if (code === 'KeyM') audioEngine.toggleMute();
    else if (code === 'F1') { e.preventDefault(); this.selectGroup('infantry'); }
    else if (code === 'F2') { e.preventDefault(); this.selectGroup('archer'); }
    else if (code === 'F3') { e.preventDefault(); this.selectGroup('cavalry'); }
    else if (code === 'F4') { e.preventDefault(); this.selectGroup('all'); }
    else if (code === 'KeyG') this.issueOrder('charge');
    else if (code === 'KeyH') this.issueOrder('follow');
    else if (code === 'KeyJ') this.issueOrder('hold');
    else if (code === 'KeyK') this.issueOrder('retreat');
    else if (code === 'Space' && this.playerAirY <= 0.02) {
      this.playerJumpVel = this.playerMounted ? 6.8 : 5.6;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.mode !== 'battle' || this.paused) return;
    if ((e.target as HTMLElement)?.closest('[data-hud-interactive="true"]')) return;
    audioEngine.unlock();

    if (e.button === 0) {
      this.mouseDownLeft = true;
      if (!this.pointerLocked) {
        this.requestPointerLock();
        this.dragLooking = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
      if (this.playerWeapon === 2) {
        if (this.playerArrows > 0) {
          this.playerDrawingBow = true;
          this.playerBowCharge = 0.08;
        } else {
          this.showBanner('Ok kalmadı!', 1.1);
        }
      } else {
        this.performPlayerMeleeAttack();
      }
    } else if (e.button === 2) {
      if (this.playerWeapon !== 2) {
        this.playerBlocking = true;
      }
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.mouseDownLeft = false;
      this.dragLooking = false;
      if (this.playerWeapon === 2 && this.playerDrawingBow) {
        this.firePlayerArrow();
      }
      this.playerDrawingBow = false;
      this.playerBowCharge = 0;
    } else if (e.button === 2) {
      this.playerBlocking = false;
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.mode !== 'battle' || this.paused) return;
    const sensitivity = this.playerDrawingBow ? 0.0018 : 0.0028;
    if (this.pointerLocked) {
      this.camYaw -= e.movementX * sensitivity;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * sensitivity, -0.35, 0.78);
    } else if (this.dragLooking) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0045;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0038, -0.35, 0.78);
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.mode !== 'battle' || this.paused) return;
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = (((this.playerWeapon + dir + 3) % 3) as WeaponSlot);
    this.setWeaponSlot(next);
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (this.mode === 'battle') e.preventDefault();
  };

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHUD();
  };

  private onResize = (): void => {
    if (this.destroyed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    this.bloomPass?.resolution.set(w, h);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
  }

  // Player combat
  private performPlayerMeleeAttack(): void {
    const p = this.playerUnit;
    if (!p || !p.alive || p.cooldown > 0 || this.playerBlocking) return;

    const isLance = this.playerWeapon === 1;
    p.cooldown = isLance ? 0.56 : 0.42;
    p.attackAnim = 1.0;
    p.swingDir = p.swingDir > 0 ? -1 : 1;
    audioEngine.playSwordSwing();

    // Show sweeping steel arc in front of player
    this.swingArcMesh.position.set(p.pos.x, p.pos.y + (this.playerMounted ? 2.1 : 1.35), p.pos.z);
    this.swingArcMesh.rotation.z = this.camYaw + Math.PI / 2;
    (this.swingArcMesh.material as THREE.MeshBasicMaterial).opacity = 0.65;

    // Calculate Bannerlord Speed Bonus damage!
    const speed = Math.hypot(p.vel.x, p.vel.z);
    const speedBonusRatio = Math.min(1.5, speed * 0.095);
    const reach = isLance ? 4.35 : 3.2;
    const baseDmg = p.damage + (isLance ? 14 : 0);

    _forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));

    let hitSomething = false;
    for (const enemy of this.units) {
      if (!enemy.alive || enemy.team !== 'enemy') continue;
      _v1.subVectors(enemy.pos, p.pos);
      _v1.y = 0;
      const dist = _v1.length();
      if (dist > reach) continue;
      if (dist > 0.1) _v1.normalize();
      const dot = _forward.dot(_v1);
      if (dot < (isLance ? 0.55 : 0.28)) continue;

      const finalDmg = Math.round(baseDmg * (1 + speedBonusRatio) * (0.9 + Math.random() * 0.2));
      this.applyDamage(enemy, finalDmg, p, isLance ? 'Savaş Kargısı' : 'Kılıç', speedBonusRatio > 0.35 ? 'Hız Bonusu!' : '');
      // Knockback momentum
      enemy.vel.addScaledVector(_forward, this.playerMounted ? 8.5 : 4.2);
      this.spawnSparks(enemy.pos.x, enemy.pos.y + 1.4, enemy.pos.z, 10, 0xffe099);
      hitSomething = true;
      if (isLance) break;
    }

    if (hitSomething) {
      this.hitstopTimer = 0.04;
      audioEngine.playSwordHit(speedBonusRatio > 0.35 || isLance);
    }
  }

  private firePlayerArrow(): void {
    const p = this.playerUnit;
    if (!p || !p.alive || this.playerArrows <= 0) return;
    this.playerArrows--;
    const power = 0.35 + this.playerBowCharge * 0.65;
    const speed = 34 + power * 36;
    audioEngine.playBowRelease();

    // Shoot along camera look ray
    const cosPitch = Math.cos(this.camPitch);
    const dir = new THREE.Vector3(
      -Math.sin(this.camYaw) * cosPitch,
      -Math.sin(this.camPitch) + 0.05,
      -Math.cos(this.camYaw) * cosPitch
    ).normalize();

    const origin = new THREE.Vector3(p.pos.x, p.pos.y + (this.playerMounted ? 2.55 : 1.65), p.pos.z);
    origin.addScaledVector(dir, 0.9);
    const dmg = Math.round((28 + ((this.config?.upgrades.weaponTier ?? 1) - 1) * 7) * (0.65 + power * 0.85));
    this.spawnArrow(origin, dir.multiplyScalar(speed), 'ally', p.id, dmg);
  }

  private spawnArrow(
    origin: THREE.Vector3,
    velocity: THREE.Vector3,
    team: 'ally' | 'enemy',
    ownerId: number,
    damage: number
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color: team === 'ally' ? 0xf2d38a : 0xd98a72,
    });
    const mesh = new THREE.Mesh(this.arrowGeo, mat);
    mesh.position.copy(origin);
    _v1.copy(origin).add(velocity);
    mesh.lookAt(_v1);
    this.worldGroup.add(mesh);
    this.arrows.push({
      mesh,
      pos: origin.clone(),
      vel: velocity.clone(),
      team,
      ownerId,
      damage,
      life: 4.5,
      stuck: false,
    });
  }

  private spawnSparks(x: number, y: number, z: number, count: number, color: number): void {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.set(x, y, z);
      this.worldGroup.add(mesh);
      this.particles.push({
        mesh,
        pos: new THREE.Vector3(x, y, z),
        vel: new THREE.Vector3((Math.random() - 0.5) * 9, 2 + Math.random() * 6, (Math.random() - 0.5) * 9),
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        gravity: 16,
        scale0: 1,
      });
    }
  }

  private spawnDust(x: number, y: number, z: number): void {
    if (this.particles.length > 90) return;
    const mat = new THREE.MeshBasicMaterial({
      color: this.mapId === 'steppe' ? 0xd2be8f : 0xa59a7b,
      transparent: true,
      opacity: 0.48,
    });
    const mesh = new THREE.Mesh(this.dustGeo, mat);
    mesh.position.set(x, y + 0.25, z);
    this.worldGroup.add(mesh);
    this.particles.push({
      mesh,
      pos: new THREE.Vector3(x, y + 0.25, z),
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.9 + Math.random() * 1.1, (Math.random() - 0.5) * 1.4),
      life: 0.55,
      maxLife: 0.55,
      gravity: -0.6,
      scale0: 0.85,
    });
  }

  private applyDamage(
    target: UnitEntity,
    amount: number,
    attacker: UnitEntity | null,
    weaponLabel: string,
    bonusLabel = ''
  ): void {
    if (!target.alive) return;

    // Player blocking absorbs melee / arrows from front
    if (target.isPlayer && this.playerBlocking && amount > 0) {
      const reduced = Math.round(amount * 0.12);
      target.hp = Math.max(1, target.hp - reduced);
      this.playerBlockFlash = 0.85;
      audioEngine.playShieldBlock();
      this.spawnSparks(target.pos.x, target.pos.y + 1.5, target.pos.z, 8, 0xd8e8ff);
      return;
    }

    target.hp -= amount;
    target.hitFlash = 1.0;

    if (target.isPlayer) {
      this.playerHitFlash = Math.min(1, this.playerHitFlash + 0.65);
      audioEngine.playSwordHit(amount > 24);
    }

    if (attacker?.isPlayer) {
      this.lastDamage = {
        id: this.nextCalloutId++,
        amount,
        label: bonusLabel,
        color: bonusLabel ? '#f7c957' : '#f4eee2',
        timestamp: performance.now(),
      };
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      target.deathProgress = 0.01;
      if (attacker?.isPlayer) this.playerKills++;

      this.killFeed.unshift({
        id: this.nextFeedId++,
        killer: attacker ? attacker.name : 'Savaş Alanı',
        victim: target.name,
        weapon: weaponLabel,
        killerIsAlly: attacker ? attacker.team === 'ally' : false,
        timestamp: performance.now(),
      });
      if (this.killFeed.length > 5) this.killFeed.pop();
    }
  }

  // Main loop with software-WebGL pacing guard
  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.destroyed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);

    if (this.mode === 'attract') {
      this.updateAttractMode(dt);
    } else if (this.mode === 'battle' && !this.paused) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateBattle(dt);
      }
    }

    // Animate flickering castle gatehouse braziers
    if (this.brazierFlames.length > 0) {
      const ft = now * 0.011;
      for (let i = 0; i < this.brazierFlames.length; i++) {
        const f = this.brazierFlames[i];
        const flicker = 0.88 + Math.sin(ft + i * 2.1) * 0.14 + Math.cos(ft * 1.9 + i) * 0.08;
        f.scale.set(0.95 + (flicker - 1) * 0.4, flicker, 0.95 + (flicker - 1) * 0.4);
        const l = this.brazierLights[i];
        if (l) l.intensity = 5.2 * flicker;
      }
    }

    // Drift atmospheric golden motes / siege embers
    if (this.atmoPoints) {
      const arr = (this.atmoPoints.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
      const rise = this.mapId === 'siege' ? 1.85 : 0.42;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(now * 0.0007 + i) * dt * 0.55;
        arr[i + 1] += rise * dt;
        if (arr[i + 1] > 26) arr[i + 1] = 1.2;
      }
      this.atmoPoints.geometry.attributes.position.needsUpdate = true;
    }

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateAttractMode(dt: number): void {
    this.attractAngle += dt * 0.14;
    const radius = 38;
    const cx = Math.sin(this.attractAngle) * radius;
    const cz = Math.cos(this.attractAngle) * radius;
    const cy = groundHeightAt(cx, cz, this.mapId) + 12 + Math.sin(this.attractAngle * 2) * 2.2;
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(0, groundHeightAt(0, 0, this.mapId) + 2.4, 0);

    // Subtle idle banner wave & horse breathing
    const t = performance.now() * 0.0028;
    for (const u of this.units) {
      if (u.rig.bannerCloth) {
        this.animateBanner(u.rig.bannerCloth, t + u.id);
      }
      if (u.horseRig) {
        u.horseRig.neck.rotation.x = -0.45 + Math.sin(t * 0.8 + u.id) * 0.06;
        u.horseRig.tail.rotation.z = Math.sin(t * 1.4 + u.id) * 0.14;
      }
    }
  }

  private animateBanner(mesh: THREE.Mesh, t: number): void {
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const amp = (lx + 0.375) * 0.28;
      pos.setZ(i, Math.sin(t * 2.4 + lx * 5.0) * amp);
    }
    pos.needsUpdate = true;
  }

  private updateBattle(dt: number): void {
    this.battleElapsed += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerMessage = null;
    }

    this.playerHitFlash = Math.max(0, this.playerHitFlash - dt * 1.8);
    this.playerBlockFlash = Math.max(0, this.playerBlockFlash - dt * 2.4);

    // Fade sword swing trail
    const arcMat = this.swingArcMesh.material as THREE.MeshBasicMaterial;
    if (arcMat.opacity > 0) {
      arcMat.opacity = Math.max(0, arcMat.opacity - dt * 4.5);
    }

    // Keyboard camera turn fallback (← / →)
    if (this.keys.has('ArrowLeft')) this.camYaw += dt * 2.1;
    if (this.keys.has('ArrowRight')) this.camYaw -= dt * 2.1;

    this.updatePlayer(dt);
    this.updateAIUnits(dt);
    this.updateArrows(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);

    // Check victory / defeat conditions
    const allyAlive = this.units.filter((u) => u.team === 'ally' && u.alive).length;
    const enemyAlive = this.units.filter((u) => u.team === 'enemy' && u.alive).length;
    const playerDead = this.playerUnit && !this.playerUnit.alive;

    if (enemyAlive === 0 || allyAlive === 0 || playerDead) {
      this.finishBattle(enemyAlive === 0 && !playerDead);
      return;
    }

    // Sync HUD at ~18Hz for buttery React performance
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.055) {
      this.hudSyncAccum = 0;
      this.emitHUD();
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.playerUnit;
    if (!p || !p.alive) return;

    p.cooldown = Math.max(0, p.cooldown - dt);
    p.attackAnim = Math.max(0, p.attackAnim - dt * 3.8);
    p.blocking = this.playerBlocking;

    if (this.playerWeapon === 2 && this.playerDrawingBow && this.mouseDownLeft) {
      this.playerBowCharge = Math.min(1, this.playerBowCharge + dt * 1.15);
    }

    // Input direction
    let moveZ = 0;
    let moveX = 0;
    if (this.keys.has('KeyW')) moveZ += 1;
    if (this.keys.has('KeyS')) moveZ -= 1;
    if (this.keys.has('KeyA')) moveX -= 1;
    if (this.keys.has('KeyD')) moveX += 1;

    _forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    _right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    _v1.set(0, 0, 0).addScaledVector(_forward, moveZ).addScaledVector(_right, moveX);
    if (_v1.lengthSq() > 0.001) _v1.normalize();

    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxSpeed = this.playerMounted
      ? (sprint ? 16.5 : 12.2) + ((this.config?.upgrades.horseTier ?? 1) - 1) * 1.1
      : sprint
      ? 8.2
      : 5.8;

    const accel = this.playerMounted ? 4.8 : 11.5;
    p.vel.x = THREE.MathUtils.damp(p.vel.x, _v1.x * maxSpeed, accel, dt);
    p.vel.z = THREE.MathUtils.damp(p.vel.z, _v1.z * maxSpeed, accel, dt);

    // Jump gravity
    if (this.playerAirY > 0 || this.playerJumpVel > 0) {
      this.playerAirY += this.playerJumpVel * dt;
      this.playerJumpVel -= 18.5 * dt;
      if (this.playerAirY <= 0) {
        this.playerAirY = 0;
        this.playerJumpVel = 0;
      }
    }

    // Apply position clamped inside natural valley radius
    p.pos.x += p.vel.x * dt;
    p.pos.z += p.vel.z * dt;
    const dist = Math.hypot(p.pos.x, p.pos.z);
    if (dist > PLAYABLE_RADIUS) {
      const k = PLAYABLE_RADIUS / dist;
      p.pos.x *= k;
      p.pos.z *= k;
    }
    p.pos.y = groundHeightAt(p.pos.x, p.pos.z, this.mapId) + this.playerAirY;

    const speed = Math.hypot(p.vel.x, p.vel.z);

    if (this.playerMounted && this.playerHorse) {
      if (speed > 0.6) {
        const targetYaw = Math.atan2(-p.vel.x, -p.vel.z);
        this.playerHorseYaw = this.dampAngle(this.playerHorseYaw, targetYaw, 6.2, dt);
      } else {
        this.playerHorseYaw = this.dampAngle(this.playerHorseYaw, this.camYaw, 3.0, dt);
      }
      this.playerHorsePos.copy(p.pos);
      this.playerHorse.group.position.copy(p.pos);
      this.playerHorse.group.rotation.y = this.playerHorseYaw;
      p.yaw = this.playerHorseYaw;

      // Animate horse gallop & hooves + dust
      this.animateHorse(this.playerHorse, speed, dt, p);
      if (speed > 4.5 && this.playerAirY <= 0.05) {
        this.hoofTimer -= dt;
        if (this.hoofTimer <= 0) {
          this.hoofTimer = THREE.MathUtils.clamp(0.46 - speed * 0.017, 0.17, 0.38);
          audioEngine.playHoofbeat(speed > 12 ? 1.0 : 0.65);
          this.spawnDust(p.pos.x, p.pos.y, p.pos.z);
        }
      }

      // Cavalry trample knockback against nearby enemies at high speed!
      if (speed > 10.5) {
        for (const e of this.units) {
          if (!e.alive || e.team !== 'enemy' || e.type === 'cavalry') continue;
          const d = e.pos.distanceTo(p.pos);
          if (d < 1.95 && e.hitFlash < 0.2) {
            const trampleDmg = Math.round(speed * 0.9);
            this.applyDamage(e, trampleDmg, p, 'At Hücumu', 'Ezme!');
            _v2.subVectors(e.pos, p.pos).normalize();
            e.vel.addScaledVector(_v2, 9.5);
          }
        }
      }
    } else {
      p.yaw = this.dampAngle(p.yaw, this.camYaw, 10, dt);
      p.root.position.copy(p.pos);
      p.root.rotation.y = p.yaw;
    }

    this.animateSoldierRig(p, speed, dt);

    // Subtle hit flash fade
    this.updateHitFlash(p, dt);
  }

  private updateAIUnits(dt: number): void {
    const t = performance.now() * 0.0028;
    this.enemyAdvanceTimer += dt;

    for (const u of this.units) {
      if (u.isPlayer) continue;
      if (u.rig.bannerCloth) this.animateBanner(u.rig.bannerCloth, t + u.id);

      if (!u.alive) {
        u.deathProgress = Math.min(1, u.deathProgress + dt * 2.1);
        u.root.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2.05, u.deathProgress);
        u.root.position.y = groundHeightAt(u.pos.x, u.pos.z, this.mapId) + (1 - u.deathProgress) * 0.2;
        continue;
      }

      u.cooldown = Math.max(0, u.cooldown - dt);
      u.attackAnim = Math.max(0, u.attackAnim - dt * 3.4);
      this.updateHitFlash(u, dt);

      // Find nearest alive opposing unit
      let nearest: UnitEntity | null = null;
      let nearestDist = Infinity;
      for (const other of this.units) {
        if (!other.alive || other.team === u.team) continue;
        const d = u.pos.distanceToSquared(other.pos);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = other;
        }
      }
      const distToEnemy = nearest ? Math.sqrt(nearestDist) : 999;

      // Determine tactical goal position
      const goal = _v2.copy(u.pos);
      let shouldEngage = true;
      u.blocking = false;

      if (u.team === 'ally') {
        const ord = this.orders[u.type];
        if (ord === 'follow' && this.playerUnit && this.playerUnit.alive) {
          const offsetAngle = u.id * 1.1;
          goal.set(
            this.playerUnit.pos.x + Math.cos(offsetAngle) * (u.type === 'cavalry' ? 6.5 : 4.2),
            0,
            this.playerUnit.pos.z + Math.sin(offsetAngle) * (u.type === 'cavalry' ? 6.5 : 4.2)
          );
          if (nearest && distToEnemy < (u.type === 'archer' ? 42 : 7.5)) shouldEngage = true;
          else shouldEngage = false;
        } else if (ord === 'hold') {
          const base = this.holdPositions[u.type];
          goal.set(base.x + u.formationOffset.x, 0, base.z + u.formationOffset.z);
          if (u.type === 'infantry') u.blocking = true;
          shouldEngage = u.type === 'archer' || distToEnemy < 6.8;
        } else if (ord === 'retreat') {
          goal.set(u.formationOffset.x, 0, 44);
          shouldEngage = false;
        } else {
          // charge
          shouldEngage = true;
        }
      } else {
        // Enemy AI combined arms
        if (u.type === 'archer' && distToEnemy > 30) {
          goal.set(u.pos.x, 0, -24);
          shouldEngage = true;
        } else if (u.type === 'infantry' && this.enemyAdvanceTimer < 2.2) {
          goal.set(u.formationOffset.x, 0, -18);
          u.blocking = true;
        } else {
          shouldEngage = true;
        }
      }

      if (shouldEngage && nearest) {
        if (u.type === 'archer') {
          // Stand ground & fire arrows in parabolic arc
          const ideal = 26;
          if (distToEnemy > 44) {
            goal.copy(nearest.pos);
          } else if (distToEnemy < 13) {
            // Kite slightly back
            _v3.subVectors(u.pos, nearest.pos).normalize();
            goal.copy(u.pos).addScaledVector(_v3, 8);
          } else {
            goal.copy(u.pos);
            // Face enemy & shoot
            const faceYaw = Math.atan2(-(nearest.pos.x - u.pos.x), -(nearest.pos.z - u.pos.z));
            u.yaw = this.dampAngle(u.yaw, faceYaw, 6, dt);
            if (u.cooldown <= 0 && distToEnemy < 48) {
              u.cooldown = u.cooldownDuration * (0.85 + Math.random() * 0.3);
              u.attackAnim = 0.8;
              const start = new THREE.Vector3(u.pos.x, u.pos.y + 1.55, u.pos.z);
              const flightT = THREE.MathUtils.clamp(distToEnemy / 36, 0.35, 1.4);
              const targetY = nearest.pos.y + 1.3;
              const vx = (nearest.pos.x - start.x + (Math.random() - 0.5) * 2.2) / flightT;
              const vz = (nearest.pos.z - start.z + (Math.random() - 0.5) * 2.2) / flightT;
              const vy = (targetY - start.y + 0.5 * 14.5 * flightT * flightT) / flightT;
              this.spawnArrow(start, new THREE.Vector3(vx, vy, vz), u.team, u.id, u.damage);
            }
          }
          if (distToEnemy > ideal + 6) {
            // step forward
          }
        } else {
          // Melee / Cavalry engagement
          goal.copy(nearest.pos);
          if (distToEnemy <= u.range + (u.type === 'cavalry' ? 0.6 : 0)) {
            const faceYaw = Math.atan2(-(nearest.pos.x - u.pos.x), -(nearest.pos.z - u.pos.z));
            u.yaw = this.dampAngle(u.yaw, faceYaw, 8, dt);
            if (u.cooldown <= 0) {
              u.cooldown = u.cooldownDuration * (0.85 + Math.random() * 0.3);
              u.attackAnim = 1.0;
              u.swingDir *= -1;
              const spd = Math.hypot(u.vel.x, u.vel.z);
              const bonus = u.type === 'cavalry' ? Math.min(0.8, spd * 0.06) : 0;
              const dmg = Math.round(u.damage * (1 + bonus));
              this.applyDamage(nearest, dmg, u, u.type === 'cavalry' ? 'Süvari Kargısı' : 'Kılıç');
              this.spawnSparks(nearest.pos.x, nearest.pos.y + 1.35, nearest.pos.z, 4, 0xffd288);
            }
          }
        }
      }

      // Compute steering vector with soft unit separation so armies look crisp, never stacked!
      _v1.set(goal.x - u.pos.x, 0, goal.z - u.pos.z);
      const goalDist = _v1.length();
      if (goalDist > 0.6) {
        _v1.divideScalar(goalDist).multiplyScalar(u.speed);
      } else {
        _v1.set(0, 0, 0);
      }

      // Soft separation force
      for (let j = 0; j < this.units.length; j++) {
        const other = this.units[j];
        if (other === u || !other.alive) continue;
        const dx = u.pos.x - other.pos.x;
        const dz = u.pos.z - other.pos.z;
        const dSq = dx * dx + dz * dz;
        const minSep = u.type === 'cavalry' || other.type === 'cavalry' ? 2.2 : 1.35;
        if (dSq > 0.001 && dSq < minSep * minSep) {
          const d = Math.sqrt(dSq);
          const push = ((minSep - d) / minSep) * 4.5;
          _v1.x += (dx / d) * push;
          _v1.z += (dz / d) * push;
        }
      }

      u.vel.x = THREE.MathUtils.damp(u.vel.x, _v1.x, 5.2, dt);
      u.vel.z = THREE.MathUtils.damp(u.vel.z, _v1.z, 5.2, dt);

      u.pos.x += u.vel.x * dt;
      u.pos.z += u.vel.z * dt;
      const rad = Math.hypot(u.pos.x, u.pos.z);
      if (rad > PLAYABLE_RADIUS) {
        const k = PLAYABLE_RADIUS / rad;
        u.pos.x *= k;
        u.pos.z *= k;
      }
      u.pos.y = groundHeightAt(u.pos.x, u.pos.z, this.mapId);

      const speed = Math.hypot(u.vel.x, u.vel.z);
      if (speed > 0.45) {
        const moveYaw = Math.atan2(-u.vel.x, -u.vel.z);
        u.yaw = this.dampAngle(u.yaw, moveYaw, 5.5, dt);
      }

      u.root.position.copy(u.pos);
      u.root.rotation.y = u.yaw;

      if (u.horseRig) this.animateHorse(u.horseRig, speed, dt, u);
      this.animateSoldierRig(u, speed, dt);
    }
  }

  private animateSoldierRig(u: UnitEntity, speed: number, dt: number): void {
    u.animPhase += dt * (speed > 0.35 ? 2.1 * speed : 1.6);
    const onHorse = Boolean(u.horseRig && (!u.isPlayer || this.playerMounted));

    if (!onHorse && speed > 0.4) {
      const swing = Math.sin(u.animPhase) * 0.55;
      u.rig.leftLeg.rotation.x = swing;
      u.rig.rightLeg.rotation.x = -swing;
    } else if (onHorse) {
      u.rig.leftLeg.rotation.x = 0.52;
      u.rig.rightLeg.rotation.x = 0.52;
    } else {
      u.rig.leftLeg.rotation.x = THREE.MathUtils.damp(u.rig.leftLeg.rotation.x, 0, 8, dt);
      u.rig.rightLeg.rotation.x = THREE.MathUtils.damp(u.rig.rightLeg.rotation.x, 0, 8, dt);
    }

    // Weapon swing arc animation
    if (u.attackAnim > 0) {
      const s = Math.sin(u.attackAnim * Math.PI);
      u.rig.rightArm.rotation.x = -1.65 + s * 1.15;
      u.rig.rightArm.rotation.z = u.swingDir * (0.65 - s * 1.2);
    } else if (u.isPlayer && this.playerWeapon === 2 && this.playerDrawingBow) {
      u.rig.rightArm.rotation.x = -1.35;
      u.rig.leftArm.rotation.x = -1.45;
    } else {
      u.rig.rightArm.rotation.x = THREE.MathUtils.damp(u.rig.rightArm.rotation.x, -0.35, 8, dt);
      u.rig.rightArm.rotation.z = THREE.MathUtils.damp(u.rig.rightArm.rotation.z, 0, 8, dt);
      u.rig.leftArm.rotation.x = u.blocking ? -1.15 : THREE.MathUtils.damp(u.rig.leftArm.rotation.x, -0.15, 8, dt);
    }
  }

  private animateHorse(horse: HorseRig, speed: number, dt: number, unit: UnitEntity): void {
    const phase = unit.animPhase;
    if (speed > 0.6) {
      const amp = Math.min(0.68, speed * 0.055);
      horse.legs[0].rotation.x = Math.sin(phase) * amp;
      horse.legs[1].rotation.x = Math.sin(phase + 0.9) * amp;
      horse.legs[2].rotation.x = Math.sin(phase + Math.PI) * amp;
      horse.legs[3].rotation.x = Math.sin(phase + Math.PI + 0.9) * amp;
      horse.body.position.y = Math.abs(Math.sin(phase)) * Math.min(0.14, speed * 0.01);
      horse.neck.rotation.x = -0.52 + Math.sin(phase * 1.2) * 0.08;
    } else {
      horse.legs.forEach((leg) => {
        leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, 0, 8, dt);
      });
      horse.body.position.y = THREE.MathUtils.damp(horse.body.position.y, 0, 8, dt);
    }
    horse.tail.rotation.z = Math.sin(performance.now() * 0.005 + unit.id) * 0.16;
  }

  private updateHitFlash(u: UnitEntity, dt: number): void {
    if (u.hitFlash > 0) {
      u.hitFlash = Math.max(0, u.hitFlash - dt * 4.2);
      u.rig.flashMaterials.forEach((m) => {
        m.emissive.setHex(0xb84324);
        m.emissiveIntensity = u.hitFlash * 0.65;
      });
    } else {
      u.rig.flashMaterials.forEach((m) => {
        m.emissiveIntensity = 0;
      });
    }
  }

  private updateArrows(dt: number): void {
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= dt;
      if (a.life <= 0) {
        this.worldGroup.remove(a.mesh);
        this.arrows.splice(i, 1);
        continue;
      }
      if (a.stuck) continue;

      a.vel.y -= 14.5 * dt;
      a.pos.addScaledVector(a.vel, dt);
      a.mesh.position.copy(a.pos);
      _v1.copy(a.pos).add(a.vel);
      a.mesh.lookAt(_v1);

      // Ground impact
      const gy = groundHeightAt(a.pos.x, a.pos.z, this.mapId);
      if (a.pos.y <= gy) {
        a.pos.y = gy;
        a.stuck = true;
        a.life = Math.min(a.life, 2.2);
        continue;
      }

      // Check collision with opposing units
      for (const u of this.units) {
        if (!u.alive || u.team === a.team) continue;
        const hitY = u.pos.y + (u.horseRig && (!u.isPlayer || this.playerMounted) ? 1.8 : 1.15);
        const dx = a.pos.x - u.pos.x;
        const dz = a.pos.z - u.pos.z;
        const dy = a.pos.y - hitY;
        if (dx * dx + dz * dz < 0.72 && Math.abs(dy) < 1.15) {
          const isHeadshot = dy > 0.62;
          const attacker = this.units.find((x) => x.id === a.ownerId) || null;
          const dmg = Math.round(a.damage * (isHeadshot ? 1.75 : 1.0));
          this.applyDamage(u, dmg, attacker, 'Yay ve Ok', isHeadshot ? 'Kafadan!' : '');
          if (attacker?.isPlayer) audioEngine.playSwordHit(isHeadshot);
          this.spawnSparks(a.pos.x, a.pos.y, a.pos.z, 5, 0xf2d38a);
          a.life = 0;
          break;
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.worldGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      pt.vel.y -= pt.gravity * dt;
      pt.pos.addScaledVector(pt.vel, dt);
      pt.mesh.position.copy(pt.pos);
      const ratio = pt.life / pt.maxLife;
      pt.mesh.scale.setScalar(pt.scale0 * (pt.gravity < 0 ? 1 + (1 - ratio) * 1.6 : ratio));
    }
  }

  private updateCamera(dt: number): void {
    const p = this.playerUnit;
    if (!p) return;

    // FOV boost when galloping or zoom when drawing bow!
    const speed = Math.hypot(p.vel.x, p.vel.z);
    const targetFov = this.playerDrawingBow
      ? 47
      : this.playerMounted && speed > 10
      ? 70
      : 62;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    this.camera.updateProjectionMatrix();

    const eyeY = p.pos.y + (this.playerMounted ? 2.85 : 1.85);

    if (this.cameraMode === 'first') {
      _desiredCamPos.set(p.pos.x, eyeY, p.pos.z);
      const cosP = Math.cos(this.camPitch);
      _camTarget.set(
        p.pos.x - Math.sin(this.camYaw) * cosP * 18,
        eyeY - Math.sin(this.camPitch) * 18,
        p.pos.z - Math.cos(this.camYaw) * cosP * 18
      );
      this.camera.position.copy(_desiredCamPos);
      this.camera.lookAt(_camTarget);
      p.rig.group.visible = false;
    } else {
      p.rig.group.visible = true;
      const dist = this.playerDrawingBow ? 4.2 : this.playerMounted ? 7.6 : 5.4;
      const height = this.playerMounted ? 3.2 : 2.35;
      const cosP = Math.cos(this.camPitch);
      _desiredCamPos.set(
        p.pos.x + Math.sin(this.camYaw) * cosP * dist + Math.cos(this.camYaw) * 0.65,
        Math.max(
          groundHeightAt(p.pos.x, p.pos.z, this.mapId) + 1.4,
          eyeY + Math.sin(this.camPitch) * dist + height * 0.35
        ),
        p.pos.z + Math.cos(this.camYaw) * cosP * dist - Math.sin(this.camYaw) * 0.65
      );
      _camTarget.set(
        p.pos.x - Math.sin(this.camYaw) * 8,
        eyeY - Math.sin(this.camPitch) * 6,
        p.pos.z - Math.cos(this.camYaw) * 8
      );

      this.currentCamPos.lerp(_desiredCamPos, 1 - Math.exp(-12 * dt));
      this.currentCamLook.lerp(_camTarget, 1 - Math.exp(-14 * dt));
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentCamLook);
    }

    // Keep shadow frustum centered near player
    this.sunLight.position.set(p.pos.x + 54, 72, p.pos.z + 40);
    this.sunLight.target.position.set(p.pos.x, 0, p.pos.z);
    this.sunLight.target.updateMatrixWorld();
  }

  private finishBattle(victory: boolean): void {
    this.mode = 'ended';
    this.releasePointerLock();
    if (victory) audioEngine.playVictoryFanfare();
    else audioEngine.playDefeatToll();

    const aliveAlly: TroopCounts = { infantry: 0, archer: 0, cavalry: 0 };
    this.units.forEach((u) => {
      if (u.team === 'ally' && !u.isPlayer && u.alive) {
        aliveAlly[u.type]++;
      }
    });
    const allyLosses: TroopCounts = {
      infantry: Math.max(0, this.initialAllyCounts.infantry - aliveAlly.infantry),
      archer: Math.max(0, this.initialAllyCounts.archer - aliveAlly.archer),
      cavalry: Math.max(0, this.initialAllyCounts.cavalry - aliveAlly.cavalry),
    };
    const enemyDefeated = this.units.filter((u) => u.team === 'enemy' && !u.alive).length;

    const goldEarned = victory
      ? 140 + enemyDefeated * 26 + this.playerKills * 18
      : Math.max(30, this.playerKills * 14);
    const renownEarned = victory ? 18 + this.playerKills * 3 : Math.max(2, this.playerKills);

    this.callbacks.onBattleEnd({
      victory,
      settlementId: this.config?.settlementId ?? null,
      banditId: this.config?.banditId ?? null,
      lordId: this.config?.lordId ?? null,
      settlementName: this.config?.settlementName ?? 'Meydan Savaşı',
      isCampaign: this.config?.isCampaign ?? false,
      isBanditBattle: this.config?.isBanditBattle ?? false,
      isLordBattle: this.config?.isLordBattle ?? false,
      playerKills: this.playerKills,
      allyLosses,
      enemyDefeated,
      goldEarned,
      renownEarned,
      rescuedTroops: victory && (this.config?.isBanditBattle || this.config?.isLordBattle) ? 1 : 0,
      durationSec: Math.round(this.battleElapsed),
    });
  }

  private dampAngle(current: number, target: number, lambda: number, dt: number): number {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * (1 - Math.exp(-lambda * dt));
  }

  private emitHUD(): void {
    const p = this.playerUnit;
    const allyCounts: TroopCounts = { infantry: 0, archer: 0, cavalry: 0 };
    const enemyCounts: TroopCounts = { infantry: 0, archer: 0, cavalry: 0 };
    let allyAlive = 0;
    let enemyAlive = 0;
    const minimapUnits: BattleHUDState['minimapUnits'] = [];

    for (const u of this.units) {
      if (!u.alive) continue;
      if (u.team === 'ally') {
        allyAlive++;
        if (!u.isPlayer) allyCounts[u.type]++;
      } else {
        enemyAlive++;
        enemyCounts[u.type]++;
      }
      minimapUnits.push({
        x: u.pos.x,
        z: u.pos.z,
        team: u.isPlayer ? 'player' : u.team,
        type: u.type,
      });
    }

    const now = performance.now();
    this.killFeed = this.killFeed.filter((k) => now - k.timestamp < 5500);
    if (this.lastDamage && now - this.lastDamage.timestamp > 1100) {
      this.lastDamage = null;
    }

    const speedKmh = p ? Math.round(Math.hypot(p.vel.x, p.vel.z) * 3.6) : 0;
    const nearHorse = Boolean(
      p && !this.playerMounted && p.pos.distanceTo(this.playerHorsePos) <= 4.2 && this.playerHorseHp > 0
    );

    this.callbacks.onHUDUpdate({
      allyAlive,
      allyTotal: this.allyTotal,
      enemyAlive,
      enemyTotal: this.enemyTotal,
      allyCounts,
      enemyCounts,
      playerHp: p ? Math.ceil(p.hp) : 0,
      playerMaxHp: p ? p.maxHp : 100,
      horseHp: Math.ceil(this.playerHorseHp),
      horseMaxHp: this.playerHorseMaxHp,
      mounted: this.playerMounted,
      nearHorse,
      speedKmh,
      weaponSlot: this.playerWeapon,
      arrowsLeft: this.playerArrows,
      bowCharge: this.playerBowCharge,
      blocking: this.playerBlocking,
      attackCooldownRatio: p ? Math.min(1, p.cooldown / p.cooldownDuration) : 0,
      cameraMode: this.cameraMode,
      selectedGroup: this.selectedGroup,
      currentOrders: { ...this.orders },
      playerKills: this.playerKills,
      pointerLocked: this.pointerLocked,
      paused: this.paused,
      bannerMessage: this.bannerMessage,
      killFeed: [...this.killFeed],
      lastDamage: this.lastDamage,
      hitFlash: this.playerHitFlash,
      damageIndicator: this.playerBlockFlash,
      battleElapsed: this.battleElapsed,
      minimapUnits,
      playerPos: p ? { x: p.pos.x, z: p.pos.z, yaw: this.camYaw } : { x: 0, z: 0, yaw: 0 },
    });
  }

  public dispose(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();
    this.releasePointerLock();
    this.composer?.dispose();
    this.envTex.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
