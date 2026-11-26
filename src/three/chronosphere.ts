import * as THREE from 'three';
import { ProceduralTextureBank } from './proceduralTextures';

export interface ChronosphereController {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  update: (
    elapsed: number,
    delta: number,
    speedMultiplier: number,
    warpAmount: number,
    accentColor: THREE.Color
  ) => void;
  setHighlight: (highlighted: boolean) => void;
  dispose: () => void;
}

function createSpurGearGeometry(
  outerRadius: number,
  innerRadius: number,
  teeth: number,
  depth: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const rootR = outerRadius * 0.86;
  const tipR = outerRadius;
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.74;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

export function createChronosphere(
  textures: ProceduralTextureBank,
  isSoftwareGl: boolean
): ChronosphereController {
  const group = new THREE.Group();
  group.name = 'Chronosphere';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared PBR Materials
  const brushedBrassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd4a24c,
      metalness: 0.92,
      roughness: 0.24,
      roughnessMap: textures.brushedMetalRoughness,
      anisotropy: 0.8,
      clearcoat: 0.25,
    })
  );

  const darkBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x87642c,
      metalness: 0.85,
      roughness: 0.36,
      map: textures.astrolabeDial,
    })
  );

  const bluedSteelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x26384d,
      metalness: 0.9,
      roughness: 0.22,
      anisotropy: 0.7,
      clearcoat: 0.4,
    })
  );

  const copperMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb86f49,
      metalness: 0.9,
      roughness: 0.28,
      anisotropy: 0.65,
    })
  );

  const basaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22242a,
      metalness: 0.15,
      roughness: 0.78,
      map: textures.stoneTerrain,
    })
  );

  const compassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.compassPlinth,
      metalness: 0.35,
      roughness: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const emitterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 1.6,
      roughness: 0.18,
      metalness: 0.1,
    })
  );

  // Contact Shadow Grounding
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(8.5, 8.5));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  group.add(shadowPlane);

  // 1. Stepped Octagonal Pedestal (grounded at y = 0)
  const step1Geo = trackGeo(new THREE.CylinderGeometry(3.35, 3.65, 0.26, 8));
  const step1 = new THREE.Mesh(step1Geo, basaltMat);
  step1.position.y = 0.13;
  step1.receiveShadow = true;
  step1.castShadow = true;
  group.add(step1);

  const step2Geo = trackGeo(new THREE.CylinderGeometry(2.75, 2.95, 0.24, 8));
  const step2 = new THREE.Mesh(step2Geo, basaltMat);
  step2.position.y = 0.38;
  step2.receiveShadow = true;
  step2.castShadow = true;
  group.add(step2);

  // Brass plinth trim ring
  const trimRingGeo = trackGeo(new THREE.TorusGeometry(2.78, 0.055, 12, 64));
  const trimRing = new THREE.Mesh(trimRingGeo, brushedBrassMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.5;
  group.add(trimRing);

  // Engraved compass inlay top plate
  const inlayGeo = trackGeo(new THREE.CylinderGeometry(2.68, 2.68, 0.04, 48));
  const inlay = new THREE.Mesh(inlayGeo, compassMat);
  inlay.position.y = 0.51;
  inlay.receiveShadow = true;
  group.add(inlay);

  // 2. 4 Curved Chronometric Flux Pylons cradling the sphere
  const pylonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.35, 0.5, 0),
    new THREE.Vector3(2.45, 1.55, 0),
    new THREE.Vector3(2.22, 2.75, 0),
    new THREE.Vector3(1.88, 3.65, 0),
  ]);
  const pylonGeo = trackGeo(new THREE.TubeGeometry(pylonCurve, 28, 0.085, 10, false));
  const pylonCapGeo = trackGeo(new THREE.OctahedronGeometry(0.14, 0));
  const pylonSocketGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 8));

  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pylonGroup = new THREE.Group();
    pylonGroup.rotation.y = angle;

    const socket = new THREE.Mesh(pylonSocketGeo, brushedBrassMat);
    socket.position.set(2.35, 0.6, 0);
    socket.castShadow = true;
    pylonGroup.add(socket);

    const arm = new THREE.Mesh(pylonGeo, bluedSteelMat);
    arm.castShadow = true;
    pylonGroup.add(arm);

    const emitter = new THREE.Mesh(pylonCapGeo, emitterMat);
    emitter.position.set(1.84, 3.74, 0);
    pylonGroup.add(emitter);

    group.add(pylonGroup);
  }

  // 3. Gimbal Cradle Pivot at y = 2.75
  const cradleCenterY = 2.75;
  const cradleRoot = new THREE.Group();
  cradleRoot.position.y = cradleCenterY;
  group.add(cradleRoot);

  // Outer Meridian Ring (stationary arch + slow precession)
  const outerRingGroup = new THREE.Group();
  const outerRingGeo = trackGeo(new THREE.TorusGeometry(2.05, 0.08, 16, 84));
  const outerRing = new THREE.Mesh(outerRingGeo, darkBrassMat);
  outerRing.castShadow = true;
  outerRingGroup.add(outerRing);

  // Outer degree flange
  const outerFlangeGeo = trackGeo(new THREE.TorusGeometry(2.14, 0.025, 10, 84));
  const outerFlange = new THREE.Mesh(outerFlangeGeo, brushedBrassMat);
  outerRingGroup.add(outerFlange);
  cradleRoot.add(outerRingGroup);

  // Middle Gimbal Ring
  const midRingGroup = new THREE.Group();
  const midRingGeo = trackGeo(new THREE.TorusGeometry(1.72, 0.065, 16, 72));
  const midRing = new THREE.Mesh(midRingGeo, bluedSteelMat);
  midRing.castShadow = true;
  midRingGroup.add(midRing);

  const midPinGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 12));
  const pinTop = new THREE.Mesh(midPinGeo, brushedBrassMat);
  pinTop.position.y = 1.88;
  midRingGroup.add(pinTop);
  const pinBottom = new THREE.Mesh(midPinGeo, brushedBrassMat);
  pinBottom.position.y = -1.88;
  midRingGroup.add(pinBottom);
  cradleRoot.add(midRingGroup);

  // Inner Escapement Ring
  const innerRingGroup = new THREE.Group();
  const innerRingGeo = trackGeo(new THREE.TorusGeometry(1.38, 0.055, 14, 64));
  const innerRing = new THREE.Mesh(innerRingGeo, copperMat);
  innerRing.castShadow = true;
  innerRingGroup.add(innerRing);

  const innerAccentGeo = trackGeo(new THREE.TorusGeometry(1.26, 0.018, 10, 64));
  const innerAccent = new THREE.Mesh(innerAccentGeo, brushedBrassMat);
  innerAccent.rotation.x = Math.PI / 2;
  innerRingGroup.add(innerAccent);
  cradleRoot.add(innerRingGroup);

  // 4. Precision Spur Gear Train on Plinth Base
  const mainGearGeo = trackGeo(createSpurGearGeometry(0.62, 0.22, 18, 0.08));
  const pinionGeo = trackGeo(createSpurGearGeometry(0.32, 0.09, 10, 0.08));

  const gearGroupA = new THREE.Mesh(mainGearGeo, brushedBrassMat);
  gearGroupA.rotation.x = Math.PI / 2;
  gearGroupA.position.set(0.92, 0.62, 0.92);
  gearGroupA.castShadow = true;
  group.add(gearGroupA);

  const gearGroupB = new THREE.Mesh(pinionGeo, copperMat);
  gearGroupB.rotation.x = Math.PI / 2;
  gearGroupB.position.set(1.52, 0.62, 1.52);
  gearGroupB.castShadow = true;
  group.add(gearGroupB);

  const gearGroupC = new THREE.Mesh(mainGearGeo, brushedBrassMat);
  gearGroupC.rotation.x = Math.PI / 2;
  gearGroupC.position.set(-0.92, 0.62, -0.92);
  gearGroupC.castShadow = true;
  group.add(gearGroupC);

  // 5. Inner Custom GLSL Temporal Singularity Core
  const singularityUniforms = {
    uTime: { value: 0 },
    uWarp: { value: 0 },
    uColor: { value: new THREE.Color(0xeab308) },
  };
  const singularityMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: singularityUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        uniform float uTime;
        uniform float uWarp;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float ripple = sin(pos.y * 6.0 + uTime * 3.0) * cos(pos.x * 6.0 - uTime * 2.2);
          pos += normal * ripple * (0.03 + uWarp * 0.14);
          vec4 worldPos = modelMatrix * vec4(pos, 1.0);
          vWorldPos = worldPos.xyz;
          vNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        uniform float uTime;
        uniform float uWarp;
        uniform vec3 uColor;

        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(0.0, dot(viewDir, normalize(vNormal))), 2.2);
          float bands = sin(vUv.y * 28.0 - uTime * 3.5 + sin(vUv.x * 12.0 + uTime)) * 0.5 + 0.5;
          float core = smoothstep(0.15, 0.95, bands) * 0.65 + fresnel * 1.15;
          vec3 hotCore = mix(uColor, vec3(1.0, 0.97, 0.9), 0.35 + uWarp * 0.55);
          float alpha = clamp(core * (0.75 + uWarp * 0.25), 0.12, 1.0);
          gl_FragColor = vec4(hotCore * (1.1 + uWarp * 1.8), alpha);
        }
      `,
    })
  );
  const singularityGeo = trackGeo(new THREE.IcosahedronGeometry(0.66, 4));
  const singularityMesh = new THREE.Mesh(singularityGeo, singularityMat);
  singularityMesh.position.y = cradleCenterY;
  singularityMesh.renderOrder = 3;
  group.add(singularityMesh);

  // Outer Optical Crystal Containment Shell
  const glassGeo = trackGeo(new THREE.SphereGeometry(0.92, 36, 36));
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.05,
      roughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.92,
      transparent: true,
      opacity: isSoftwareGl ? 0.28 : 1.0,
      ior: 1.52,
      thickness: 0.9,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  const glassShell = new THREE.Mesh(glassGeo, glassMat);
  glassShell.position.y = cradleCenterY;
  glassShell.renderOrder = 5;
  group.add(glassShell);

  // 6. Temporal Warp Vortex Ring (visible during era transitions)
  const vortexUniforms = {
    uTime: { value: 0 },
    uWarp: { value: 0 },
    uColor: { value: new THREE.Color(0xeab308) },
  };
  const vortexMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: vortexUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uWarp;
        uniform vec3 uColor;

        void main() {
          vec2 p = vUv - 0.5;
          float r = length(p) * 2.0;
          float angle = atan(p.y, p.x);
          float ring = smoothstep(0.32, 0.65, r) * (1.0 - smoothstep(0.75, 1.0, r));
          float spiral = sin(angle * 8.0 + r * 14.0 - uTime * 10.0) * 0.5 + 0.5;
          float alpha = ring * (0.45 + spiral * 0.55) * uWarp;
          if (alpha < 0.01) discard;
          vec3 col = mix(uColor, vec3(1.0), spiral * 0.5);
          gl_FragColor = vec4(col * 1.4, alpha);
        }
      `,
    })
  );
  const vortexGeo = trackGeo(new THREE.PlaneGeometry(14, 14));
  const vortexPlane = new THREE.Mesh(vortexGeo, vortexMat);
  vortexPlane.rotation.x = -Math.PI / 2;
  vortexPlane.position.y = 0.65;
  vortexPlane.renderOrder = 6;
  group.add(vortexPlane);

  // 7. Raycast Hit Proxy on Layer 1
  const hitGeo = trackGeo(new THREE.CylinderGeometry(2.3, 2.7, 5.1, 12));
  const hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
  const hitProxy = new THREE.Mesh(hitGeo, hitMat);
  hitProxy.position.y = 2.6;
  hitProxy.layers.set(1);
  hitProxy.userData.artifactId = 'chronosphere-core';
  group.add(hitProxy);

  let highlightedState = false;

  return {
    group,
    hitProxy,
    update: (elapsed, delta, speedMultiplier, warpAmount, accentColor) => {
      const motionRate = speedMultiplier * (1 + warpAmount * 9.5);

      outerRingGroup.rotation.y += delta * 0.28 * motionRate;
      midRingGroup.rotation.x += delta * 0.55 * motionRate;
      midRingGroup.rotation.z = Math.sin(elapsed * 0.45) * 0.25;
      innerRingGroup.rotation.y -= delta * 0.92 * motionRate;
      innerRingGroup.rotation.z += delta * 0.64 * motionRate;

      gearGroupA.rotation.z += delta * 0.65 * motionRate;
      gearGroupB.rotation.z -= delta * 0.65 * (18 / 10) * motionRate;
      gearGroupC.rotation.z += delta * 0.65 * motionRate;

      singularityUniforms.uTime.value = elapsed;
      singularityUniforms.uWarp.value = warpAmount;
      singularityUniforms.uColor.value.copy(accentColor);

      vortexUniforms.uTime.value = elapsed;
      vortexUniforms.uWarp.value = warpAmount;
      vortexUniforms.uColor.value.copy(accentColor);
      vortexPlane.visible = warpAmount > 0.01;
      const vScale = 0.8 + warpAmount * 1.1;
      vortexPlane.scale.set(vScale, vScale, 1);

      emitterMat.emissive.copy(accentColor);
      emitterMat.emissiveIntensity =
        (highlightedState ? 2.6 : 1.4) + warpAmount * 3.0;
    },
    setHighlight: (highlighted) => {
      highlightedState = highlighted;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
