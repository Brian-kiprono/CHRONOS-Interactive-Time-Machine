import * as THREE from 'three';
import { ArtifactSpec, EraId, EraSpec } from '../data/eras';
import { ProceduralTextureBank } from './proceduralTextures';

export interface ArtifactHandle {
  spec: ArtifactSpec;
  root: THREE.Group;
  hitProxy: THREE.Mesh;
  worldAnchor: THREE.Vector3;
  setHighlight: (hovered: boolean, selected: boolean) => void;
}

export interface BuiltEraScene {
  root: THREE.Group;
  artifacts: ArtifactHandle[];
  hitProxies: THREE.Mesh[];
  update: (elapsed: number, delta: number, speedMultiplier: number) => void;
  dispose: () => void;
}

/**
 * Deterministic terrain height function so every prop, tree, and artifact
 * sits flush on the ground with zero floating or clipping.
 * Central plaza (radius < 5.2) remains flat at y = 0 for the Chronosphere.
 */
export function groundHeightAt(eraId: EraId, x: number, z: number): number {
  const r = Math.hypot(x, z);
  const plazaBlend = THREE.MathUtils.smoothstep(r, 5.0, 12.0);
  if (plazaBlend <= 0.0001) return 0;

  let raw = 0;
  switch (eraId) {
    case 'cretaceous':
      raw =
        Math.sin(x * 0.08) * Math.cos(z * 0.07) * 1.4 +
        Math.sin((x + z) * 0.04) * 0.9 +
        THREE.MathUtils.smoothstep(r, 24, 58) * 6.5;
      break;
    case 'egypt':
      raw =
        Math.sin(x * 0.07 + z * 0.03) * 1.2 +
        Math.cos(z * 0.06) * 0.8 +
        THREE.MathUtils.smoothstep(r, 28, 65) * 3.8;
      break;
    case 'rome':
      raw = THREE.MathUtils.smoothstep(r, 18, 48) * 1.6;
      break;
    case 'renaissance':
      raw =
        THREE.MathUtils.smoothstep(r, 17, 52) *
        (2.4 + Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.8);
      break;
    case 'industrial':
      raw = THREE.MathUtils.smoothstep(r, 19, 50) * 1.2;
      break;
    case 'orbital': {
      const craterRim = Math.exp(-Math.pow((r - 36) / 7.5, 2)) * 4.5;
      raw =
        craterRim +
        Math.sin(x * 0.14) * Math.cos(z * 0.12) * 0.45 +
        THREE.MathUtils.smoothstep(r, 42, 68) * 4.0;
      break;
    }
  }
  return raw * plazaBlend;
}

export function buildEraScene(
  era: EraSpec,
  textures: ProceduralTextureBank
): BuiltEraScene {
  const root = new THREE.Group();
  root.name = `Era_${era.id}`;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const artifacts: ArtifactHandle[] = [];
  const hitProxies: THREE.Mesh[] = [];
  const animCallbacks: Array<
    (elapsed: number, delta: number, speedMultiplier: number) => void
  > = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Displaced Ground Terrain (Radius 85, horizon fades cleanly into fog)
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(170, 170, 96, 96));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    posAttr.setY(i, groundHeightAt(era.id, vx, vz));
  }
  terrainGeo.computeVertexNormals();

  const groundTexture =
    era.id === 'egypt'
      ? textures.sandRipple
      : era.id === 'industrial'
      ? textures.cobbleGrid
      : era.id === 'orbital'
      ? textures.lunarTechGrid
      : textures.stoneTerrain;

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(era.atmosphere.groundBaseColor),
      map: groundTexture,
      roughness: era.id === 'rome' ? 0.65 : 0.9,
      metalness: era.id === 'orbital' ? 0.25 : 0.04,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // Decorative Plaza Ring around Chronosphere
  const plazaRingGeo = trackGeo(new THREE.RingGeometry(4.2, 5.1, 48));
  plazaRingGeo.rotateX(-Math.PI / 2);
  const plazaRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(era.atmosphere.groundSecondaryColor),
      roughness: 0.55,
      metalness: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const plazaRing = new THREE.Mesh(plazaRingGeo, plazaRingMat);
  plazaRing.position.y = 0.02;
  plazaRing.receiveShadow = true;
  root.add(plazaRing);

  // Helper to create grounded pedestal + interactive artifact wrapper
  const createArtifactMount = (
    spec: ArtifactSpec,
    pedestalColor: number,
    buildSculpture: (group: THREE.Group, accentMat: THREE.MeshStandardMaterial) => void
  ) => {
    const [x, z] = spec.position;
    const y = groundHeightAt(era.id, x, z);

    const artifactRoot = new THREE.Group();
    artifactRoot.position.set(x, y, z);
    artifactRoot.lookAt(0, y, 0);

    // Contact shadow
    const shGeo = trackGeo(new THREE.PlaneGeometry(3.2, 3.2));
    const shMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      })
    );
    const sh = new THREE.Mesh(shGeo, shMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.025;
    artifactRoot.add(sh);

    // Base plinth
    const baseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: pedestalColor,
        roughness: 0.72,
        metalness: 0.12,
        map: textures.stoneTerrain,
      })
    );
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.9, 1.08, 0.72, 8)),
      baseMat
    );
    plinth.position.y = 0.36;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    artifactRoot.add(plinth);

    // Subtle beacon halo ring around base
    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(era.atmosphere.accentColor),
        emissive: new THREE.Color(era.atmosphere.accentColor),
        emissiveIntensity: 0.6,
        roughness: 0.3,
      })
    );
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.12, 0.03, 10, 40)),
      ringMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.05;
    artifactRoot.add(ring);

    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.y = 0.72;
    buildSculpture(sculptureGroup, ringMat);
    artifactRoot.add(sculptureGroup);

    // Raycast Hit Proxy (Layer 1)
    const hitProxy = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.35, 1.35, 3.2, 10)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitProxy.position.y = 1.6;
    hitProxy.layers.set(1);
    hitProxy.userData.artifactId = spec.id;
    artifactRoot.add(hitProxy);
    hitProxies.push(hitProxy);

    root.add(artifactRoot);

    artifacts.push({
      spec,
      root: artifactRoot,
      hitProxy,
      worldAnchor: new THREE.Vector3(x, y + spec.markerHeight, z),
      setHighlight: (hovered, selected) => {
        ringMat.emissiveIntensity = selected ? 2.4 : hovered ? 1.8 : 0.6;
        const targetScale = selected || hovered ? 1.06 : 1.0;
        sculptureGroup.scale.setScalar(targetScale);
      },
    });
  };

  // Helper for shared materials
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4a24c,
      metalness: 0.88,
      roughness: 0.26,
    })
  );
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2c3038,
      metalness: 0.82,
      roughness: 0.42,
    })
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b442a,
      roughness: 0.82,
      metalness: 0.05,
    })
  );
  const marbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6dfd3,
      roughness: 0.42,
      metalness: 0.05,
      map: textures.stoneTerrain,
    })
  );

  // ============================================================================
  // ERA-SPECIFIC ENVIRONMENTS & ARTIFACTS
  // ============================================================================

  if (era.id === 'cretaceous') {
    const basaltRockMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2c282b,
        roughness: 0.9,
        metalness: 0.08,
      })
    );
    const lavaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff5a1f,
        emissive: new THREE.Color(0xff4500),
        emissiveIntensity: 2.2,
        roughness: 0.4,
      })
    );
    const fernMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b6e2e,
        roughness: 0.78,
        side: THREE.DoubleSide,
      })
    );

    // Distant Volcanic Cone on Horizon
    const volcanoGroup = new THREE.Group();
    const cone = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.8, 22, 22, 16, 1, false)),
      basaltRockMat
    );
    cone.position.y = 11;
    volcanoGroup.add(cone);

    const craterGlow = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(3.4, 16)),
      lavaMat
    );
    craterGlow.rotation.x = -Math.PI / 2;
    craterGlow.position.y = 21.8;
    volcanoGroup.add(craterGlow);
    volcanoGroup.position.set(-28, groundHeightAt('cretaceous', -28, -42) - 2, -42);
    root.add(volcanoGroup);

    // Instanced Basalt Boulders & Giant Ferns
    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(1, 0));
    const rockCount = 42;
    const rockInstances = new THREE.InstancedMesh(rockGeo, basaltRockMat, rockCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < rockCount; i++) {
      const a = (i / rockCount) * Math.PI * 2 + (i % 3) * 0.25;
      const dist = 12 + (i % 5) * 6.5;
      const rx = Math.cos(a) * dist;
      const rz = Math.sin(a) * dist;
      const ry = groundHeightAt('cretaceous', rx, rz);
      dummy.position.set(rx, ry + 0.35, rz);
      dummy.rotation.set(i * 0.4, i * 1.1, 0);
      const s = 0.6 + (i % 4) * 0.45;
      dummy.scale.set(s * 1.3, s * 0.85, s);
      dummy.updateMatrix();
      rockInstances.setMatrixAt(i, dummy.matrix);
      color.setHex(0x2d292a).offsetHSL(0, 0, ((i % 5) - 2) * 0.03);
      rockInstances.setColorAt(i, color);
    }
    rockInstances.instanceMatrix.needsUpdate = true;
    if (rockInstances.instanceColor) rockInstances.instanceColor.needsUpdate = true;
    rockInstances.computeBoundingSphere();
    rockInstances.castShadow = true;
    rockInstances.receiveShadow = true;
    root.add(rockInstances);

    // Giant Cycad / Fern Groves (Composite Trunk + Frond Clusters)
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.28, 3.2, 8));
    const frondGeo = trackGeo(new THREE.ConeGeometry(1.1, 2.6, 5));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.3;
      const d = 11.5 + (i % 3) * 4.2;
      const fx = Math.cos(a) * d;
      const fz = Math.sin(a) * d;
      const fy = groundHeightAt('cretaceous', fx, fz);
      const cycad = new THREE.Group();
      cycad.position.set(fx, fy, fz);
      const trunk = new THREE.Mesh(trunkGeo, woodMat);
      trunk.position.y = 1.6;
      trunk.castShadow = true;
      cycad.add(trunk);

      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(frondGeo, fernMat);
        frond.position.y = 3.1;
        frond.rotation.y = (f / 5) * Math.PI * 2;
        frond.rotation.z = 1.05;
        frond.castShadow = true;
        cycad.add(frond);
      }
      root.add(cycad);
    }

    // Animated Circling Pterosaurs High Above
    const pterosaurs: THREE.Group[] = [];
    const wingGeo = trackGeo(new THREE.BoxGeometry(1.6, 0.04, 0.45));
    const bodyGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.9, 6));
    bodyGeo.rotateX(Math.PI / 2);
    for (let p = 0; p < 4; p++) {
      const pGroup = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, basaltRockMat);
      pGroup.add(body);
      const leftWing = new THREE.Mesh(wingGeo, basaltRockMat);
      leftWing.position.x = -0.8;
      pGroup.add(leftWing);
      const rightWing = new THREE.Mesh(wingGeo, basaltRockMat);
      rightWing.position.x = 0.8;
      pGroup.add(rightWing);
      pGroup.userData.leftWing = leftWing;
      pGroup.userData.rightWing = rightWing;
      pGroup.userData.orbitRadius = 15 + p * 3.5;
      pGroup.userData.phase = p * 1.6;
      root.add(pGroup);
      pterosaurs.push(pGroup);
    }

    // Artifacts
    createArtifactMount(era.artifacts[0], 0x38322c, (g) => {
      // Conifer Amber Inclusion
      const amberMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xf59e0b,
          emissive: new THREE.Color(0xb45309),
          emissiveIntensity: 0.45,
          roughness: 0.12,
          metalness: 0.05,
          transparent: true,
          opacity: 0.86,
          clearcoat: 1.0,
        })
      );
      const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.55, 0)), basaltRockMat);
      rock.position.y = 0.35;
      rock.scale.set(1.2, 0.65, 1.1);
      g.add(rock);

      const amber = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.58, 1)), amberMat);
      amber.position.y = 1.05;
      amber.scale.set(0.85, 1.25, 0.72);
      amber.castShadow = true;
      g.add(amber);

      const insectCore = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.12, 8, 8)),
        darkIronMat
      );
      insectCore.position.y = 1.05;
      g.add(insectCore);

      animCallbacks.push((elapsed, _d, speed) => {
        amber.rotation.y = elapsed * 0.35 * speed;
      });
    });

    createArtifactMount(era.artifacts[1], 0x3b332d, (g) => {
      // Theropod Cranial Fossil
      const boneMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xc9bca4,
          roughness: 0.82,
          metalness: 0.05,
        })
      );
      const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.25, 1.15)), boneMat);
      jaw.position.set(0, 0.35, 0);
      jaw.castShadow = true;
      g.add(jaw);

      const cranium = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.48, 1.1)), boneMat);
      cranium.position.set(0, 0.78, 0.05);
      cranium.rotation.x = -0.18;
      cranium.castShadow = true;
      g.add(cranium);

      const toothGeo = trackGeo(new THREE.ConeGeometry(0.035, 0.16, 5));
      for (let t = 0; t < 6; t++) {
        const tz = -0.35 + t * 0.16;
        const toothL = new THREE.Mesh(toothGeo, marbleMat);
        toothL.position.set(-0.22, 0.5, tz);
        toothL.rotation.x = Math.PI;
        g.add(toothL);
        const toothR = new THREE.Mesh(toothGeo, marbleMat);
        toothR.position.set(0.22, 0.5, tz);
        toothR.rotation.x = Math.PI;
        g.add(toothR);
      }
    });

    createArtifactMount(era.artifacts[2], 0x262223, (g) => {
      // Basalt Geode & Magma Vent
      const colGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 1.35, 6));
      for (let c = 0; c < 5; c++) {
        const a = (c / 5) * Math.PI * 2;
        const col = new THREE.Mesh(colGeo, basaltRockMat);
        col.position.set(Math.cos(a) * 0.34, 0.65, Math.sin(a) * 0.34);
        col.scale.y = 0.65 + (c % 3) * 0.28;
        col.castShadow = true;
        g.add(col);
      }
      const magmaCore = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.32, 0)),
        lavaMat
      );
      magmaCore.position.y = 0.75;
      g.add(magmaCore);
      animCallbacks.push((elapsed) => {
        lavaMat.emissiveIntensity = 1.8 + Math.sin(elapsed * 2.8) * 0.5;
      });
    });

    animCallbacks.push((elapsed, _d, speed) => {
      pterosaurs.forEach((p) => {
        const t = elapsed * 0.32 * speed + p.userData.phase;
        const r = p.userData.orbitRadius;
        p.position.set(Math.cos(t) * r, 11.5 + Math.sin(t * 2) * 1.1, Math.sin(t) * r);
        p.rotation.y = -t;
        const flap = Math.sin(elapsed * 5.0 * speed + p.userData.phase) * 0.38;
        (p.userData.leftWing as THREE.Mesh).rotation.z = flap;
        (p.userData.rightWing as THREE.Mesh).rotation.z = -flap;
      });
    });
  } else if (era.id === 'egypt') {
    const limestoneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd9b57c,
        roughness: 0.84,
        metalness: 0.04,
        map: textures.stoneTerrain,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf5c451,
        metalness: 0.94,
        roughness: 0.18,
        clearcoat: 0.4,
      })
    );
    const lapisMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        roughness: 0.32,
        metalness: 0.25,
      })
    );

    // Monumental Great Pyramids on Horizon
    const buildPyramid = (x: number, z: number, base: number, height: number) => {
      const pyrGroup = new THREE.Group();
      const body = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(base, height, 4)),
        limestoneMat
      );
      body.rotation.y = Math.PI / 4;
      body.position.y = height / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      pyrGroup.add(body);

      const cap = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(base * 0.14, height * 0.14, 4)),
        goldMat
      );
      cap.rotation.y = Math.PI / 4;
      cap.position.y = height - height * 0.07 + 0.05;
      pyrGroup.add(cap);

      pyrGroup.position.set(x, groundHeightAt('egypt', x, z) - 0.8, z);
      root.add(pyrGroup);
    };

    buildPyramid(-26, -38, 17, 21);
    buildPyramid(16, -46, 13, 16);
    buildPyramid(38, -32, 9, 11.5);

    // Nile Oasis Water Channel with Custom Animated Ripples
    const waterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e6b7b,
        roughness: 0.14,
        metalness: 0.72,
      })
    );
    waterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      waterMat.userData.shader = shader;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.y += sin(position.x * 0.6 + uTime * 2.2) * 0.045 + cos(position.z * 0.8 + uTime * 1.7) * 0.035;
        `
      );
    };
    const riverGeo = trackGeo(new THREE.PlaneGeometry(16, 120, 20, 48));
    riverGeo.rotateX(-Math.PI / 2);
    const river = new THREE.Mesh(riverGeo, waterMat);
    river.position.set(22, 0.15, 0);
    river.receiveShadow = true;
    root.add(river);

    // Date Palms along the Nile bank
    const palmLeafMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4b7732, roughness: 0.76, side: THREE.DoubleSide })
    );
    const palmGroupList: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) {
      const px = 12.8 + (i % 2) * 2.2;
      const pz = -18 + i * 5.2;
      const py = groundHeightAt('egypt', px, pz);
      const palm = new THREE.Group();
      palm.position.set(px, py, pz);
      const trunk = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.26, 4.2, 8)),
        woodMat
      );
      trunk.position.y = 2.1;
      trunk.rotation.z = -0.08;
      trunk.castShadow = true;
      palm.add(trunk);

      const crown = new THREE.Group();
      crown.position.set(0.15, 4.2, 0);
      for (let l = 0; l < 6; l++) {
        const leaf = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.45, 2.2, 4)),
          palmLeafMat
        );
        leaf.rotation.y = (l / 6) * Math.PI * 2;
        leaf.rotation.z = 1.15;
        crown.add(leaf);
      }
      palm.add(crown);
      palm.userData.crown = crown;
      palm.userData.phase = i * 0.8;
      root.add(palm);
      palmGroupList.push(palm);
    }

    // Ceremonial Sandstone Obelisks & Flickering Braziers
    const flameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffb74d,
        emissive: new THREE.Color(0xff6b00),
        emissiveIntensity: 2.4,
        roughness: 0.3,
      })
    );
    const flames: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const bx = Math.cos(a) * 10.5;
      const bz = Math.sin(a) * 10.5;
      const by = groundHeightAt('egypt', bx, bz);
      const brazier = new THREE.Group();
      brazier.position.set(bx, by, bz);

      const bowl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.55, 0.25, 0.9, 8)),
        brassMat
      );
      bowl.position.y = 0.45;
      bowl.castShadow = true;
      brazier.add(bowl);

      const flame = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.28, 0.65, 8)),
        flameMat
      );
      flame.position.y = 1.15;
      brazier.add(flame);
      flames.push(flame);
      root.add(brazier);
    }

    // Artifacts
    createArtifactMount(era.artifacts[0], 0xb88b52, (g) => {
      // Solar Khepri Scarab Plinth
      const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 18, 14)), goldMat);
      body.scale.set(0.85, 0.55, 1.25);
      body.position.y = 0.65;
      body.castShadow = true;
      g.add(body);

      const sunDisc = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 24)),
        goldMat
      );
      sunDisc.rotation.x = Math.PI / 2;
      sunDisc.position.set(0, 0.72, 0.6);
      g.add(sunDisc);

      const wingGeo = trackGeo(new THREE.BoxGeometry(0.78, 0.05, 0.32));
      const wingL = new THREE.Mesh(wingGeo, lapisMat);
      wingL.position.set(-0.58, 0.68, 0);
      wingL.rotation.z = 0.18;
      g.add(wingL);

      const wingR = new THREE.Mesh(wingGeo, lapisMat);
      wingR.position.set(0.58, 0.68, 0);
      wingR.rotation.z = -0.18;
      g.add(wingR);
    });

    createArtifactMount(era.artifacts[1], 0x9c7847, (g) => {
      // Granodiorite Royal Decree Stele
      const steleMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.hieroglyphTablet,
          roughness: 0.48,
          metalness: 0.15,
        })
      );
      const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 1.65, 0.24)), steleMat);
      slab.position.y = 0.85;
      slab.castShadow = true;
      g.add(slab);

      const archTop = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.525, 0.525, 0.24, 20, 1, false, 0, Math.PI)),
        steleMat
      );
      archTop.rotation.x = Math.PI / 2;
      archTop.rotation.z = Math.PI / 2;
      archTop.position.y = 1.67;
      g.add(archTop);
    });

    createArtifactMount(era.artifacts[2], 0xb88b52, (g) => {
      // Alabaster Canopic Sanctuary
      const alabasterMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xf4ead2,
          roughness: 0.24,
          clearcoat: 0.6,
        })
      );
      const jarProfile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.18, 0.0),
        new THREE.Vector2(0.28, 0.35),
        new THREE.Vector2(0.22, 0.65),
        new THREE.Vector2(0.14, 0.72),
      ];
      const jarGeo = trackGeo(new THREE.LatheGeometry(jarProfile, 20));
      for (let j = -1; j <= 1; j++) {
        const jar = new THREE.Mesh(jarGeo, alabasterMat);
        jar.position.set(j * 0.45, 0, 0);
        jar.castShadow = true;
        g.add(jar);

        const lid = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.15, 12, 10)),
          goldMat
        );
        lid.position.set(j * 0.45, 0.82, 0);
        g.add(lid);
      }
    });

    animCallbacks.push((elapsed, _d, speed) => {
      if (waterMat.userData.shader) {
        waterMat.userData.shader.uniforms.uTime.value = elapsed * speed;
      }
      palmGroupList.forEach((p) => {
        const crown = p.userData.crown as THREE.Group;
        crown.rotation.z = Math.sin(elapsed * 1.4 * speed + p.userData.phase) * 0.06;
      });
      flames.forEach((f, idx) => {
        f.scale.y = 0.85 + Math.sin(elapsed * 9 + idx * 2) * 0.22;
      });
    });
  } else if (era.id === 'rome') {
    const cypressMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x264428, roughness: 0.86 })
    );
    const emberMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffbe55,
        emissive: new THREE.Color(0xff5e00),
        emissiveIntensity: 2.2,
      })
    );

    // Fluted Corinthian Colonnade Semicircle (Instanced Columns + Entablature)
    const colGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 5.2, 16));
    const colCount = 12;
    const colInstanced = new THREE.InstancedMesh(colGeo, marbleMat, colCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < colCount; i++) {
      const a = Math.PI * 0.15 + (i / (colCount - 1)) * Math.PI * 0.7;
      const cx = Math.cos(a) * 16;
      const cz = -Math.sin(a) * 16;
      const cy = groundHeightAt('rome', cx, cz);
      dummy.position.set(cx, cy + 2.6, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      colInstanced.setMatrixAt(i, dummy.matrix);
    }
    colInstanced.instanceMatrix.needsUpdate = true;
    colInstanced.computeBoundingSphere();
    colInstanced.castShadow = true;
    colInstanced.receiveShadow = true;
    root.add(colInstanced);

    // Curved Entablature Arch Beam
    const beamGeo = trackGeo(
      new THREE.TorusGeometry(16, 0.55, 8, 48, Math.PI * 0.72)
    );
    const beam = new THREE.Mesh(beamGeo, marbleMat);
    beam.rotation.x = Math.PI / 2;
    beam.rotation.z = Math.PI * 0.14;
    beam.position.y = 5.45;
    beam.castShadow = true;
    root.add(beam);

    // Mediterranean Cypress Trees
    const cypressTrees: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * 0.08 + (i / 9) * Math.PI * 0.84;
      const dist = 21 + (i % 2) * 3.5;
      const tx = Math.cos(a) * dist;
      const tz = -Math.sin(a) * dist;
      const ty = groundHeightAt('rome', tx, tz);
      const tree = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(1.05, 6.8, 10)),
        cypressMat
      );
      tree.position.set(tx, ty + 3.4, tz);
      tree.castShadow = true;
      root.add(tree);
      cypressTrees.push(tree);
    }

    // Forum Braziers
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const bx = Math.cos(a) * 9.5;
      const bz = Math.sin(a) * 9.5;
      const by = groundHeightAt('rome', bx, bz);
      const stand = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.18, 0.35, 1.35, 10)),
        darkIronMat
      );
      stand.position.set(bx, by + 0.67, bz);
      stand.castShadow = true;
      root.add(stand);

      const fire = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 10)), emberMat);
      fire.position.set(bx, by + 1.45, bz);
      root.add(fire);
    }

    // Artifacts
    createArtifactMount(era.artifacts[0], 0xc9bfae, (g) => {
      // Antikythera Orrery Replica
      const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.95, 0.24)), woodMat);
      housing.position.y = 0.6;
      housing.castShadow = true;
      g.add(housing);

      const gearA = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.04, 10, 28)), brassMat);
      gearA.position.set(-0.1, 0.62, 0.16);
      g.add(gearA);
      const gearB = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.035, 10, 22)), brassMat);
      gearB.position.set(0.22, 0.48, 0.16);
      g.add(gearB);

      animCallbacks.push((elapsed, _d, speed) => {
        gearA.rotation.z = elapsed * 0.7 * speed;
        gearB.rotation.z = -elapsed * 1.2 * speed;
      });
    });

    createArtifactMount(era.artifacts[1], 0xc9bfae, (g) => {
      // Philosopher Bust & Scroll
      const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.55, 14)), marbleMat);
      torso.position.y = 0.35;
      torso.castShadow = true;
      g.add(torso);

      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 18, 16)), marbleMat);
      head.position.y = 0.85;
      head.scale.set(0.88, 1.12, 0.95);
      head.castShadow = true;
      g.add(head);

      const scroll = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 12)), marbleMat);
      scroll.rotation.z = Math.PI / 2;
      scroll.position.set(0, 0.12, 0.38);
      g.add(scroll);
    });

    createArtifactMount(era.artifacts[2], 0xc9bfae, (g) => {
      // Aquila & Survey Groma
      const staff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.45, 10)), brassMat);
      staff.position.y = 0.72;
      staff.castShadow = true;
      g.add(staff);

      const wreath = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.04, 10, 24)), brassMat);
      wreath.position.y = 1.1;
      g.add(wreath);

      const eagleWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.18, 0.08)), brassMat);
      eagleWing.position.y = 1.48;
      g.add(eagleWing);
    });

    animCallbacks.push((elapsed, _d, speed) => {
      cypressTrees.forEach((t, idx) => {
        t.rotation.z = Math.sin(elapsed * 1.2 * speed + idx) * 0.025;
      });
    });
  } else if (era.id === 'renaissance') {
    const terracottaMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xa64e32, roughness: 0.78 })
    );
    const stuccoMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe6d6be, roughness: 0.82 })
    );

    // Brunelleschi's Duomo Cupola Silhouette on Tuscan Horizon
    const duomoGroup = new THREE.Group();
    const drum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(8.2, 8.2, 6.5, 8)),
      stuccoMat
    );
    drum.position.y = 3.25;
    duomoGroup.add(drum);

    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(8.3, 8, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
      terracottaMat
    );
    dome.position.y = 6.5;
    dome.scale.y = 1.25;
    duomoGroup.add(dome);

    const lantern = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.1, 1.3, 3.2, 8)),
      marbleMat
    );
    lantern.position.y = 17.5;
    duomoGroup.add(lantern);

    duomoGroup.position.set(20, groundHeightAt('renaissance', 20, -44) - 1, -44);
    root.add(duomoGroup);

    // Courtyard Arched Loggia
    for (let i = 0; i < 6; i++) {
      const lx = -12.5 + i * 5;
      const lz = -16;
      const ly = groundHeightAt('renaissance', lx, lz);
      const pillar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 4.4, 12)),
        stuccoMat
      );
      pillar.position.set(lx, ly + 2.2, lz);
      pillar.castShadow = true;
      root.add(pillar);
    }
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28, 0.8, 3.2)), terracottaMat);
    roof.position.set(0, 5.2, -16);
    roof.castShadow = true;
    root.add(roof);

    // Artifacts
    createArtifactMount(era.artifacts[0], 0x7a573d, (g) => {
      // Articulated Ornithopter Wing
      const linenMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xebdcb9,
          roughness: 0.72,
          side: THREE.DoubleSide,
        })
      );
      const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.3, 10)), woodMat);
      mast.position.y = 0.65;
      g.add(mast);

      const wingPivotL = new THREE.Group();
      wingPivotL.position.set(-0.08, 1.15, 0);
      const sparL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.06, 0.08)), woodMat);
      sparL.position.x = -0.7;
      wingPivotL.add(sparL);
      const sailL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.35, 0.68)), linenMat);
      sailL.rotation.x = -Math.PI / 2;
      sailL.position.set(-0.7, -0.02, 0.25);
      wingPivotL.add(sailL);
      g.add(wingPivotL);

      const wingPivotR = new THREE.Group();
      wingPivotR.position.set(0.08, 1.15, 0);
      const sparR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.06, 0.08)), woodMat);
      sparR.position.x = 0.7;
      wingPivotR.add(sparR);
      const sailR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.35, 0.68)), linenMat);
      sailR.rotation.x = -Math.PI / 2;
      sailR.position.set(0.7, -0.02, 0.25);
      wingPivotR.add(sailR);
      g.add(wingPivotR);

      animCallbacks.push((elapsed, _d, speed) => {
        const beat = Math.sin(elapsed * 2.1 * speed) * 0.28;
        wingPivotL.rotation.z = beat;
        wingPivotR.rotation.z = -beat;
      });
    });

    createArtifactMount(era.artifacts[1], 0x7a573d, (g) => {
      // Illuminated Codex & Drafting Desk
      const lectern = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.45, 0.72)), woodMat);
      lectern.position.y = 0.22;
      lectern.castShadow = true;
      g.add(lectern);

      const folioMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.vitruvianFolio,
          roughness: 0.7,
        })
      );
      const page = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.04, 0.58)), folioMat);
      page.position.y = 0.48;
      page.rotation.x = 0.22;
      g.add(page);
    });

    createArtifactMount(era.artifacts[2], 0x7a573d, (g) => {
      // Brass Refracting Spyglass & Globe
      const yoke = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 0.95, 10)), woodMat);
      yoke.position.y = 0.48;
      g.add(yoke);

      const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 1.3, 16)), brassMat);
      tube.position.y = 1.05;
      tube.rotation.x = Math.PI / 3;
      tube.castShadow = true;
      g.add(tube);

      const lens = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.095, 12, 12)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x93c5fd,
            roughness: 0.08,
            metalness: 0.2,
          })
        )
      );
      lens.position.set(0, 1.38, 0.56);
      g.add(lens);
    });
  } else if (era.id === 'industrial') {
    const brickMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c342b, roughness: 0.88 })
    );
    const copperCoilMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc26938, metalness: 0.86, roughness: 0.28 })
    );

    // Brick Foundry Smokestacks & Glowing Furnace Arches
    for (let i = 0; i < 3; i++) {
      const sx = -18 + i * 18;
      const sz = -28 - (i % 2) * 8;
      const sy = groundHeightAt('industrial', sx, sz);
      const stack = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.1, 1.85, 18, 16)),
        brickMat
      );
      stack.position.set(sx, sy + 9, sz);
      stack.castShadow = true;
      root.add(stack);

      const ironBand = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.15, 0.1, 8, 24)),
        darkIronMat
      );
      ironBand.rotation.x = Math.PI / 2;
      ironBand.position.set(sx, sy + 17.6, sz);
      root.add(ironBand);
    }

    // Giant Rotating Iron Flywheel Backdrop
    const flywheelGroup = new THREE.Group();
    flywheelGroup.position.set(0, 4.2, -17);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.2, 0.32, 12, 48)), darkIronMat);
    rim.castShadow = true;
    flywheelGroup.add(rim);

    const spokeGeo = trackGeo(new THREE.BoxGeometry(0.24, 8.2, 0.22));
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(spokeGeo, darkIronMat);
      spoke.rotation.z = (s / 4) * Math.PI;
      flywheelGroup.add(spoke);
    }
    root.add(flywheelGroup);

    // Victorian Gas Streetlamps
    const gasGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe0a3,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 2.0,
      })
    );
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const lx = Math.cos(a) * 10.5;
      const lz = Math.sin(a) * 10.5;
      const ly = groundHeightAt('industrial', lx, lz);
      const post = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.14, 3.2, 10)),
        darkIronMat
      );
      post.position.set(lx, ly + 1.6, lz);
      post.castShadow = true;
      root.add(post);

      const lamp = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), gasGlowMat);
      lamp.position.set(lx, ly + 3.35, lz);
      root.add(lamp);
    }

    // Artifacts
    createArtifactMount(era.artifacts[0], 0x3b3d42, (g) => {
      // Watt Centrifugal Steam Governor
      const spindle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 1.45, 12)), darkIronMat);
      spindle.position.y = 0.72;
      g.add(spindle);

      const spinAssembly = new THREE.Group();
      spinAssembly.position.y = 1.25;
      const ballGeo = trackGeo(new THREE.SphereGeometry(0.18, 16, 14));
      const ballL = new THREE.Mesh(ballGeo, brassMat);
      ballL.position.set(-0.42, -0.35, 0);
      spinAssembly.add(ballL);
      const ballR = new THREE.Mesh(ballGeo, brassMat);
      ballR.position.set(0.42, -0.35, 0);
      spinAssembly.add(ballR);
      const armGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8));
      const armL = new THREE.Mesh(armGeo, brassMat);
      armL.position.set(-0.21, -0.18, 0);
      armL.rotation.z = -0.7;
      spinAssembly.add(armL);
      const armR = new THREE.Mesh(armGeo, brassMat);
      armR.position.set(0.21, -0.18, 0);
      armR.rotation.z = 0.7;
      spinAssembly.add(armR);
      g.add(spinAssembly);

      animCallbacks.push((elapsed, _d, speed) => {
        spinAssembly.rotation.y = elapsed * 2.8 * speed;
      });
    });

    createArtifactMount(era.artifacts[1], 0x3b3d42, (g) => {
      // Difference Engine Register Column
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 1.25, 0.65)), darkIronMat);
      frame.position.y = 0.62;
      frame.castShadow = true;
      g.add(frame);

      const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 18));
      const wheels: THREE.Mesh[] = [];
      for (let w = 0; w < 4; w++) {
        const wheel = new THREE.Mesh(wheelGeo, brassMat);
        wheel.position.set(0, 0.25 + w * 0.25, 0.12);
        g.add(wheel);
        wheels.push(wheel);
      }
      animCallbacks.push((elapsed, _d, speed) => {
        wheels.forEach((w, idx) => {
          w.rotation.y = elapsed * (0.4 + idx * 0.25) * speed;
        });
      });
    });

    createArtifactMount(era.artifacts[2], 0x3b3d42, (g) => {
      // Copper-Wound Arc Dynamo
      const stator = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.14, 12, 24)), darkIronMat);
      stator.position.y = 0.65;
      g.add(stator);
      const rotor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.55, 18)), copperCoilMat);
      rotor.rotation.x = Math.PI / 2;
      rotor.position.y = 0.65;
      g.add(rotor);
      const arcBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 12, 12)), gasGlowMat);
      arcBulb.position.y = 1.26;
      g.add(arcBulb);

      animCallbacks.push((elapsed, _d, speed) => {
        rotor.rotation.y = elapsed * 3.5 * speed;
      });
    });

    animCallbacks.push((elapsed, _d, speed) => {
      flywheelGroup.rotation.z = -elapsed * 0.45 * speed;
    });
  } else if (era.id === 'orbital') {
    const titaniumMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x94a3b8,
        metalness: 0.9,
        roughness: 0.2,
        clearcoat: 0.4,
      })
    );
    const plasmaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0284c7),
        emissiveIntensity: 2.4,
        roughness: 0.2,
      })
    );

    // Majestic Earthrise Sphere in Deep Space Sky
    const earthGroup = new THREE.Group();
    const earthMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        emissive: new THREE.Color(0x0c244a),
        emissiveIntensity: 0.55,
        roughness: 0.5,
      })
    );
    const earth = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(11, 32, 32)), earthMat);
    earthGroup.add(earth);

    const atmosphereShell = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(11.45, 32, 32)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x60a5fa,
          transparent: true,
          opacity: 0.16,
          side: THREE.BackSide,
        })
      )
    );
    earthGroup.add(atmosphereShell);
    earthGroup.position.set(-28, 22, -55);
    root.add(earthGroup);

    // Rotating Orbital Ring Habitat overhead
    const orbitalRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(28, 0.48, 12, 84)),
      titaniumMat
    );
    orbitalRing.position.set(16, 24, -44);
    orbitalRing.rotation.x = Math.PI * 0.34;
    orbitalRing.rotation.y = -0.35;
    root.add(orbitalRing);

    // Lunar Solar-Sail Terraces
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 0.2 + (i / 5) * Math.PI * 0.6;
      const sx = Math.cos(a) * 14.5;
      const sz = -Math.sin(a) * 14.5;
      const sy = groundHeightAt('orbital', sx, sz);
      const pylon = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 3.2, 8)),
        titaniumMat
      );
      pylon.position.set(sx, sy + 1.6, sz);
      root.add(pylon);

      const panel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.4, 0.06, 1.2)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x0f2942,
            metalness: 0.8,
            roughness: 0.15,
          })
        )
      );
      panel.position.set(sx, sy + 3.25, sz);
      panel.rotation.x = 0.45;
      panel.lookAt(0, sy + 3.25, 0);
      root.add(panel);
    }

    // Artifacts
    createArtifactMount(era.artifacts[0], 0x1e2430, (g) => {
      // Helium-3 Magnetic Containment Cell
      const torus = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.48, 0.14, 14, 36)), plasmaMat);
      torus.position.y = 0.78;
      g.add(torus);

      for (let c = 0; c < 6; c++) {
        const coil = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.22, 0.035, 8, 20)),
          titaniumMat
        );
        const angle = (c / 6) * Math.PI * 2;
        coil.position.set(Math.cos(angle) * 0.48, 0.78, Math.sin(angle) * 0.48);
        coil.rotation.y = -angle;
        g.add(coil);
      }

      animCallbacks.push((elapsed, _d, speed) => {
        torus.rotation.y = elapsed * 0.55 * speed;
      });
    });

    createArtifactMount(era.artifacts[1], 0x1e2430, (g) => {
      // Interstellar Golden Archive Monolith
      const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 1.45, 0.22)), darkIronMat);
      slab.position.y = 0.72;
      slab.castShadow = true;
      g.add(slab);

      const disc = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 32)),
        trackMat(
          new THREE.MeshPhysicalMaterial({
            map: textures.goldenRecord,
            metalness: 0.85,
            roughness: 0.2,
          })
        )
      );
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0, 0.92, 0.14);
      g.add(disc);
    });

    createArtifactMount(era.artifacts[2], 0x1e2430, (g) => {
      // Quantum Pulsar Timing Relay
      const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 1.55, 6)), titaniumMat);
      spire.position.y = 0.78;
      g.add(spire);

      const ringA = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.46, 0.025, 10, 32)), plasmaMat);
      ringA.position.y = 1.15;
      g.add(ringA);

      const ringB = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.025, 10, 32)), brassMat);
      ringB.position.y = 1.15;
      g.add(ringB);

      animCallbacks.push((elapsed, _d, speed) => {
        ringA.rotation.x = elapsed * 1.1 * speed;
        ringB.rotation.y = elapsed * 1.5 * speed;
      });
    });

    animCallbacks.push((elapsed, _d, speed) => {
      earthGroup.rotation.y = elapsed * 0.04 * speed;
      orbitalRing.rotation.z = elapsed * 0.08 * speed;
    });
  }

  return {
    root,
    artifacts,
    hitProxies,
    update: (elapsed, delta, speedMultiplier) => {
      for (const fn of animCallbacks) {
        fn(elapsed, delta, speedMultiplier);
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
