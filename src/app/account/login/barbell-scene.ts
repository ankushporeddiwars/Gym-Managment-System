import * as THREE from 'three';

export type PlayState = 'playing' | 'paused' | 'done';

export interface BarbellOptions {
  loop?: boolean;
  onState?: (state: PlayState) => void;
}

interface PlateSpec {
  kg: string;
  color: string;
  ink: string;
  radius: number;
  thickness: number;
}

/** One thing that slides onto the bar: a plate, or the clip that locks them. */
interface Item {
  object: THREE.Object3D;
  /** Final position along the bar. */
  home: number;
  width: number;
  /** Final rotation, so the printed weights do not all line up. */
  turn: number;
  /** How hard the bar shakes when it lands. */
  shake: number;
}

interface Dust {
  points: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  seeds: number[][];
  radius: number;
  x: number;
}

/** Loaded in this order. Sizes are in units of 10 cm. */
const PLATES: PlateSpec[] = [
  { kg: '25', color: '#D3182F', ink: '#FFFFFF', radius: 2.25, thickness: 0.66 },
  { kg: '20', color: '#1552CC', ink: '#FFFFFF', radius: 2.25, thickness: 0.56 },
  { kg: '15', color: '#F5B400', ink: '#10151F', radius: 2.0, thickness: 0.46 },
  { kg: '10', color: '#12864F', ink: '#FFFFFF', radius: 1.66, thickness: 0.38 },
];
const TURNS = [0.12, -0.2, 0.16, -0.08];
const SHAKES = [0.05, 0.045, 0.035, 0.025];

/** Timing in seconds: raise these to slow the animation down. */
const STEP = 1.45; // gap between one plate and the next
const LOWER = 1.15; // coming down in line with the bar
const PUSH = 1.0; // sliding on
const SETTLE = 1.15; // after the clip is on
const LOOP_PAUSE = 3; // rest before repeating, when looping
const DURATION = STEP * PLATES.length + LOWER + PUSH + SETTLE;
const IMPACT = LOWER * 0.86 + PUSH * 0.93; // when a plate knocks home, after it starts

const SLEEVE = 4.15;
const FONT = 'Archivo, Arial, sans-serif';
const DUST_COUNT = 150;
const DUST_LIFE = 1.7;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * The 3D barbell on the login page. Every frame is worked out from the time alone,
 * so the animation can be paused, replayed or looped at any point.
 */
export class BarbellScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(24, 1, 0.5, 220);
  private readonly bar = new THREE.Group();
  private readonly items: Item[] = [];
  private readonly dust: Dust[] = [];
  private readonly rim = new THREE.DirectionalLight('#BFD2FF', 1.4);
  private readonly sweep = new THREE.PointLight('#FFFFFF', 0, 0, 1.6);
  private readonly glow: THREE.Sprite;
  private readonly restColor = new THREE.Color('#3E5C94');
  private readonly plateColors = PLATES.map(p => new THREE.Color(p.color));
  private readonly lookAt = new THREE.Vector3(1.35, -0.05, 0);
  private readonly viewFrom = new THREE.Vector3(8.6, 2.7, 8.2).normalize();
  private readonly up = new THREE.Vector3(0, 1, 0);
  private readonly resize: ResizeObserver;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  private time = 0;
  private distance = 0;
  private maxPixelRatio = 2;
  private slowFrames = 0;
  private frame = 0;
  private lastFrame = 0;
  private loopTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    /** The empty box in the layout that the barbell should fit into. */
    private readonly stage: HTMLElement,
    private readonly options: BarbellOptions = {},
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.addLights();
    this.glow = this.addGlow();
    this.addBar();
    this.addDust();

    this.resize = new ResizeObserver(() => {
      this.fit();
      this.draw();
    });
    this.resize.observe(canvas);
    this.resize.observe(stage);
    this.calm.addEventListener('change', this.onCalmChange);

    this.fit();
    this.seek(0);
    this.run();
  }

  /** Pause, carry on, or start again, whichever fits the current state. */
  toggle(): void {
    if (this.frame) {
      this.stop('paused');
      return;
    }
    if (this.time >= DURATION) {
      this.time = 0;
    }
    this.run();
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.loopTimer);
    this.resize.disconnect();
    this.calm.removeEventListener('change', this.onCalmChange);
    this.scene.traverse(object => {
      const mesh = object as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
      mesh.geometry?.dispose();
      mesh.material?.map?.dispose();
      mesh.material?.dispose();
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }

  // ---- playback ----

  private run(): void {
    clearTimeout(this.loopTimer);
    cancelAnimationFrame(this.frame);
    if (this.calm.matches) {
      this.finish();
      return;
    }
    this.lastFrame = 0;
    this.options.onState?.('playing');
    this.frame = requestAnimationFrame(this.tick);
  }

  private stop(state: PlayState): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.options.onState?.(state);
  }

  private finish(): void {
    this.seek(DURATION);
    this.stop('done');
  }

  private readonly onCalmChange = () => {
    if (this.calm.matches) {
      clearTimeout(this.loopTimer);
      this.finish();
    }
  };

  private readonly tick = (now: number) => {
    const delta = this.lastFrame ? (now - this.lastFrame) / 1000 : 0;
    this.lastFrame = now;

    // On a slow device, give up some sharpness to keep the movement smooth.
    if (delta > 0.045 && delta < 1 && ++this.slowFrames === 6 && this.maxPixelRatio > 1) {
      this.maxPixelRatio = 1;
      this.fit();
    }

    this.seek(Math.min(this.time + Math.min(delta, 0.25), DURATION));
    if (this.time < DURATION) {
      this.frame = requestAnimationFrame(this.tick);
      return;
    }
    this.stop('done');
    if (this.options.loop) {
      this.loopTimer = setTimeout(() => this.toggle(), LOOP_PAUSE * 1000);
    }
  };

  private seek(time: number): void {
    this.time = time;
    this.pose(time);
    this.draw();
  }

  // ---- one moment of the animation ----

  private pose(time: number): void {
    let jolt = 0;
    this.items.forEach((item, i) => {
      const local = time - i * STEP;
      const down = easeOut(clamp01(local / LOWER));
      const on = easeInOut(clamp01((local - LOWER * 0.86) / PUSH));
      const start = SLEEVE + 0.35 + item.width;
      item.object.visible = local > 0;
      item.object.position.set(start + (item.home - start) * on, (1 - down) * 7.5, 0);
      item.object.rotation.x = (1 - down) * -0.9 + (1 - on) * -0.35 + item.turn;

      const since = local - IMPACT;
      if (since > 0) {
        jolt += Math.exp(-since * 6) * Math.sin(since * 30) * item.shake;
      }
    });
    this.bar.position.x = -jolt;
    this.bar.rotation.z = jolt * 0.12;

    this.poseLights(time);
    this.poseDust(time);
    this.poseCamera(time);
  }

  private poseLights(time: number): void {
    const color = this.restColor.clone();
    let hit = 0;
    this.plateColors.forEach((plateColor, i) => {
      const since = time - i * STEP - IMPACT;
      const flash = since > 0 ? Math.min(1, since * 8) * Math.exp(-since * 1.7) : 0;
      if (flash > 0.02) {
        color.lerp(plateColor, flash * 0.75);
        hit = Math.max(hit, flash);
      }
    });
    this.glow.material.color.copy(color);
    this.glow.material.opacity = (0.62 + 0.3 * hit) * (0.35 + 0.65 * clamp01(time / 1.4));
    this.rim.color.set('#BFD2FF').lerp(color, hit * 0.6);
    this.rim.intensity = 1.4 + hit * 2.2;

    const across = clamp01((time - (DURATION - 1.9)) / 1.7);
    this.sweep.position.set(6, 3.5, -9 + 18 * easeInOut(across));
    this.sweep.intensity = Math.sin(across * Math.PI) * 60;
  }

  private poseDust(time: number): void {
    this.dust.forEach(({ points, seeds, radius, x }, i) => {
      const age = time - i * STEP - IMPACT;
      points.visible = age > 0 && age < DUST_LIFE;
      if (!points.visible) {
        return;
      }
      const spread = 1 - Math.exp(-age * 3.2);
      const position = points.geometry.getAttribute('position');
      seeds.forEach(([angle, speed, along, weight], j) => {
        const r = radius * 0.96 + spread * speed * 0.85;
        const fall = age * age * 0.22 * weight;
        position.setXYZ(j, x + along * spread, Math.sin(angle) * r - fall, Math.cos(angle) * r);
      });
      position.needsUpdate = true;
      points.material.opacity = 0.34 * Math.min(1, age * 14) * Math.pow(1 - age / DUST_LIFE, 1.6);
      points.material.size = 0.3 + spread * 0.85;
    });
  }

  private poseCamera(time: number): void {
    // Wide while plates come in, then slowly closer on the loaded bar.
    const wide = 1 - easeInOut(clamp01((time - 5) / (DURATION - 5)));
    const angle = (1 - easeInOut(clamp01(time / DURATION))) * 0.42 - 0.02;
    const target = this.lookAt.clone();
    target.x += wide * 1.35;
    const direction = this.viewFrom.clone().applyAxisAngle(this.up, angle);
    this.camera.position.copy(target).addScaledVector(direction, this.distance * (1 + wide * 0.42));
    this.camera.lookAt(target);
    this.glow.position.copy(target).addScaledVector(direction, -6);
    this.glow.position.y += 0.4;
  }

  private draw(): void {
    if (this.distance) {
      this.poseCamera(this.time);
      this.renderer.render(this.scene, this.camera);
    }
  }

  /** Fit the barbell to the stage box, while the canvas fills the whole panel. */
  private fit(): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const stageWidth = this.stage.clientWidth;
    const stageHeight = this.stage.clientHeight;
    if (!width || !height || !stageWidth || !stageHeight) {
      return;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.maxPixelRatio));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = stageWidth / stageHeight;
    const halfView = Math.tan((this.camera.fov * Math.PI) / 360);
    this.distance = Math.max(2.42 / halfView, 2.95 / (halfView * this.camera.aspect));
    const canvasBox = this.canvas.getBoundingClientRect();
    const stageBox = this.stage.getBoundingClientRect();
    this.camera.setViewOffset(
      stageWidth, stageHeight,
      canvasBox.left - stageBox.left, canvasBox.top - stageBox.top,
      width, height,
    );
  }

  // ---- building the scene ----

  private addLights(): void {
    this.scene.environment = this.studio();
    this.scene.environmentIntensity = 0.95;

    const key = new THREE.DirectionalLight('#FFFFFF', 2.6);
    key.position.set(9, 8, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.05;
    key.shadow.radius = 5;
    const view = key.shadow.camera;
    view.left = view.bottom = -6;
    view.right = view.top = 6;
    view.near = 1;
    view.far = 30;

    this.rim.position.set(-4, 5, -7);
    this.scene.add(key, this.rim, this.sweep);
  }

  /** Soft boxes around the bar, which is what the steel reflects. */
  private studio(): THREE.Texture {
    const room = new THREE.Scene();
    room.background = new THREE.Color('#2A303A');
    const softBox = (w: number, h: number, x: number, y: number, z: number, brightness: number) => {
      const color = new THREE.Color(brightness, brightness, brightness);
      const box = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
      );
      box.position.set(x, y, z);
      box.lookAt(0, 0, 0);
      room.add(box);
    };
    softBox(9, 4, 2, 9, 3, 9);
    softBox(3, 9, 10, 2, 2, 5);
    softBox(3, 8, -3, 2, 10, 3.5);
    softBox(8, 2, 3, -8, 4, 1);
    softBox(2, 8, 3, 2, -10, 3);
    softBox(5, 5, 9, -1, 7, 2.2);
    const generator = new THREE.PMREMGenerator(this.renderer);
    const texture = generator.fromScene(room, 0.03).texture;
    generator.dispose();
    return texture;
  }

  private addGlow(): THREE.Sprite {
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.softDot(1, 0.32), transparent: true, depthWrite: false, toneMapped: false,
    }));
    glow.scale.set(15, 13, 1);
    glow.renderOrder = -2;
    this.scene.add(glow);
    return glow;
  }

  private addBar(): void {
    const steel = new THREE.MeshStandardMaterial({
      color: '#F1F3F6', metalness: 0.92, roughness: 0.24, side: THREE.DoubleSide,
    });
    const dark = new THREE.MeshStandardMaterial({ color: '#3A414E', metalness: 0.55, roughness: 0.38 });
    this.scene.add(this.bar);
    this.bar.add(
      this.rod(0.145, 110, steel, -55.3),
      this.rod(0.42, 0.16, steel, -0.08),
      this.rod(0.34, 0.2, steel, -0.26),
      this.rod(0.25, SLEEVE, steel, SLEEVE / 2),
      this.rod(0.25, 0.05, steel, SLEEVE + 0.025, 0.21),
    );

    let next = 0;
    PLATES.forEach((spec, i) => {
      const object = this.plate(spec, steel);
      this.items.push({
        object, home: next + spec.thickness / 2, width: spec.thickness, turn: TURNS[i], shake: SHAKES[i],
      });
      next += spec.thickness + 0.015;
    });

    const clip = new THREE.Group();
    const lever = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.5, 8, 16), steel);
    lever.position.y = 0.62;
    lever.rotation.z = -0.25;
    lever.castShadow = true;
    clip.add(this.rod(0.43, 0.42, dark, 0), this.rod(0.445, 0.07, steel, 0.12), lever);
    this.items.push({ object: clip, home: next + 0.21, width: 0.42, turn: 1.5, shake: 0.015 });

    this.bar.add(...this.items.map(item => item.object));
  }

  private addDust(): void {
    const map = this.softDot(0.9, 0.25);
    PLATES.forEach((spec, i) => {
      const seeds = Array.from({ length: DUST_COUNT }, (_, j) => {
        const n = i * 1000 + j;
        return [
          noise(n) * Math.PI * 2, 0.5 + noise(n + 0.3) * 1.5,
          (noise(n + 0.6) - 0.5) * 1.6, 0.35 + noise(n + 0.9) * 0.65,
        ];
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST_COUNT * 3), 3));
      const points = new THREE.Points(geometry, new THREE.PointsMaterial({
        map, color: '#E9EEF6', transparent: true, opacity: 0, depthWrite: false,
      }));
      points.frustumCulled = false;
      this.scene.add(points);
      this.dust.push({ points, seeds, radius: spec.radius, x: this.items[i].home - spec.thickness / 2 });
    });
  }

  private rod(radius: number, length: number, material: THREE.Material, x: number, endRadius = radius): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(endRadius, radius, length, 72), material);
    mesh.rotation.z = -Math.PI / 2;
    mesh.position.x = x;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  private plate(spec: PlateSpec, steel: THREE.Material): THREE.Group {
    const half = spec.thickness / 2;
    const R = spec.radius;
    const face = half - 0.1; // the printed face sits below the raised rim

    const front = [
      [0.5, face], [R - 0.46, face], [R - 0.44, face + 0.005], [R - 0.36, half - 0.012], [R - 0.33, half],
      [R - 0.12, half], [R - 0.09, half - 0.004], [R - 0.03, half - 0.035], [R - 0.004, half - 0.085], [R, half - 0.11],
    ];
    const back = front.map(([r, y]) => [r, -y]).reverse();
    const body = this.turned([...front, ...back], new THREE.MeshPhysicalMaterial({
      color: spec.color, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, side: THREE.DoubleSide,
    }));

    const e = half - 0.03;
    const hub = this.turned([
      [0.262, -e], [0.262, e - 0.03], [0.29, e], [0.52, e], [0.56, e - 0.03], [0.58, face - 0.01],
      [0.58, -face], [0.56, -e + 0.03], [0.52, -e], [0.262, -e],
    ], steel);

    const print = new THREE.Mesh(
      new THREE.RingGeometry(0.62, R - 0.47, 96),
      new THREE.MeshStandardMaterial({
        map: this.printedWeight(spec), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2,
      }),
    );
    print.receiveShadow = true;
    print.rotation.x = -Math.PI / 2;
    print.position.y = face + 0.004;
    const printTurn = new THREE.Group();
    printTurn.rotation.y = Math.PI / 2;
    printTurn.add(print);

    const alongBar = new THREE.Group();
    alongBar.rotation.z = -Math.PI / 2;
    alongBar.add(body, hub, printTurn);
    const plate = new THREE.Group();
    plate.add(alongBar);
    return plate;
  }

  private turned(profile: number[][], material: THREE.Material): THREE.Mesh {
    const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(points, 128), material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  /** "25 KG" curved around the top and bottom of the plate, with a dash at each side. */
  private printedWeight(spec: PlateSpec): THREE.Texture {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.translate(size / 2, size / 2);
    ctx.fillStyle = ctx.strokeStyle = spec.ink;

    const outer = spec.radius - 0.47;
    const scale = size / 2 / outer;
    const band = (outer - 0.68) * scale;
    const middle = 0.68 * scale + band / 2;
    const letter = Math.min(band * 0.74, 250);
    ctx.font = `900 ${letter}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const text = [...`${spec.kg} KG`];
    const widths = text.map(char => (ctx.measureText(char).width * 1.04) / middle);
    const total = widths.reduce((sum, w) => sum + w, 0);
    [0, Math.PI].forEach(centre => {
      let angle = centre - total / 2;
      text.forEach((char, i) => {
        angle += widths[i] / 2;
        ctx.save();
        ctx.rotate(angle);
        ctx.translate(0, -middle);
        ctx.fillText(char, 0, letter * 0.04);
        ctx.restore();
        angle += widths[i] / 2;
      });
    });
    ctx.lineWidth = letter * 0.16;
    [0, Math.PI].forEach(side => {
      ctx.beginPath();
      ctx.arc(0, 0, middle, side - 0.16, side + 0.16);
      ctx.stroke();
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  private softDot(centre: number, middle: number): THREE.Texture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const fade = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    fade.addColorStop(0, `rgba(255,255,255,${centre})`);
    fade.addColorStop(0.45, `rgba(255,255,255,${middle})`);
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 256, 256);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }
}
