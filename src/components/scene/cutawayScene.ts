import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AnimationMixer,
  BoxGeometry,
  BufferAttribute,
  Color,
  Group,
  LoopOnce,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
  type BufferGeometry,
  type MeshStandardMaterial,
  type Object3D,
  type Texture,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Rgb } from '@/lib/constellation';
import { DIM, DISTANCE, FIT_WIDTH, FRAME, GLOW, LASER, LAYERS, PITCH, YAW, leftOf, sample } from './timeline';

const MODEL = '/models/cutaway.glb';
const BLENDER_FPS = 24;
const FOV = 33.4; // 60 mm lens of the Blender camera
const RAD = Math.PI / 180;

export interface CutawayScene {
  /** Target scroll progress; the object eases towards it. */
  setProgress: (p: number) => void;
  /** Pointer position, -1..1 from the centre of the screen. */
  setPointer: (x: number, y: number) => void;
  setAccent: (rgb: Rgb) => void;
  resize: (width: number, height: number, dpr: number) => void;
  /** Advances by `dt` (in 60 fps frames) and draws. */
  render: (dt: number) => void;
  dispose: () => void;
}

/** Lets input and scrolling through between the heavy steps of the start-up. */
const yieldToMain = () => new Promise<void>((resolve) => setTimeout(resolve));

/** Light in the seams and on the boards: lit above the laser line, embers below it. */
function accentMaterial(color: Color, laser: { value: number }, time: { value: number }) {
  return new ShaderMaterial({
    uniforms: { uColor: { value: color }, uLaser: laser, uTime: time, uLit: { value: 1 } },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uLaser; uniform float uTime; uniform float uLit;
      varying vec3 vWorld;
      void main() {
        float ember = 0.62 + 0.16 * sin(uTime * 0.9);
        float cut = smoothstep(uLaser - 0.12, uLaser + 0.12, vWorld.y);
        float flow = 0.86 + 0.14 * sin(vWorld.y * 7.0 + uTime * 1.6);
        float light = mix(ember, uLit * flow, cut) + 1.6 * exp(-pow((vWorld.y - uLaser) * 7.0, 2.0));
        vec3 c = uColor * light;
        // Bright parts burn towards white, like a real emitter.
        c = mix(c, vec3(1.0), 0.45 * smoothstep(0.75, 1.7, light));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** Studio light as an environment map: a few soft boxes in a dark room, rendered once. */
function studio(renderer: WebGLRenderer): Texture {
  const room = new Scene();
  const box = new BoxGeometry();
  const lamp = (x: number, y: number, z: number, w: number, h: number, d: number, power: number) => {
    const m = new Mesh(box, new MeshBasicMaterial({ color: new Color(power, power, power * 1.04) }));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    room.add(m);
  };
  room.background = new Color(0.012, 0.013, 0.017);
  lamp(-6, 2, 3, 0.2, 8, 1.6, 9);
  lamp(6, 1.5, 1.5, 0.2, 8, 1, 12);
  lamp(0, 7, 3, 7, 0.2, 1.4, 7);
  lamp(-2, 2, 9, 3.5, 2.5, 0.2, 1.1);
  lamp(3, 1, -7, 3, 5, 0.2, 4);
  const pmrem = new PMREMGenerator(renderer);
  const texture = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  box.dispose();
  room.traverse((o) => o instanceof Mesh && (o.material as MeshBasicMaterial).dispose());
  return texture;
}

/** Maps the picture across the front of the screen mesh. */
function planarUv(geometry: BufferGeometry) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - min.x) / (max.x - min.x);
    uv[i * 2 + 1] = (pos.getY(i) - min.y) / (max.y - min.y);
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
}

export async function createCutawayScene(canvas: HTMLCanvasElement, { accent, screens }: { accent: Rgb; screens: readonly string[] }): Promise<CutawayScene> {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // Asking for shader errors forces the driver to finish compiling on the main thread.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const textures = new TextureLoader();
  let gltf, pictures: Texture[];
  try {
    [gltf, pictures] = await Promise.all([loader.loadAsync(MODEL), Promise.all(screens.map((src) => textures.loadAsync(src)))]);
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  for (const texture of pictures) {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
  }

  await yieldToMain();
  const scene = new Scene();
  scene.environment = studio(renderer);
  await yieldToMain();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);

  const color = new Color();
  const laser = { value: 2.4 };
  const time = { value: 0 };

  const model = gltf.scene;
  const pivot = new Group();
  pivot.rotation.order = 'XYZ'; // turn first, then tilt towards the viewer
  pivot.add(model);
  scene.add(pivot);

  const panel = model.getObjectByName('ScreenImage') as Mesh;
  planarUv(panel.geometry);
  const layers = LAYERS.map((name, index) => {
    const node = model.getObjectByName(`Layer_${name}`) as Object3D;
    const material = accentMaterial(color, laser, time);
    node.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const id = (o.material as { name: string }).name;
      if (id.startsWith('Accent')) o.material = material;
      // Black glass: only a hint of the soft boxes, or the whole front turns white.
      // (envMapIntensity only works on a material's own map, not on scene.environment.)
      const reflection = { Glass: 0.07, Edge: 0.45 }[id];
      if (reflection) {
        const own = o.material as MeshStandardMaterial;
        own.envMap = scene.environment;
        own.envMapIntensity = reflection;
      }
    });
    // The lit parts spill onto their own board. The front glass has nothing to spill on.
    let light: PointLight | null = null;
    if (name !== 'Screen') {
      light = new PointLight(color, 0, 2.6, 1.6);
      light.color = color; // shared, so it follows the theme
      light.position.set(0, 0.1, 0.8);
      node.add(light);
    }
    // Every layer shows a screen of the app; the model only has one on the front layer.
    const screen = new MeshBasicMaterial({ map: pictures[index], toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const own = name === 'Screen' ? panel : panel.clone();
    own.material = screen;
    if (own !== panel) node.add(own);
    return { node, material, light, screen };
  });

  const mixer = new AnimationMixer(model);
  for (const clip of gltf.animations) {
    const action = mixer.clipAction(clip);
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
  }

  const beamMaterial = new ShaderMaterial({
    uniforms: { uColor: { value: color }, uPower: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 uColor; uniform float uPower; varying vec2 vUv;
      void main() {
        float x = abs(vUv.x - 0.5) * 2.0, y = abs(vUv.y - 0.5) * 2.0;
        float core = exp(-pow(y * 26.0, 2.0)), halo = exp(-pow(y * 4.0, 2.0)) * 0.22;
        float a = (core + halo) * pow(1.0 - x, 1.4) * uPower;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.6) * a, a);
        #include <colorspace_fragment>
      }`,
  });
  const beam = new Mesh(new PlaneGeometry(6.5, 0.5), beamMaterial);
  beam.position.z = 1.4;
  scene.add(beam);

  const setAccent = ({ r, g, b }: Rgb) => color.setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
  setAccent(accent);

  // Compile in the background, so the first frame does not freeze the page.
  await renderer.compileAsync(scene, camera);
  for (const texture of pictures) renderer.initTexture(texture); // uploaded now, not in the middle of the scroll

  let target = 0;
  let progress = -1; // first frame jumps straight to the target
  let width = 1;
  let height = 1;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  const apply = (p: number) => {
    mixer.setTime((sample(FRAME, p) - 1) / BLENDER_FPS);
    pivot.rotation.y = (sample(YAW, p) + pointer.x * 7) * RAD;
    pivot.rotation.x = (sample(PITCH, p) + pointer.y * 4) * RAD;

    laser.value = sample(LASER, p);
    beam.position.y = laser.value;
    beamMaterial.uniforms.uPower.value = Math.max(0, 1 - Math.pow(Math.abs(laser.value) / 2.4, 6));
    beam.visible = beamMaterial.uniforms.uPower.value > 0.002;

    const left = LAYERS.map((_, i) => leftOf(i, p));
    const front = left.reduce((sum, value) => sum + value, 0); // index of the front screen
    const dim = sample(DIM, p);
    const glow = sample(GLOW, p);
    const cut = 1 - (laser.value + 2.4) / 4.8;
    layers.forEach(({ node, material, light, screen }, i) => {
      // Screens waiting behind the front one are dimmed; the next one lights up as it comes.
      const shade = dim * Math.min(1, Math.max(0, i - front));
      const lit = glow * (1 - 0.6 * shade);
      material.uniforms.uLit.value = lit;
      if (light) light.intensity = cut * lit * 1.5 * sample([[0.12, 0], [0.24, 1]], p);
      node.position.y = left[i] * 5; // a finished screen flies up, out of view
      node.visible = left[i] < 1;
      screen.color.setScalar(1 - 0.72 * shade);
    });
    // The whole stack moves up by one place, so the front screen is always at the same spot.
    model.position.z = layers.reduce((sum, { node }, i) => (i > 0 ? sum + left[i - 1] * (layers[i - 1].node.position.z - node.position.z) : sum), 0);

    // Wide screens: object on the right, text on the left. Tall ones: object above the text.
    const aspect = width / height;
    const wide = aspect > 1;
    const visible = 2 * Math.tan((FOV / 2) * RAD); // visible height at distance 1
    const fitWidth = sample(FIT_WIDTH, p) / (visible * aspect * (wide ? 0.54 : 0.94));
    camera.position.z = Math.max(sample(DISTANCE, p) * (wide ? 1 : 1.7), fitWidth);
    camera.setViewOffset(width, height, wide ? -width * 0.22 : 0, wide ? 0 : height * 0.2, width, height);
  };

  return {
    setProgress: (p) => {
      target = p;
      if (progress < 0) progress = p;
    },
    setPointer: (x, y) => {
      pointer.tx = x;
      pointer.ty = y;
    },
    setAccent,
    resize: (w, h, dpr) => {
      width = w;
      height = h;
      camera.aspect = w / h;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    },
    render: (dt) => {
      time.value += dt / 60;
      progress += (target - progress) * (1 - Math.exp(-0.14 * dt));
      const ease = 1 - Math.exp(-0.06 * dt);
      pointer.x += (pointer.tx - pointer.x) * ease;
      pointer.y += (pointer.ty - pointer.y) * ease;
      apply(progress);
      renderer.render(scene, camera);
    },
    dispose: () => {
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) m.dispose();
      });
      for (const texture of pictures) texture.dispose();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
