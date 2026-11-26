import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CHRONOSPHERE_ARTIFACT,
  CameraPreset,
  EraId,
  EraSpec,
  getEraById,
} from '../data/eras';
import { createChronosphere, ChronosphereController } from './chronosphere';
import { buildEraScene, BuiltEraScene } from './eraBuilders';
import { createProceduralTextureBank, ProceduralTextureBank } from './proceduralTextures';

export interface ProjectedMarker {
  id: string;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  visible: boolean;
  isChronosphere?: boolean;
}

export interface EngineCallbacks {
  onSelectArtifact: (artifactId: string | null) => void;
  onHoverArtifact: (artifactId: string | null) => void;
  onMarkersUpdate: (markers: ProjectedMarker[]) => void;
  onTransitionPhase: (warping: boolean) => void;
  onContextLostChange: (lost: boolean) => void;
}

// Pre-allocated scratch math helpers (Zero per-frame GC)
const _scratchVec3 = new THREE.Vector3();
const _targetSunPos = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _targetZenith = new THREE.Color();
const _targetHorizon = new THREE.Color();
const _targetGround = new THREE.Color();
const _targetSunCol = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _targetRimCol = new THREE.Color();
const _targetFogCol = new THREE.Color();
const _targetAccentCol = new THREE.Color();
const _targetDiscCol = new THREE.Color();
const _targetParticleCol = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class ChronosEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextureBank;
  private chronosphere: ChronosphereController;
  private currentEraScene: BuiltEraScene | null = null;
  private currentEra: EraSpec;

  // Lighting & Atmosphere
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private coreLight: THREE.PointLight;
  private fog: THREE.FogExp2;
  private skyUniforms: {
    uZenith: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uGround: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uSunSize: { value: number };
    uStars: { value: number };
    uTime: { value: number };
    uWarp: { value: number };
  };
  private skyMesh: THREE.Mesh;

  // Atmospheric Particles
  private particleCount = 360;
  private particlePositions: Float32Array;
  private particleSpeeds: Float32Array;
  private particleGeo: THREE.BufferGeometry;
  private particleMat: THREE.PointsMaterial;
  private particlePoints: THREE.Points;
  private particleMode: EraSpec['atmosphere']['particleMode'] = 'sand';

  // State & Animation
  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;
  private speedMultiplier = 1;
  private selectedArtifactId: string | null = null;
  private hoveredArtifactId: string | null = null;

  // Camera Transition Damping
  private camTransitionActive = false;
  private camGoalPos = new THREE.Vector3(13.5, 6.0, 15.0);
  private camGoalTarget = new THREE.Vector3(0, 2.3, 0);
  private baseFov = 46;

  // Era Warp Transition Choreography
  private warpState: {
    active: boolean;
    timer: number;
    swapped: boolean;
    pendingEra: EraSpec | null;
  } = {
    active: false,
    timer: 0,
    swapped: false,
    pendingEra: null,
  };
  private warpIntensity = 0;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private lastHoverCheck = 0;
  private lastMarkerPush = 0;
  private activeAccentColor = new THREE.Color('#eab308');

  // Event cleanup
  private cleanupListeners: Array<() => void> = [];

  constructor(
    container: HTMLElement,
    initialEraId: EraId,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentEra = getEraById(initialEraId);
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Studio Reflection Map via RoomEnvironment on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const atm = this.currentEra.atmosphere;
    this.fog = new THREE.FogExp2(atm.fogColor, atm.fogDensity);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(this.baseFov, width / height, 0.2, 260);
    this.camera.position.set(...this.currentEra.overviewCamera);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.055;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 32;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minPolarAngle = 0.14;
    this.controls.target.set(...this.currentEra.overviewTarget);
    this.controls.update();

    this.textures = createProceduralTextureBank(
      this.renderer.capabilities.getMaxAnisotropy()
    );

    // Custom Atmospheric Sky Dome Shader
    this.skyUniforms = {
      uZenith: { value: new THREE.Color(atm.skyZenith) },
      uHorizon: { value: new THREE.Color(atm.skyHorizon) },
      uGround: { value: new THREE.Color(atm.skyGround) },
      uSunDir: {
        value: new THREE.Vector3(...atm.sunPosition).normalize(),
      },
      uSunColor: { value: new THREE.Color(atm.sunDiscColor) },
      uSunSize: { value: atm.sunDiscSize },
      uStars: { value: atm.starVisibility },
      uTime: { value: 0 },
      uWarp: { value: 0 },
    };

    const skyGeo = new THREE.SphereGeometry(140, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldDir;
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunSize;
        uniform float uStars;
        uniform float uTime;
        uniform float uWarp;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;
          vec3 col = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.58));
          col = mix(col, uGround, smoothstep(0.0, -0.25, h));

          // Sun / celestial disc & atmospheric halo
          float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
          float disc = smoothstep(1.0 - uSunSize * 0.08, 1.0 - uSunSize * 0.02, sunDot);
          float halo = pow(sunDot, 12.0) * 0.42;
          col += uSunColor * (disc * 1.4 + halo);

          // Procedural stars
          if (uStars > 0.02 && h > 0.02) {
            vec3 cell = floor(dir * 210.0);
            float n = hash(cell);
            if (n > 0.992) {
              float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + n * 120.0);
              col += vec3(0.92, 0.96, 1.0) * twinkle * uStars * smoothstep(0.02, 0.25, h);
            }
          }

          // Warp star-streak shimmer
          if (uWarp > 0.01) {
            float angle = atan(dir.y, dir.x);
            float streak = pow(sin(angle * 24.0 + uTime * 14.0) * 0.5 + 0.5, 4.0);
            col += uSunColor * streak * uWarp * 0.45;
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    // 3-Point Era & Studio Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(
      atm.hemiSky,
      atm.hemiGround,
      atm.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(atm.sunColor, atm.sunIntensity);
    this.keyLight.position.set(...atm.sunPosition);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 75;
    this.keyLight.shadow.camera.left = -22;
    this.keyLight.shadow.camera.right = 22;
    this.keyLight.shadow.camera.top = 22;
    this.keyLight.shadow.camera.bottom = -22;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(atm.rimColor, atm.rimIntensity);
    this.rimLight.position.set(-16, 12, 18);
    this.scene.add(this.rimLight);

    this.coreLight = new THREE.PointLight(atm.accentColor, 2.2, 18, 1.6);
    this.coreLight.position.set(0, 3.1, 0);
    this.scene.add(this.coreLight);

    // Atmospheric Particle System
    this.particlePositions = new Float32Array(this.particleCount * 3);
    this.particleSpeeds = new Float32Array(this.particleCount);
    for (let i = 0; i < this.particleCount; i++) {
      this.particlePositions[i * 3] = (Math.random() - 0.5) * 44;
      this.particlePositions[i * 3 + 1] = 0.3 + Math.random() * 14;
      this.particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
      this.particleSpeeds[i] = 0.6 + Math.random() * 1.1;
    }
    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.particlePositions, 3)
    );
    this.particleMat = new THREE.PointsMaterial({
      size: 0.22,
      map: this.textures.particleSoft,
      color: new THREE.Color(atm.particleColor),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.particlePoints = new THREE.Points(this.particleGeo, this.particleMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);
    this.particleMode = atm.particleMode;

    // Central Chronosphere Machine
    this.chronosphere = createChronosphere(this.textures, this.isSoftwareGl);
    this.scene.add(this.chronosphere.group);

    // Build Initial Era Environment
    this.mountEraScene(this.currentEra);
    this.activeAccentColor.set(atm.accentColor);

    // Raycaster strictly on Layer 1
    this.raycaster.layers.set(1);

    // Pre-compile shaders once on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private mountEraScene(era: EraSpec): void {
    if (this.currentEraScene) {
      this.scene.remove(this.currentEraScene.root);
      this.currentEraScene.dispose();
      this.currentEraScene = null;
    }
    this.currentEraScene = buildEraScene(era, this.textures);
    this.scene.add(this.currentEraScene.root);
    this.particleMode = era.atmosphere.particleMode;
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onControlStart = () => {
      this.camTransitionActive = false;
    };
    this.controls.addEventListener('start', onControlStart);

    const onResize = () => {
      if (this.disposed) return;
      const w = Math.max(this.container.clientWidth, 1);
      const h = Math.max(this.container.clientHeight, 1);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = dom.getBoundingClientRect();
      this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const getRaycastHit = (): string | null => {
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const targets: THREE.Object3D[] = [this.chronosphere.hitProxy];
      if (this.currentEraScene) {
        targets.push(...this.currentEraScene.hitProxies);
      }
      const intersects = this.raycaster.intersectObjects(targets, false);
      if (intersects.length > 0) {
        return (intersects[0].object.userData.artifactId as string) ?? null;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - this.lastHoverCheck < 50) return;
      this.lastHoverCheck = now;

      updateNdc(e.clientX, e.clientY);
      const hitId = getRaycastHit();
      if (hitId !== this.hoveredArtifactId) {
        this.hoveredArtifactId = hitId;
        dom.style.cursor = hitId ? 'pointer' : 'grab';
        this.callbacks.onHoverArtifact(hitId);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (dist > 6) return; // User was orbiting, not clicking

      updateNdc(e.clientX, e.clientY);
      const hitId = getRaycastHit();
      if (hitId) {
        this.focusArtifact(hitId);
        this.callbacks.onSelectArtifact(hitId);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLostChange(true);
    };
    const onContextRestored = () => {
      this.callbacks.onContextLostChange(false);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    this.cleanupListeners.push(() => {
      this.controls.removeEventListener('start', onControlStart);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
    });
  }

  public travelToEra(eraId: EraId): void {
    const nextEra = getEraById(eraId);
    if (nextEra.id === this.currentEra.id && !this.warpState.active) return;

    this.selectedArtifactId = null;
    this.callbacks.onSelectArtifact(null);

    this.warpState = {
      active: true,
      timer: 0,
      swapped: false,
      pendingEra: nextEra,
    };
    this.callbacks.onTransitionPhase(true);

    // Subtle pull-back framing during warp
    this.camGoalPos.set(...nextEra.overviewCamera);
    this.camGoalTarget.set(...nextEra.overviewTarget);
    this.camTransitionActive = true;
  }

  public setSpeedMultiplier(speed: number): void {
    this.speedMultiplier = speed;
  }

  public setCameraPreset(preset: CameraPreset): void {
    if (preset === 'overview') {
      this.selectedArtifactId = null;
      this.callbacks.onSelectArtifact(null);
      this.camGoalPos.set(...this.currentEra.overviewCamera);
      this.camGoalTarget.set(...this.currentEra.overviewTarget);
      this.camTransitionActive = true;
    } else if (preset === 'chronosphere') {
      this.focusArtifact(CHRONOSPHERE_ARTIFACT.id);
      this.callbacks.onSelectArtifact(CHRONOSPHERE_ARTIFACT.id);
    } else if (preset === 'artifacts') {
      const first = this.currentEra.artifacts[0];
      if (first) {
        this.focusArtifact(first.id);
        this.callbacks.onSelectArtifact(first.id);
      }
    }
  }

  public focusArtifact(artifactId: string | null): void {
    this.selectedArtifactId = artifactId;
    if (!artifactId) {
      this.camGoalPos.set(...this.currentEra.overviewCamera);
      this.camGoalTarget.set(...this.currentEra.overviewTarget);
      this.camTransitionActive = true;
      return;
    }

    if (artifactId === CHRONOSPHERE_ARTIFACT.id) {
      this.camGoalPos.set(...CHRONOSPHERE_ARTIFACT.cameraOffset);
      this.camGoalTarget.set(...CHRONOSPHERE_ARTIFACT.lookOffset);
      this.camTransitionActive = true;
      return;
    }

    const handle = this.currentEraScene?.artifacts.find(
      (a) => a.spec.id === artifactId
    );
    if (!handle) return;

    const basePos = handle.root.position;
    const [dx, dy, dz] = handle.spec.cameraOffset;
    const [lx, ly, lz] = handle.spec.lookOffset;
    this.camGoalPos.set(basePos.x + dx, basePos.y + dy, basePos.z + dz);
    this.camGoalTarget.set(basePos.x + lx, basePos.y + ly, basePos.z + lz);
    this.camTransitionActive = true;
  }

  private updateAtmosphere(delta: number): void {
    const atm = this.currentEra.atmosphere;
    const k = 3.2;

    _targetZenith.set(atm.skyZenith);
    _targetHorizon.set(atm.skyHorizon);
    _targetGround.set(atm.skyGround);
    _targetDiscCol.set(atm.sunDiscColor);
    _targetSunCol.set(atm.sunColor);
    _targetHemiSky.set(atm.hemiSky);
    _targetHemiGround.set(atm.hemiGround);
    _targetRimCol.set(atm.rimColor);
    _targetFogCol.set(atm.fogColor);
    _targetAccentCol.set(atm.accentColor);
    _targetParticleCol.set(atm.particleColor);
    _targetSunPos.set(...atm.sunPosition);

    const alpha = 1 - Math.exp(-k * delta);

    this.skyUniforms.uZenith.value.lerp(_targetZenith, alpha);
    this.skyUniforms.uHorizon.value.lerp(_targetHorizon, alpha);
    this.skyUniforms.uGround.value.lerp(_targetGround, alpha);
    this.skyUniforms.uSunColor.value.lerp(_targetDiscCol, alpha);
    this.skyUniforms.uSunDir.value
      .lerp(_targetSunPos.clone().normalize(), alpha)
      .normalize();
    this.skyUniforms.uSunSize.value = THREE.MathUtils.damp(
      this.skyUniforms.uSunSize.value,
      atm.sunDiscSize,
      k,
      delta
    );
    this.skyUniforms.uStars.value = THREE.MathUtils.damp(
      this.skyUniforms.uStars.value,
      atm.starVisibility,
      k,
      delta
    );
    this.skyUniforms.uTime.value = this.elapsed;
    this.skyUniforms.uWarp.value = this.warpIntensity;

    this.keyLight.color.lerp(_targetSunCol, alpha);
    this.keyLight.intensity = THREE.MathUtils.damp(
      this.keyLight.intensity,
      atm.sunIntensity,
      k,
      delta
    );
    this.keyLight.position.lerp(_targetSunPos, alpha);

    this.hemiLight.color.lerp(_targetHemiSky, alpha);
    this.hemiLight.groundColor.lerp(_targetHemiGround, alpha);
    this.hemiLight.intensity = THREE.MathUtils.damp(
      this.hemiLight.intensity,
      atm.hemiIntensity,
      k,
      delta
    );

    this.rimLight.color.lerp(_targetRimCol, alpha);
    this.rimLight.intensity = THREE.MathUtils.damp(
      this.rimLight.intensity,
      atm.rimIntensity,
      k,
      delta
    );

    this.fog.color.lerp(_targetFogCol, alpha);
    this.fog.density = THREE.MathUtils.damp(
      this.fog.density,
      atm.fogDensity,
      k,
      delta
    );

    this.activeAccentColor.lerp(_targetAccentCol, alpha);
    this.coreLight.color.copy(this.activeAccentColor);
    this.coreLight.intensity =
      2.0 + Math.sin(this.elapsed * 2.6) * 0.35 + this.warpIntensity * 5.0;

    this.particleMat.color.lerp(_targetParticleCol, alpha);
  }

  private updateParticles(delta: number): void {
    const rate = Math.max(0.15, this.speedMultiplier) * (1 + this.warpIntensity * 5.5);
    const pos = this.particlePositions;
    for (let i = 0; i < this.particleCount; i++) {
      const idx = i * 3;
      const spd = this.particleSpeeds[i] * rate;
      if (this.warpIntensity > 0.12) {
        // Swirl around Chronosphere during warp
        const x = pos[idx];
        const z = pos[idx + 2];
        const a = delta * 2.8 * this.warpIntensity * spd;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        pos[idx] = x * cosA - z * sinA;
        pos[idx + 2] = x * sinA + z * cosA;
        pos[idx + 1] += delta * 2.2 * this.warpIntensity;
      } else if (this.particleMode === 'sand') {
        pos[idx] += delta * 1.4 * spd;
        pos[idx + 1] += Math.sin(this.elapsed * 1.5 + i) * delta * 0.25;
      } else if (this.particleMode === 'steam' || this.particleMode === 'embers') {
        pos[idx + 1] += delta * 0.9 * spd;
        pos[idx] += Math.sin(this.elapsed + i) * delta * 0.3;
      } else if (this.particleMode === 'ash') {
        pos[idx + 1] -= delta * 0.55 * spd;
        pos[idx] += Math.cos(this.elapsed * 0.8 + i) * delta * 0.35;
      } else {
        pos[idx + 1] += Math.sin(this.elapsed * 0.9 + i) * delta * 0.28 * spd;
      }

      if (pos[idx] > 22) pos[idx] = -22;
      if (pos[idx] < -22) pos[idx] = 22;
      if (pos[idx + 1] > 15) pos[idx + 1] = 0.4;
      if (pos[idx + 1] < 0.3) pos[idx + 1] = 14.5;
    }
    this.particleGeo.attributes.position.needsUpdate = true;
  }

  private pushProjectedMarkers(): void {
    const now = performance.now();
    if (now - this.lastMarkerPush < 45) return;
    this.lastMarkerPush = now;

    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w === 0 || h === 0) return;

    const markers: ProjectedMarker[] = [];

    // Chronosphere Marker
    _scratchVec3.set(0, CHRONOSPHERE_ARTIFACT.markerHeight, 0);
    _scratchVec3.project(this.camera);
    markers.push({
      id: CHRONOSPHERE_ARTIFACT.id,
      title: CHRONOSPHERE_ARTIFACT.title,
      subtitle: 'Chronosphere',
      x: ((_scratchVec3.x + 1) / 2) * w,
      y: ((-_scratchVec3.y + 1) / 2) * h,
      visible: _scratchVec3.z < 1 && _scratchVec3.z > -1,
      isChronosphere: true,
    });

    // Era Artifacts
    if (this.currentEraScene) {
      for (const art of this.currentEraScene.artifacts) {
        _scratchVec3.copy(art.worldAnchor);
        _scratchVec3.project(this.camera);
        markers.push({
          id: art.spec.id,
          title: art.spec.title,
          subtitle: art.spec.accessionNumber,
          x: ((_scratchVec3.x + 1) / 2) * w,
          y: ((-_scratchVec3.y + 1) / 2) * h,
          visible: _scratchVec3.z < 1 && _scratchVec3.z > -1,
        });
      }
    }

    this.callbacks.onMarkersUpdate(markers);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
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

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const delta = Math.min(this.clock.getDelta(), 0.1);
      this.elapsed += delta;

      // Warp Choreography
      if (this.warpState.active) {
        this.warpState.timer += delta;
        const t = this.warpState.timer;
        if (t < 0.7) {
          this.warpIntensity = THREE.MathUtils.smoothstep(t, 0, 0.7);
        } else if (t < 1.55) {
          if (!this.warpState.swapped && this.warpState.pendingEra) {
            this.warpState.swapped = true;
            this.currentEra = this.warpState.pendingEra;
            this.mountEraScene(this.currentEra);
          }
          this.warpIntensity = 1 - THREE.MathUtils.smoothstep(t, 0.7, 1.55);
        } else {
          this.warpIntensity = 0;
          this.warpState.active = false;
          this.warpState.pendingEra = null;
          this.callbacks.onTransitionPhase(false);
        }
      }

      // Dynamic FOV kick during warp
      const targetFov = this.baseFov + this.warpIntensity * 14;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, delta);
        this.camera.updateProjectionMatrix();
      }

      // Smooth Camera Damping
      if (this.camTransitionActive) {
        this.camera.position.x = THREE.MathUtils.damp(
          this.camera.position.x,
          this.camGoalPos.x,
          4.5,
          delta
        );
        this.camera.position.y = THREE.MathUtils.damp(
          this.camera.position.y,
          this.camGoalPos.y,
          4.5,
          delta
        );
        this.camera.position.z = THREE.MathUtils.damp(
          this.camera.position.z,
          this.camGoalPos.z,
          4.5,
          delta
        );

        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          this.camGoalTarget.x,
          5.2,
          delta
        );
        this.controls.target.y = THREE.MathUtils.damp(
          this.controls.target.y,
          this.camGoalTarget.y,
          5.2,
          delta
        );
        this.controls.target.z = THREE.MathUtils.damp(
          this.controls.target.z,
          this.camGoalTarget.z,
          5.2,
          delta
        );

        if (
          this.camera.position.distanceTo(_targetCamPos.copy(this.camGoalPos)) < 0.04 &&
          this.controls.target.distanceTo(_targetLookAt.copy(this.camGoalTarget)) < 0.03
        ) {
          this.camTransitionActive = false;
        }
      }

      this.controls.update();

      // Update Atmosphere, Chronosphere, Era Scene, and Particles
      this.updateAtmosphere(delta);
      this.chronosphere.setHighlight(
        this.hoveredArtifactId === CHRONOSPHERE_ARTIFACT.id ||
          this.selectedArtifactId === CHRONOSPHERE_ARTIFACT.id
      );
      this.chronosphere.update(
        this.elapsed,
        delta,
        this.speedMultiplier,
        this.warpIntensity,
        this.activeAccentColor
      );

      if (this.currentEraScene) {
        this.currentEraScene.update(this.elapsed, delta, this.speedMultiplier);
        for (const art of this.currentEraScene.artifacts) {
          art.setHighlight(
            this.hoveredArtifactId === art.spec.id,
            this.selectedArtifactId === art.spec.id
          );
        }
      }

      this.updateParticles(delta);

      this.renderer.render(this.scene, this.camera);
      this.pushProjectedMarkers();

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners.forEach((fn) => fn());
    this.controls.dispose();
    this.chronosphere.dispose();
    this.currentEraScene?.dispose();
    this.skyMesh.geometry.dispose();
    (this.skyMesh.material as THREE.Material).dispose();
    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
