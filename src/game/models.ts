import * as THREE from 'three';
import { TroopType } from './types';
import {
  createBannerTexture,
  createChainmailTextureSet,
  createPlateArmorTextureSet,
  createRoofSlateTexture,
  createStoneTextureSet,
  createWoodPlankTexture,
  PBRTextureSet,
} from './textures';

export interface SoldierRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shieldPivot: THREE.Group;
  weaponGroup: THREE.Group;
  swordMesh?: THREE.Group;
  spearMesh?: THREE.Group;
  bowMesh?: THREE.Group;
  plumeMesh?: THREE.Mesh;
  bannerCloth?: THREE.Mesh;
  flashMaterials: THREE.MeshStandardMaterial[];
}

export interface HorseRig {
  group: THREE.Group;
  body: THREE.Group;
  neck: THREE.Group;
  tail: THREE.Mesh;
  legs: THREE.Group[];
  saddleMount: THREE.Group;
}

export interface CastleBuildResult {
  group: THREE.Group;
  brazierFlames: THREE.Mesh[];
  brazierLights: THREE.PointLight[];
}

let cachedPlateSet: PBRTextureSet | null = null;
let cachedMailSet: PBRTextureSet | null = null;
let cachedStoneSet: PBRTextureSet | null = null;
let cachedSlateTex: THREE.CanvasTexture | null = null;
let cachedWoodTex: THREE.CanvasTexture | null = null;
const bannerTexCache = new Map<string, THREE.CanvasTexture>();

export function initModelTextures(maxAnisotropy: number): void {
  if (!cachedPlateSet) cachedPlateSet = createPlateArmorTextureSet(maxAnisotropy, 0xd0d8e0);
  if (!cachedMailSet) cachedMailSet = createChainmailTextureSet(maxAnisotropy);
  if (!cachedStoneSet) cachedStoneSet = createStoneTextureSet(maxAnisotropy);
  if (!cachedSlateTex) cachedSlateTex = createRoofSlateTexture(maxAnisotropy);
  if (!cachedWoodTex) cachedWoodTex = createWoodPlankTexture(maxAnisotropy);
}

function getBannerTex(
  primaryHex: string,
  secondaryHex: string,
  pattern = 'chevron',
  emblem = 'diamond'
): THREE.CanvasTexture {
  const key = `${primaryHex}_${secondaryHex}_${pattern}_${emblem}`;
  if (!bannerTexCache.has(key)) {
    bannerTexCache.set(key, createBannerTexture(primaryHex, secondaryHex, pattern, emblem));
  }
  return bannerTexCache.get(key)!;
}

// Sculpted anatomical LatheGeometry heroic V-tapered cuirass torso
const cuirassGeo = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.01, -0.34),
    new THREE.Vector2(0.24, -0.32),
    new THREE.Vector2(0.2, -0.14), // narrow athletic waist
    new THREE.Vector2(0.23, 0.04),
    new THREE.Vector2(0.29, 0.22), // broad chest / pectoral curve
    new THREE.Vector2(0.27, 0.34), // shoulder taper
    new THREE.Vector2(0.11, 0.39), // neck base
    new THREE.Vector2(0.01, 0.39),
  ],
  14
);

const tassetSkirtGeo = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.32, -0.26),
    new THREE.Vector2(0.28, -0.06),
    new THREE.Vector2(0.22, 0.16),
    new THREE.Vector2(0.19, 0.22),
  ],
  12
);

const kettleHelmGeo = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.26, -0.06), // wide flared steel brim
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.195, 0.09),
    new THREE.Vector2(0.14, 0.18),
    new THREE.Vector2(0.03, 0.23),
    new THREE.Vector2(0.0, 0.24),
  ],
  14
);

const sharedGeo = {
  neck: new THREE.CylinderGeometry(0.072, 0.09, 0.14, 10),
  head: new THREE.SphereGeometry(0.145, 14, 12),
  jaw: new THREE.SphereGeometry(0.115, 10, 8),
  eye: new THREE.SphereGeometry(0.017, 6, 6),
  nose: new THREE.ConeGeometry(0.022, 0.065, 5),
  beard: new THREE.ConeGeometry(0.115, 0.16, 10),
  thigh: new THREE.CapsuleGeometry(0.088, 0.26, 5, 10),
  shin: new THREE.CapsuleGeometry(0.072, 0.27, 5, 10),
  kneeCap: new THREE.SphereGeometry(0.08, 10, 8),
  foot: new THREE.CapsuleGeometry(0.062, 0.12, 4, 8),
  upperArm: new THREE.CapsuleGeometry(0.068, 0.19, 5, 10),
  elbow: new THREE.SphereGeometry(0.068, 8, 6),
  forearm: new THREE.CapsuleGeometry(0.058, 0.18, 5, 10),
  hand: new THREE.SphereGeometry(0.056, 8, 6),
  pauldronDome: new THREE.SphereGeometry(0.14, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
  helmDome: new THREE.SphereGeometry(0.172, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
  helmRim: new THREE.TorusGeometry(0.172, 0.02, 6, 16),
  aventail: new THREE.CylinderGeometry(0.162, 0.21, 0.19, 12),
  visor: new THREE.ConeGeometry(0.115, 0.18, 6),
  plume: new THREE.CapsuleGeometry(0.036, 0.26, 4, 8),
  blade: new THREE.BoxGeometry(0.034, 0.98, 0.105),
  fuller: new THREE.BoxGeometry(0.044, 0.68, 0.022),
  guard: new THREE.BoxGeometry(0.3, 0.042, 0.062),
  hilt: new THREE.CylinderGeometry(0.024, 0.026, 0.24, 8),
  pommel: new THREE.CylinderGeometry(0.048, 0.048, 0.036, 10),
  spearShaft: new THREE.CylinderGeometry(0.024, 0.028, 2.9, 8),
  spearTip: new THREE.ConeGeometry(0.064, 0.44, 6),
  bowArc: new THREE.TorusGeometry(0.46, 0.026, 6, 14, Math.PI * 1.15),
  bowString: new THREE.CylinderGeometry(0.008, 0.008, 0.92, 4),
  quiver: new THREE.CylinderGeometry(0.082, 0.065, 0.56, 8),
  bannerPole: new THREE.CylinderGeometry(0.028, 0.034, 3.85, 8),
  bannerCloth: new THREE.PlaneGeometry(0.84, 1.48, 5, 5),
  // Organic horse anatomy pieces
  horseBarrel: new THREE.CapsuleGeometry(0.39, 1.15, 8, 14),
  horseNeck: new THREE.CapsuleGeometry(0.22, 0.66, 7, 12),
  horseHead: new THREE.CapsuleGeometry(0.145, 0.36, 6, 10),
  horseLegUpper: new THREE.CapsuleGeometry(0.088, 0.32, 5, 8),
  horseLegLower: new THREE.CapsuleGeometry(0.062, 0.32, 5, 8),
};

function createShieldShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.34, 0.45);
  s.lineTo(0.34, 0.45);
  s.lineTo(0.34, 0.06);
  s.quadraticCurveTo(0.28, -0.35, 0, -0.54);
  s.quadraticCurveTo(-0.28, -0.35, -0.34, 0.06);
  s.closePath();
  return s;
}

const shieldGeo = new THREE.ExtrudeGeometry(createShieldShape(), {
  depth: 0.038,
  bevelEnabled: true,
  bevelThickness: 0.016,
  bevelSize: 0.015,
  bevelSegments: 2,
});
shieldGeo.center();

const shieldRimGeo = new THREE.ExtrudeGeometry(createShieldShape(), {
  depth: 0.048,
  bevelEnabled: false,
});
shieldRimGeo.center();

export function buildSoldierRig(options: {
  primaryColor: number;
  secondaryColor: number;
  primaryHex: string;
  secondaryHex: string;
  bannerPattern?: string;
  bannerEmblem?: string;
  troopType: TroopType;
  isPlayer?: boolean;
  isLord?: boolean;
  isStandardBearer?: boolean;
  armorTier?: number;
}): SoldierRig {
  initModelTextures(4);

  const {
    primaryColor,
    secondaryColor,
    primaryHex,
    secondaryHex,
    bannerPattern = 'chevron',
    bannerEmblem = 'diamond',
    troopType,
    isPlayer = false,
    isLord = false,
    isStandardBearer = false,
    armorTier = 1,
  } = options;

  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const flashMaterials: THREE.MeshStandardMaterial[] = [];

  const isHeavy = isPlayer || isLord || troopType === 'cavalry' || troopType === 'infantry';
  const steelTint = isPlayer || isLord
    ? armorTier >= 4 || isLord
      ? 0xeaf0f6
      : armorTier >= 3
      ? 0xd2dae2
      : 0xb6bec8
    : troopType === 'cavalry'
    ? 0xc8d0d8
    : 0xa7b0ba;

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: steelTint,
    map: cachedPlateSet?.map ?? null,
    bumpMap: cachedPlateSet?.bumpMap ?? null,
    bumpScale: 0.036,
    roughness: isPlayer || isLord ? 0.16 : 0.24,
    metalness: 0.95,
    clearcoat: isPlayer || isLord ? 0.65 : 0.28,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.55,
  });

  const mailMat = new THREE.MeshStandardMaterial({
    color: 0xb6bec8,
    map: cachedMailSet?.map ?? null,
    bumpMap: cachedMailSet?.bumpMap ?? null,
    bumpScale: 0.052,
    roughness: 0.38,
    metalness: 0.88,
    envMapIntensity: 1.35,
  });

  const tunicMat = new THREE.MeshPhysicalMaterial({
    color: primaryColor,
    roughness: 0.86,
    metalness: 0.04,
    sheen: 0.55,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(secondaryColor),
  });

  const trimMat = new THREE.MeshPhysicalMaterial({
    color: secondaryColor,
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.45,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.55,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618,
    roughness: 0.72,
    metalness: 0.08,
  });

  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x2f343c,
    roughness: 0.36,
    metalness: 0.88,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd4a480,
    roughness: 0.68,
    metalness: 0.02,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x2f2118,
    roughness: 0.9,
    metalness: 0.02,
  });

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xe6ecf2,
    roughness: 0.14,
    metalness: 0.97,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x614026,
    map: cachedWoodTex ?? null,
    roughness: 0.84,
    metalness: 0.04,
  });

  flashMaterials.push(tunicMat, steelMat);

  // Two-segment articulated human legs with thigh, knee cop, shin greave & shaped boot
  const buildLeg = (xPos: number) => {
    const hip = new THREE.Group();
    hip.position.set(xPos, 0.82, 0);

    const thigh = new THREE.Mesh(sharedGeo.thigh, troopType === 'archer' ? leatherMat : mailMat);
    thigh.position.set(0, -0.2, 0);
    thigh.castShadow = true;

    const knee = new THREE.Mesh(sharedGeo.kneeCap, isHeavy ? steelMat : leatherMat);
    knee.position.set(0, -0.4, -0.025);

    const shin = new THREE.Mesh(sharedGeo.shin, isHeavy ? steelMat : leatherMat);
    shin.position.set(0, -0.59, 0.01);
    shin.castShadow = true;

    const foot = new THREE.Mesh(sharedGeo.foot, isPlayer || isLord || troopType === 'cavalry' ? steelMat : leatherMat);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, -0.77, -0.06);

    hip.add(thigh, knee, shin, foot);
    return hip;
  };

  const leftLeg = buildLeg(-0.13);
  const rightLeg = buildLeg(0.13);
  bodyGroup.add(leftLeg, rightLeg);

  // Flared heraldic surcoat skirt + steel tassets
  const skirt = new THREE.Mesh(tassetSkirtGeo, tunicMat);
  skirt.position.set(0, 0.88, 0);
  skirt.scale.set(1.04, 1.0, 0.88);
  skirt.castShadow = true;
  const skirtHem = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.022, 6, 16), trimMat);
  skirtHem.rotation.x = Math.PI / 2;
  skirtHem.position.set(0, 0.62, 0);
  skirtHem.scale.set(1.04, 0.88, 1);
  bodyGroup.add(skirt, skirtHem);

  // Heroic V-tapered forged steel cuirass
  const torso = new THREE.Mesh(cuirassGeo, troopType === 'archer' ? leatherMat : steelMat);
  torso.position.set(0, 1.24, 0);
  torso.scale.set(1.08, 1.02, 0.84);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Heraldic front tabard banner panel + belted waist + baldric strap
  const tabard = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.56, 0.045),
    new THREE.MeshStandardMaterial({
      map: getBannerTex(primaryHex, secondaryHex, bannerPattern, bannerEmblem),
      roughness: 0.78,
    })
  );
  tabard.position.set(0, 1.22, -0.225);
  bodyGroup.add(tabard);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.032, 8, 16), leatherMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 1.04, 0);
  belt.scale.set(1.08, 0.88, 1);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.05), trimMat);
  buckle.position.set(0, 1.04, -0.22);
  bodyGroup.add(belt, buckle);

  // Shoulder strap baldric
  const baldric = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.62, 0.45), leatherMat);
  baldric.position.set(0, 1.29, 0);
  baldric.rotation.z = 0.54;
  bodyGroup.add(baldric);

  // Layered domed shoulder pauldrons
  const addPauldron = (side: -1 | 1) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(side * 0.34, 1.48, 0);
    if (troopType === 'archer') {
      const lCap = new THREE.Mesh(sharedGeo.pauldronDome, leatherMat);
      lCap.scale.set(0.9, 0.72, 0.9);
      lCap.rotation.z = side * -0.45;
      pGroup.add(lCap);
    } else {
      const p1 = new THREE.Mesh(sharedGeo.pauldronDome, steelMat);
      p1.scale.set(1.12, 0.95, 1.06);
      p1.rotation.z = side * -0.5;
      p1.castShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 6, 12), trimMat);
      rim.rotation.x = Math.PI / 2;
      rim.rotation.y = side * -0.42;
      rim.position.set(side * 0.04, -0.02, 0);
      pGroup.add(p1, rim);
    }
    bodyGroup.add(pGroup);
  };
  addPauldron(-1);
  addPauldron(1);

  // Flowing cloak for Player & Enemy Lords
  if (isPlayer || isLord) {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 1.08, 0.04),
      new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.88, metalness: 0.05 })
    );
    cape.position.set(0, 1.08, 0.25);
    cape.rotation.x = 0.16;
    cape.castShadow = true;
    const claspL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), trimMat);
    claspL.position.set(-0.2, 1.54, -0.18);
    const claspR = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), trimMat);
    claspR.position.set(0.2, 1.54, -0.18);
    bodyGroup.add(cape, claspL, claspR);
  }

  // Archer quiver of feathered arrows
  if (troopType === 'archer' && !isPlayer) {
    const quiver = new THREE.Mesh(sharedGeo.quiver, leatherMat);
    quiver.position.set(0.14, 1.38, 0.24);
    quiver.rotation.z = -0.34;
    for (let f = -1; f <= 1; f++) {
      const fletch = new THREE.Mesh(
        new THREE.BoxGeometry(0.026, 0.14, 0.026),
        new THREE.MeshStandardMaterial({ color: f === 0 ? 0xe9ddca : primaryColor, roughness: 0.9 })
      );
      fletch.position.set(f * 0.032, 0.3, 0);
      quiver.add(fletch);
    }
    bodyGroup.add(quiver);
  }

  // Sculpted Human Head & Face with neck, brow, eyes, nose & beard
  const neck = new THREE.Mesh(sharedGeo.neck, skinMat);
  neck.position.set(0, 1.62, 0);
  bodyGroup.add(neck);

  const head = new THREE.Mesh(sharedGeo.head, skinMat);
  head.position.set(0, 1.77, 0);
  head.scale.set(0.95, 1.06, 1.02);
  head.castShadow = true;
  const jaw = new THREE.Mesh(sharedGeo.jaw, skinMat);
  jaw.position.set(0, 1.68, -0.02);
  jaw.scale.set(0.95, 0.9, 0.96);
  const nose = new THREE.Mesh(sharedGeo.nose, skinMat);
  nose.rotation.x = -Math.PI / 2.2;
  nose.position.set(0, 1.755, -0.155);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1610 });
  const eyeL = new THREE.Mesh(sharedGeo.eye, eyeMat);
  eyeL.position.set(-0.048, 1.785, -0.132);
  const eyeR = new THREE.Mesh(sharedGeo.eye, eyeMat);
  eyeR.position.set(0.048, 1.785, -0.132);
  bodyGroup.add(head, jaw, nose, eyeL, eyeR);

  // Rugged beard on infantry & archers
  if (!isPlayer && troopType !== 'cavalry') {
    const beard = new THREE.Mesh(sharedGeo.beard, hairMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 1.655, -0.055);
    bodyGroup.add(beard);
  }

  // Mail aventail protecting neck & jaw
  if (isHeavy) {
    const aventail = new THREE.Mesh(sharedGeo.aventail, mailMat);
    aventail.position.set(0, 1.62, 0.01);
    bodyGroup.add(aventail);
  }

  // Distinct Sculpted Helmets
  let plumeMesh: THREE.Mesh | undefined;
  if (isPlayer || isLord || troopType === 'cavalry') {
    // Knightly Bascinet / Sallet Helm with pointed visor snout & brass crown
    const dome = new THREE.Mesh(sharedGeo.helmDome, steelMat);
    dome.position.set(0, 1.81, 0);
    dome.castShadow = true;
    const crownBand = new THREE.Mesh(sharedGeo.helmRim, trimMat);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.set(0, 1.84, 0);
    const visor = new THREE.Mesh(sharedGeo.visor, steelMat);
    visor.rotation.x = -Math.PI / 2;
    visor.position.set(0, 1.76, -0.15);
    const slit = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.022, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x0d0d0d })
    );
    slit.position.set(0, 1.785, -0.185);
    bodyGroup.add(dome, crownBand, visor, slit);

    // Extra golden crown spikes for enemy Lords!
    if (isLord) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 5), trimMat);
        spike.position.set(Math.sin(a) * 0.165, 1.9, Math.cos(a) * 0.165);
        bodyGroup.add(spike);
      }
    }

    plumeMesh = new THREE.Mesh(
      sharedGeo.plume,
      new THREE.MeshStandardMaterial({
        color: isPlayer || isLord ? secondaryColor : primaryColor,
        roughness: 0.8,
        metalness: 0.06,
      })
    );
    plumeMesh.position.set(0, 2.02, 0.12);
    plumeMesh.rotation.x = Math.PI / 2.6;
    bodyGroup.add(plumeMesh);
  } else if (troopType === 'infantry') {
    // Classic flared medieval Kettle / Spangenhelm
    const kHelm = new THREE.Mesh(kettleHelmGeo, steelMat);
    kHelm.position.set(0, 1.83, 0);
    kHelm.castShadow = true;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.032, 0.04), trimMat);
    strap.position.set(0, 1.94, 0);
    bodyGroup.add(kHelm, strap);
  } else {
    // Archer leather hood / steel skullcap
    const cap = new THREE.Mesh(sharedGeo.helmDome, leatherMat);
    cap.position.set(0, 1.82, 0.01);
    cap.castShadow = true;
    const rim = new THREE.Mesh(sharedGeo.helmRim, trimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 1.82, 0);
    rim.scale.setScalar(0.95);
    bodyGroup.add(cap, rim);
  }

  // Two-segment articulated human arms (shoulder -> upper arm -> elbow -> vambrace -> hand)
  const buildArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, 1.46, 0);
    const upper = new THREE.Mesh(sharedGeo.upperArm, troopType === 'archer' ? tunicMat : mailMat);
    upper.position.set(0, -0.15, 0);
    upper.castShadow = true;
    const elbow = new THREE.Mesh(sharedGeo.elbow, isHeavy ? steelMat : leatherMat);
    elbow.position.set(0, -0.29, 0);
    const fore = new THREE.Mesh(sharedGeo.forearm, isHeavy ? steelMat : leatherMat);
    fore.position.set(0, -0.44, -0.02);
    const hand = new THREE.Mesh(sharedGeo.hand, isHeavy ? steelMat : skinMat);
    hand.position.set(0, -0.58, -0.03);
    arm.add(upper, elbow, fore, hand);
    return arm;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyGroup.add(leftArm, rightArm);

  // Heraldic Kite Shield with Iron Rim
  const shieldPivot = new THREE.Group();
  shieldPivot.position.set(-0.15, -0.36, -0.16);
  const shieldFrontMat = new THREE.MeshStandardMaterial({
    map: getBannerTex(primaryHex, secondaryHex, bannerPattern, bannerEmblem),
    roughness: 0.62,
    metalness: 0.14,
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldFrontMat);
  shieldMesh.scale.set(0.82, 0.82, 0.82);
  shieldMesh.castShadow = true;
  const shieldRim = new THREE.Mesh(shieldRimGeo, darkIronMat);
  shieldRim.scale.set(0.86, 0.86, 0.65);
  shieldRim.position.set(0, 0, 0.006);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), trimMat);
  boss.scale.set(1, 1, 0.65);
  boss.position.set(0, 0.04, -0.04);
  shieldPivot.add(shieldRim, shieldMesh, boss);
  shieldPivot.visible = isPlayer || isLord || troopType === 'infantry' || troopType === 'cavalry';
  leftArm.add(shieldPivot);

  // Weapons
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.54, -0.08);
  weaponGroup.rotation.x = -Math.PI * 0.42;
  rightArm.add(weaponGroup);

  const swordMesh = new THREE.Group();
  const blade = new THREE.Mesh(sharedGeo.blade, bladeMat);
  blade.position.set(0, 0.55, 0);
  blade.castShadow = true;
  const fuller = new THREE.Mesh(sharedGeo.fuller, darkIronMat);
  fuller.position.set(0, 0.46, 0);
  const guard = new THREE.Mesh(sharedGeo.guard, trimMat);
  guard.position.set(0, 0.06, 0);
  const hilt = new THREE.Mesh(sharedGeo.hilt, leatherMat);
  hilt.position.set(0, -0.08, 0);
  const pommel = new THREE.Mesh(sharedGeo.pommel, trimMat);
  pommel.rotation.x = Math.PI / 2;
  pommel.position.set(0, -0.22, 0);
  swordMesh.add(blade, fuller, guard, hilt, pommel);
  weaponGroup.add(swordMesh);

  const spearMesh = new THREE.Group();
  const shaft = new THREE.Mesh(sharedGeo.spearShaft, woodMat);
  shaft.position.set(0, 0.85, 0);
  const tip = new THREE.Mesh(sharedGeo.spearTip, bladeMat);
  tip.position.set(0, 2.48, 0);
  const pennant = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.58),
    new THREE.MeshStandardMaterial({
      map: getBannerTex(primaryHex, secondaryHex, bannerPattern, bannerEmblem),
      side: THREE.DoubleSide,
      roughness: 0.8,
    })
  );
  pennant.position.set(0.19, 1.94, 0);
  spearMesh.add(shaft, tip, pennant);
  spearMesh.visible = troopType === 'cavalry' && !isPlayer;
  weaponGroup.add(spearMesh);

  const bowMesh = new THREE.Group();
  const arc = new THREE.Mesh(sharedGeo.bowArc, woodMat);
  arc.rotation.z = Math.PI * 0.92;
  arc.rotation.y = Math.PI * 0.5;
  const str = new THREE.Mesh(sharedGeo.bowString, trimMat);
  str.position.set(0, 0, 0.14);
  bowMesh.add(arc, str);
  bowMesh.rotation.x = Math.PI * 0.45;
  bowMesh.visible = troopType === 'archer' && !isPlayer;
  leftArm.add(bowMesh);

  if (isPlayer || isLord) {
    swordMesh.visible = true;
    spearMesh.visible = false;
    bowMesh.visible = false;
  } else if (troopType === 'archer') {
    swordMesh.visible = false;
    spearMesh.visible = false;
    bowMesh.visible = true;
  } else if (troopType === 'cavalry') {
    swordMesh.visible = false;
    spearMesh.visible = true;
    bowMesh.visible = false;
  }

  let bannerCloth: THREE.Mesh | undefined;
  if (isStandardBearer || isLord) {
    const pole = new THREE.Mesh(sharedGeo.bannerPole, woodMat);
    pole.position.set(-0.34, 2.08, 0.25);
    pole.castShadow = true;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.3, 6), trimMat);
    finial.position.set(0, 2.05, 0);
    pole.add(finial);

    bannerCloth = new THREE.Mesh(
      sharedGeo.bannerCloth.clone(),
      new THREE.MeshStandardMaterial({
        map: getBannerTex(primaryHex, secondaryHex, bannerPattern, bannerEmblem),
        side: THREE.DoubleSide,
        roughness: 0.78,
        metalness: 0.08,
      })
    );
    bannerCloth.position.set(0.42, 1.22, 0);
    pole.add(bannerCloth);
    bodyGroup.add(pole);
  }

  return {
    group,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shieldPivot,
    weaponGroup,
    swordMesh,
    spearMesh,
    bowMesh,
    plumeMesh,
    bannerCloth,
    flashMaterials,
  };
}

export function buildHorseRig(options: {
  coatColor: number;
  caparisonColor: number;
  trimColor: number;
}): HorseRig {
  initModelTextures(4);
  const { coatColor, caparisonColor, trimColor } = options;

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const coatMat = new THREE.MeshStandardMaterial({
    color: coatColor,
    roughness: 0.7,
    metalness: 0.05,
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: 0x1b1510,
    roughness: 0.9,
    metalness: 0.02,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x422a17,
    roughness: 0.8,
    metalness: 0.08,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: caparisonColor,
    roughness: 0.84,
    metalness: 0.04,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xc2cbd4,
    map: cachedPlateSet?.map ?? null,
    bumpMap: cachedPlateSet?.bumpMap ?? null,
    bumpScale: 0.025,
    roughness: 0.24,
    metalness: 0.92,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.28,
    metalness: 0.84,
  });
  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0x1f1b17,
    roughness: 0.62,
    metalness: 0.14,
  });

  // Smooth organic rounded barrel torso
  const barrel = new THREE.Mesh(sharedGeo.horseBarrel, coatMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 1.24, 0);
  barrel.scale.set(0.95, 1.0, 0.92);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  body.add(barrel);

  // Armored Steel Peytral (chest barding)
  const peytral = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.42, 0.42, 12, 1, false, Math.PI * 0.55, Math.PI * 0.9),
    steelMat
  );
  peytral.position.set(0, 1.24, -0.78);
  peytral.rotation.y = Math.PI / 2;
  const peytralTrim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.055, 0.34), goldMat);
  peytralTrim.position.set(0, 1.04, -0.98);
  body.add(peytral, peytralTrim);

  // Draped embroidered caparison
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.64, 1.32), clothMat);
  cloth.position.set(0, 1.24, 0.08);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.07, 1.34), goldMat);
  trim.position.set(0, 0.93, 0.08);
  body.add(cloth, trim);

  // Saddle with cantle, pommel & brass stirrups
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.66), leatherMat);
  saddle.position.set(0, 1.62, 0.06);
  const cantle = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.1), leatherMat);
  cantle.position.set(0, 1.76, 0.35);
  const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.09), leatherMat);
  pommel.position.set(0, 1.73, -0.24);
  body.add(saddle, cantle, pommel);

  [-0.42, 0.42].forEach((sx) => {
    const stirrup = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.14), goldMat);
    stirrup.position.set(sx, 1.14, -0.05);
    body.add(stirrup);
  });

  const saddleMount = new THREE.Group();
  saddleMount.position.set(0, 1.16, 0.04);
  body.add(saddleMount);

  // Arched muscular neck + smooth sculpted horse head + chanfron armor
  const neck = new THREE.Group();
  neck.position.set(0, 1.44, -0.78);
  neck.rotation.x = -0.48;
  const neckMesh = new THREE.Mesh(sharedGeo.horseNeck, coatMat);
  neckMesh.position.set(0, 0.36, 0);
  neckMesh.castShadow = true;
  const mane = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.68, 4, 8), maneMat);
  mane.position.set(0, 0.38, 0.22);
  neck.add(neckMesh, mane);

  const head = new THREE.Mesh(sharedGeo.horseHead, coatMat);
  head.position.set(0, 0.82, -0.22);
  head.rotation.x = Math.PI * 0.68;
  head.castShadow = true;

  const chanfron = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.54), steelMat);
  chanfron.position.set(0, 0.89, -0.29);
  chanfron.rotation.x = 0.82;
  const chanfronRidge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.1, 0.42), goldMat);
  chanfronRidge.position.set(0, 0.92, -0.29);
  chanfronRidge.rotation.x = 0.82;

  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), coatMat);
  earL.position.set(-0.09, 0.99, 0.02);
  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), coatMat);
  earR.position.set(0.09, 0.99, 0.02);
  neck.add(head, chanfron, chanfronRidge, earL, earR);
  body.add(neck);

  // Flowing tail
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.72, 4, 8), maneMat);
  tail.position.set(0, 1.0, 1.12);
  tail.rotation.x = 0.32;
  body.add(tail);

  // Two-segment tapered horse legs
  const legOffsets: Array<[number, number]> = [
    [-0.24, -0.66],
    [0.24, -0.66],
    [-0.24, 0.66],
    [0.24, 0.66],
  ];
  const legs: THREE.Group[] = [];
  legOffsets.forEach(([lx, lz]) => {
    const leg = new THREE.Group();
    leg.position.set(lx, 0.94, lz);
    const upper = new THREE.Mesh(sharedGeo.horseLegUpper, coatMat);
    upper.position.set(0, -0.22, 0);
    upper.castShadow = true;
    const lower = new THREE.Mesh(sharedGeo.horseLegLower, coatMat);
    lower.position.set(0, -0.62, 0.02);
    lower.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 0.12, 8), hoofMat);
    hoof.position.set(0, -0.88, 0.0);
    leg.add(upper, lower, hoof);
    body.add(leg);
    legs.push(leg);
  });

  return { group, body, neck, tail, legs, saddleMount };
}

export function buildCastleKeep(
  maxAnisotropy: number,
  isSiegeWall: boolean,
  bannerHex = '#9e2622',
  trimHex = '#d4a64a',
  isCity = false,
  bannerPattern = 'chevron',
  bannerEmblem = 'diamond'
): CastleBuildResult {
  initModelTextures(maxAnisotropy);

  const group = new THREE.Group();
  const brazierFlames: THREE.Mesh[] = [];
  const brazierLights: THREE.PointLight[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    map: cachedStoneSet?.map ?? null,
    bumpMap: cachedStoneSet?.bumpMap ?? null,
    bumpScale: 0.18,
    roughnessMap: cachedStoneSet?.roughnessMap ?? null,
    roughness: 0.9,
    metalness: 0.04,
  });

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x514c44,
    bumpMap: cachedStoneSet?.bumpMap ?? null,
    bumpScale: 0.22,
    roughness: 0.95,
    metalness: 0.03,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b4b30,
    map: cachedWoodTex ?? null,
    roughness: 0.88,
    metalness: 0.04,
  });

  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x5c473e,
    map: cachedSlateTex ?? null,
    roughness: 0.78,
    metalness: 0.08,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.36,
    metalness: 0.88,
  });

  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xc8bfa9,
    roughness: 0.92,
    metalness: 0.02,
  });

  const darkSlitMat = new THREE.MeshBasicMaterial({ color: 0x100d0b });

  const flagMat = new THREE.MeshStandardMaterial({
    map: getBannerTex(bannerHex, trimHex, bannerPattern, bannerEmblem),
    side: THREE.DoubleSide,
    roughness: 0.8,
  });

  const addTowerBanner = (x: number, y: number, z: number, scale = 1) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.4 * scale, 6), woodMat);
    pole.position.set(x, y + 2.7 * scale, z);
    const finial = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.45, 6),
      new THREE.MeshStandardMaterial({ color: 0xd9b05c, metalness: 0.85, roughness: 0.25 })
    );
    finial.position.set(0, 2.85 * scale, 0);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.8 * scale, 1.55 * scale), flagMat);
    flag.position.set(1.4 * scale, 1.65 * scale, 0);
    pole.add(finial, flag);
    group.add(pole);
  };

  if (isSiegeWall) {
    const wallH = isCity ? 9.6 : 7.8;
    const plinthL = new THREE.Mesh(new THREE.BoxGeometry(29, 1.8, 5.6), plinthMat);
    plinthL.position.set(-19, 0.9, 0);
    const plinthR = new THREE.Mesh(new THREE.BoxGeometry(29, 1.8, 5.6), plinthMat);
    plinthR.position.set(19, 0.9, 0);
    group.add(plinthL, plinthR);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(28, wallH, 4.6), stoneMat);
    leftWall.position.set(-19, wallH / 2, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(28, wallH, 4.6), stoneMat);
    rightWall.position.set(19, wallH / 2, 0);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    group.add(leftWall, rightWall);

    for (let x = -30; x <= 30; x += 2.6) {
      if (Math.abs(x) < 5.2) continue;
      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.95, 1.1), plinthMat);
      corbel.position.set(x, wallH - 0.35, 2.55);
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.55, 1.05), stoneMat);
      merlon.position.set(x, wallH + 0.8, 2.45);
      merlon.castShadow = true;
      group.add(corbel, merlon);
      if (Math.abs(x) % 5.2 < 1.5) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.25, 1.25), plinthMat);
        cap.position.set(x, wallH + 1.68, 2.45);
        group.add(cap);
      }
    }

    [-19, 19].forEach((wx) => {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(28, 0.45, 5.7), plinthMat);
      lip.position.set(wx, wallH + 0.15, 0.4);
      group.add(lip);
      [-8, 0, 8].forEach((bx) => {
        const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.4, wallH - 1.2, 1.15), plinthMat);
        buttress.position.set(wx + bx, (wallH - 1.2) / 2, 2.55);
        buttress.castShadow = true;
        group.add(buttress);
      });
    });

    const gateBridge = new THREE.Mesh(new THREE.BoxGeometry(11, 3.6, 5.6), stoneMat);
    gateBridge.position.set(0, wallH - 1.2, 0.3);
    gateBridge.castShadow = true;
    const archTrim = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.55, 8, 16, Math.PI), plinthMat);
    archTrim.position.set(0, 4.4, 2.9);
    const gateShadow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.4, 0.5), darkSlitMat);
    gateShadow.position.set(0, 2.7, -0.6);
    group.add(gateBridge, archTrim, gateShadow);

    [-2.75, 2.75].forEach((dx, i) => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 5.0, 0.42), woodMat);
      door.position.set(dx, 2.5, 1.7);
      door.rotation.y = i === 0 ? 0.68 : -0.68;
      [1.2, 0, -1.2].forEach((hy) => {
        const band = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.22, 0.48), ironMat);
        band.position.set(0, hy, 0);
        door.add(band);
      });
      group.add(door);
    });

    const portcullis = new THREE.Group();
    for (let px = -2.8; px <= 2.8; px += 0.93) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), ironMat);
      bar.position.set(px, 5.4, 2.35);
      portcullis.add(bar);
    }
    [4.4, 5.4, 6.4].forEach((py) => {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 0.14), ironMat);
      hBar.position.set(0, py, 2.35);
      portcullis.add(hBar);
    });
    group.add(portcullis);

    [-7.8, 7.8, -33.5, 33.5].forEach((tx, idx) => {
      const isGate = idx < 2;
      const h = (isGate ? 13 : 11) + (isCity ? 2.6 : 0);
      const r = isGate ? 3.45 : 3.0;
      const tz = isGate ? 1.5 : 0;

      const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.45, r + 0.75, 2.4, 14), plinthMat);
      basePlinth.position.set(tx, 1.2, tz);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 14), stoneMat);
      tower.position.set(tx, h / 2, tz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.55, r + 0.05, 1.6, 14), plinthMat);
      crown.position.set(tx, h - 0.5, tz);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(r + 0.9, 4.2, 14), roofMat);
      roof.position.set(tx, h + 2.3, tz);
      roof.castShadow = true;

      [h * 0.42, h * 0.68].forEach((sy) => {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.5, 0.35), darkSlitMat);
        slit.position.set(tx, sy, tz + r + 0.02);
        group.add(slit);
      });

      group.add(basePlinth, tower, crown, roof);
      if (isGate) addTowerBanner(tx, h + 4.1, tz, 1.0);
    });

    [-5.4, 5.4].forEach((bx) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.38, 0.55, 8), ironMat);
      bowl.position.set(bx, 1.55, 4.2);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.4, 6), ironMat);
      post.position.set(bx, 0.7, 4.2);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.95, 7),
        new THREE.MeshBasicMaterial({ color: 0xffa038 })
      );
      flame.position.set(bx, 2.2, 4.2);
      const glow = new THREE.PointLight(0xff8c2b, 5.5, 16, 1.8);
      glow.position.set(bx, 2.6, 4.8);
      group.add(post, bowl, flame, glow);
      brazierFlames.push(flame);
      brazierLights.push(glow);
    });

    if (isCity) {
      const keep = new THREE.Mesh(new THREE.BoxGeometry(15, 20, 12), stoneMat);
      keep.position.set(0, 10, -18);
      keep.castShadow = true;
      keep.receiveShadow = true;
      const keepCrown = new THREE.Mesh(new THREE.BoxGeometry(16, 1.5, 13), plinthMat);
      keepCrown.position.set(0, 19.6, -18);
      const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(11.6, 6.2, 4), roofMat);
      keepRoof.position.set(0, 23.4, -18);
      keepRoof.rotation.y = Math.PI / 4;
      group.add(keep, keepCrown, keepRoof);
      addTowerBanner(0, 26.1, -18, 1.35);

      [-3.5, 0, 3.5].forEach((wx) => {
        const win = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 2.1, 0.4),
          new THREE.MeshBasicMaterial({ color: 0xf4c878 })
        );
        win.position.set(wx, 14.5, -11.95);
        group.add(win);
      });

      [
        { x: -16, z: -13, h: 7.2, w: 8.5 },
        { x: 16, z: -14, h: 8.0, w: 9.0 },
        { x: -24, z: -18, h: 6.4, w: 7.2 },
        { x: 25, z: -17, h: 6.8, w: 7.4 },
      ].forEach((hSpec) => {
        const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(hSpec.w, 2.6, 7), stoneMat);
        stoneBase.position.set(hSpec.x, 1.3, hSpec.z);
        const upperPlaster = new THREE.Mesh(
          new THREE.BoxGeometry(hSpec.w + 0.5, hSpec.h - 2.6, 7.5),
          plasterMat
        );
        upperPlaster.position.set(hSpec.x, 2.6 + (hSpec.h - 2.6) / 2, hSpec.z);
        const pitchedRoof = new THREE.Mesh(new THREE.ConeGeometry(hSpec.w * 0.72, 3.8, 4), roofMat);
        pitchedRoof.position.set(hSpec.x, hSpec.h + 1.85, hSpec.z);
        pitchedRoof.rotation.y = Math.PI / 4;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(hSpec.w + 0.6, 0.35, 7.6), woodMat);
        beam.position.set(hSpec.x, 2.75, hSpec.z);
        group.add(stoneBase, upperPlaster, beam, pitchedRoof);
      });
    }
  } else {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.4, 10.8), plinthMat);
    plinth.position.set(0, 1.2, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(9.6, 14.5, 9.6), stoneMat);
    base.position.set(0, 7.25, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    const topRing = new THREE.Mesh(new THREE.BoxGeometry(10.9, 1.4, 10.9), plinthMat);
    topRing.position.set(0, 14.4, 0);
    [
      [-4.8, -4.8],
      [4.8, -4.8],
      [-4.8, 4.8],
      [4.8, 4.8],
    ].forEach(([cx, cz]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 14.2, 1.4), plinthMat);
      b.position.set(cx, 7.1, cz);
      b.castShadow = true;
      group.add(b);
    });
    for (let i = -3.8; i <= 3.8; i += 2.5) {
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.6, 1.1), stoneMat);
      m1.position.set(i, 15.8, 4.9);
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.6, 1.1), stoneMat);
      m2.position.set(i, 15.8, -4.9);
      group.add(m1, m2);
    }
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(17, 5.2, 2.4), stoneMat);
    sideWall.position.set(-12.5, 2.6, 1.5);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 4.6, 4), roofMat);
    roof.position.set(0, 17.3, 0);
    roof.rotation.y = Math.PI / 4;
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.8, 4.0, 0.55), woodMat);
    door.position.set(0, 2.0, 4.85);
    const doorArch = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.28, 6, 10, Math.PI), plinthMat);
    doorArch.position.set(0, 3.85, 4.85);
    group.add(plinth, base, topRing, sideWall, roof, door, doorArch);
    addTowerBanner(0, 19.3, 0, 1.15);
  }

  return { group, brazierFlames, brazierLights };
}

export function buildTerrainDecorations(
  scene: THREE.Object3D,
  groundFn: (x: number, z: number) => number,
  mapId: string
): void {
  const treeCount = mapId === 'steppe' ? 42 : 96;
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 3.8, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3523, roughness: 0.92, metalness: 0.02 });
  const leafGeo =
    mapId === 'steppe'
      ? new THREE.DodecahedronGeometry(1.85, 0)
      : new THREE.ConeGeometry(2.2, 5.2, 7);
  const leafMat = new THREE.MeshStandardMaterial({
    color: mapId === 'steppe' ? 0x5d6e35 : 0x355429,
    roughness: 0.86,
    metalness: 0.02,
  });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treeCount);
  trunks.castShadow = true;
  leaves.castShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let attempts = 0;
  while (placed < treeCount && attempts < 1200) {
    attempts++;
    const angle = Math.random() * Math.PI * 2;
    const radius = 38 + Math.random() * 88;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.abs(x) < 28 && Math.abs(z) < 42) continue;
    const y = groundFn(x, z);
    const scale = 0.85 + Math.random() * 0.55;

    dummy.position.set(x, y + 1.8 * scale, z);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(x, y + (mapId === 'steppe' ? 4.1 : 5.4) * scale, z);
    dummy.updateMatrix();
    leaves.setMatrixAt(placed, dummy.matrix);

    color.setHSL(
      mapId === 'steppe' ? 0.19 + Math.random() * 0.05 : 0.27 + Math.random() * 0.06,
      0.32 + Math.random() * 0.14,
      0.24 + Math.random() * 0.1
    );
    leaves.setColorAt(placed, color);
    placed++;
  }
  trunks.count = placed;
  leaves.count = placed;
  trunks.instanceMatrix.needsUpdate = true;
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  leaves.computeBoundingSphere();
  scene.add(trunks, leaves);

  const rockCount = 36;
  const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6f6a61, roughness: 0.92, metalness: 0.04 });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + Math.random() * 0.2;
    const r = 24 + Math.random() * 68;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const s = 0.55 + Math.random() * 1.3;
    dummy.position.set(x, groundFn(x, z) + s * 0.35, z);
    dummy.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
    dummy.scale.set(s * 1.25, s * 0.72, s);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    const shade = 0.38 + Math.random() * 0.16;
    color.setRGB(shade, shade * 0.97, shade * 0.91);
    rocks.setColorAt(i, color);
  }
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  scene.add(rocks);
}
