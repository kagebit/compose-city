// The city: one building per service, one door per published port. Plain Three.js, rendered on
// demand, paused off screen, DPR capped at 1.5. Kage is not drawn here: the page lays the
// canonical SVG sprite over the canvas at the position this module reports.
//
// Two ways to drive it. Interactive (the demo console): it animates itself between states.
// Driven (the scroll story): drive(state) sets everything from the scroll position and paints
// one frame, so the visitor's scroll is the only clock.
import {
  BoxGeometry, BufferGeometry, Color, DirectionalLight, EdgesGeometry, Float32BufferAttribute, Group, HemisphereLight,
  LineBasicMaterial, LineSegments, Mesh, MeshLambertMaterial, OrthographicCamera, PlaneGeometry, Scene, ShadowMaterial, Vector3,
  WebGLRenderer, type Material,
} from 'three';
import type { Building, CityPlan, DoorState } from './layout';

// the shared palette (src/palette) as three.js needs it: ground = night, body = raise, sky = deep
const DAY = { ground: '#141B3D', body: '#1A2250', edge: '#3A4378', window: '#262F66', sky: '#0D1230', scaffold: '#3A4378' };
const NIGHT = { ground: '#0B0B10', body: '#141B3D', edge: '#2A3263', window: '#0D1230', sky: '#0B0B10', scaffold: '#2A3263' };
// The scroll story stands on the page itself: stone by day, no ground of its own, only what blocks the sun.
// Night is the colour of the shadows, so when they grow long enough there is nothing else left.
const STONE = { ground: '#E2E3E0', body: '#FFFFFF', edge: '#141B3D', window: '#141B3D', sky: '#E2E3E0', scaffold: '#141B3D' };
const DUSK = { ground: '#0D1230', body: '#141B3D', edge: '#2A3263', window: '#0D1230', sky: '#0D1230', scaffold: '#2A3263' };
const DOOR: Record<DoorState | 'closed', { day: string; night: string; glow: number }> = {
  open: { day: '#0B0B10', night: '#FF3B5C', glow: 1 },
  public: { day: '#0B0B10', night: '#45454F', glow: 0 },
  bound: { day: '#166534', night: '#22C55E', glow: 0.4 },
  closed: { day: '#166534', night: '#22C55E', glow: 0.4 },
};

export interface Anchor {
  kind: 'service' | 'door';
  service: string;
  label: string;
  state: DoorState | 'closed';
  x: number;
  y: number;
  visible: boolean;
}

/** Everything the scroll story controls. */
export interface DriveState {
  build: number; // 0…1, how much of the city stands
  night: number; // 0 day … 1 night
  sun: number; // 0 high … 1 on the horizon
  lit: number; // how many open doors glow (fractional fades the next one in)
  closed: number; // how many open doors are closed
  zoom: number; // 1 = the whole city
  focus: string | null; // service the camera leans towards
  orbit: number; // radians around the city
  labels: boolean; // service names
  pan: number; // world units along the screen's horizontal; negative moves the city right
}

export interface City {
  update(plan: CityPlan): void;
  setIntruder(on: boolean): void;
  closeDoor(service: string, hostPort: number): boolean;
  drive(state: DriveState): void;
  dispose(): void;
}

interface BuiltDoor {
  mesh: Mesh<PlaneGeometry, MeshLambertMaterial>;
  beam: Mesh<BufferGeometry, MeshLambertMaterial>;
  state: DoorState | 'closed';
  service: string;
  label: string;
  hostPort: number;
  world: Vector3;
}

const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1);
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** Scaffolding for one building: four poles and a ring every storey, a little wider than the walls. */
function scaffoldGeometry(w: number, h: number): BufferGeometry {
  const r = w / 2 + 0.12;
  const pts: number[] = [];
  const corners = [[-r, -r], [r, -r], [r, r], [-r, r]];
  for (const [x, z] of corners) pts.push(x, 0, z, x, h + 0.2, z);
  for (let y = 0.42; y <= h + 0.2; y += 0.42) {
    for (let i = 0; i < 4; i++) {
      const [x1, z1] = corners[i];
      const [x2, z2] = corners[(i + 1) % 4];
      pts.push(x1, y, z1, x2, y, z2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pts, 3));
  return g;
}

export function createCity(
  canvas: HTMLCanvasElement,
  onFrame: (anchors: Anchor[], kage: { x: number; y: number; visible: boolean }) => void,
  opts: { reducedMotion: boolean; stone?: boolean },
): City {
  const [day, dark] = opts.stone ? [STONE, DUSK] : [DAY, NIGHT];
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  const scene = new Scene();
  scene.background = new Color(day.sky);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const hemi = new HemisphereLight('#ffffff', '#b8b0a2', 1.6);
  const sun = new DirectionalLight('#ffffff', 1.4);
  scene.add(hemi, sun);

  const ground = new Mesh(new PlaneGeometry(1, 1), opts.stone ? new ShadowMaterial({ color: dark.sky, opacity: 1 }) : new MeshLambertMaterial({ color: day.ground }));
  ground.rotation.x = -Math.PI / 2;
  if (opts.stone) {
    renderer.shadowMap.enabled = sun.castShadow = ground.receiveShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 120 });
  }
  scene.add(ground);

  let group = new Group();
  scene.add(group);
  let doors: BuiltDoor[] = [];
  let bodies: { mesh: Mesh; edges: LineSegments; scaffold: LineSegments; windows: Mesh[]; building: Building }[] = [];
  let plan: CityPlan = { buildings: [], worst: null, extent: 1, hidden: 0 };
  let lookY = 0.6;
  let night = 0;
  let nightTarget = 0;
  let buildStart = -1;
  let raf = 0;
  let visible = true;
  let pointer = { x: 0, y: 0 };
  const parallax = { x: 0, y: 0 };
  let driven: DriveState | null = null;

  const geoBox = new BoxGeometry(1, 1, 1);
  geoBox.translate(0, 0.5, 0);
  const geoEdges = new EdgesGeometry(geoBox);
  const geoPlane = new PlaneGeometry(1, 1);
  // the light of an open door, widening over the ground
  const geoBeam = new BufferGeometry();
  geoBeam.setAttribute('position', new Float32BufferAttribute([-0.15, 0, 0, -0.7, -2.8, 0, 0.7, -2.8, 0, 0.15, 0, 0], 3));
  geoBeam.setIndex([0, 1, 2, 0, 2, 3]);
  geoBeam.computeVertexNormals();
  let windowMat = new MeshLambertMaterial({ color: day.window });
  const scaffoldMat = new LineBasicMaterial({ color: day.scaffold, transparent: true, opacity: 0 });

  function disposeGroup() {
    group.traverse((o) => {
      const m = (o as Mesh).material as Material | undefined;
      if (m && m !== scaffoldMat) m.dispose();
      if (o.userData.ownGeometry) (o as LineSegments).geometry.dispose();
    });
    scene.remove(group);
    group = new Group();
    scene.add(group);
  }

  function build(p: CityPlan) {
    disposeGroup();
    windowMat = new MeshLambertMaterial({ color: day.window });
    doors = [];
    bodies = [];
    for (const b of p.buildings) {
      const w = 1.9;
      const body = new Mesh(geoBox, new MeshLambertMaterial({ color: day.body }));
      body.scale.set(w, b.height, w);
      body.castShadow = !!opts.stone;
      body.position.set(b.x, 0, b.z);
      const edges = new LineSegments(geoEdges, new LineBasicMaterial({ color: day.edge }));
      edges.scale.copy(body.scale);
      edges.position.copy(body.position);
      const scaffold = new LineSegments(scaffoldGeometry(w, b.height), scaffoldMat);
      scaffold.userData.ownGeometry = true;
      scaffold.position.set(b.x, 0, b.z);
      group.add(body, edges, scaffold);

      const windows: Mesh[] = [];
      const rows = Math.max(1, Math.floor((b.height - 0.9) / 0.42));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 3; c++) {
          for (const face of [0, 1]) {
            const win = new Mesh(geoPlane, windowMat);
            win.scale.set(0.32, 0.2, 1);
            const y = 0.95 + r * 0.42;
            const off = (c - 1) * 0.55;
            if (face === 0) win.position.set(b.x + off, y, b.z + w / 2 + 0.005);
            else {
              win.position.set(b.x + w / 2 + 0.005, y, b.z + off);
              win.rotation.y = Math.PI / 2;
            }
            win.userData.y = y;
            windows.push(win);
            group.add(win);
          }
        }
      }
      bodies.push({ mesh: body, edges, scaffold, windows, building: b });

      const n = b.doors.length;
      b.doors.forEach((d, i) => {
        const door = new Mesh(geoPlane, new MeshLambertMaterial({ color: DOOR[d.state].day, emissive: '#000000' }));
        door.scale.set(0.3, 0.62, 1);
        const x = b.x + (i - (n - 1) / 2) * (w / Math.max(n, 3));
        door.position.set(x, 0.31, b.z + w / 2 + 0.01);
        const beam = new Mesh(opts.stone ? geoBeam : geoPlane, new MeshLambertMaterial({ color: '#FF3B5C', emissive: '#FF3B5C', transparent: true, opacity: 0, depthWrite: false }));
        beam.rotation.x = -Math.PI / 2;
        if (!opts.stone) beam.scale.set(0.3, 1.4, 1);
        beam.position.set(x, 0.02, b.z + w / 2 + (opts.stone ? 0 : 0.72));
        group.add(door, beam);
        doors.push({ mesh: door, beam, state: d.state, service: b.service, label: d.label, hostPort: d.hostPort, world: new Vector3(x, 0.6, b.z + w / 2) });
      });
    }
    lookY = Math.max(0.6, Math.max(0, ...p.buildings.map((b) => b.height)) * 0.42);
    const size = opts.stone ? 120 : Math.max(p.extent + 4, 8);
    ground.scale.set(size, size, 1);
  }

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const view = Math.max(plan.extent * 0.5, 3.6) * (opts.stone ? Math.max(1, 16 / 9 / aspect) : aspect < 1 ? 1.35 : 1); // portrait frames need more height; the story keeps its width, the words stand beside it
    camera.left = -view * aspect;
    camera.right = view * aspect;
    camera.top = view;
    camera.bottom = -view;
    camera.updateProjectionMatrix();
    kick();
  }

  const mix = (a: string | Color, b: string | Color, t: number) => new Color(a).lerp(new Color(b), t);

  function paint(now: number) {
    const n = bodies.length || 1;
    const timeBuild = buildStart < 0 || opts.reducedMotion ? 1 : (now - buildStart) / 1000;
    const nightNow = driven ? driven.night : night;
    const stage = (i: number) => (driven ? clamp01(driven.build * (n + 1.5) - i) : clamp01((timeBuild - i * 0.04) / 0.7));
    const openDoors = doors.filter((d) => d.state === 'open' || d.state === 'closed');

    bodies.forEach(({ mesh, edges, scaffold, windows, building }, i) => {
      // Each building rises in turn; its scaffolding stands one step ahead of the finished floors.
      const k = stage(i);
      const shown = Math.max(building.height * easeOut(k), 0.001);
      mesh.scale.y = edges.scale.y = shown;
      scaffold.visible = k > 0 && k < 1;
      (mesh.material as MeshLambertMaterial).color.copy(mix(day.body, dark.body, nightNow));
      (edges.material as LineBasicMaterial).color.copy(mix(day.edge, dark.edge, nightNow));
      for (const win of windows) win.visible = win.userData.y < shown;
    });
    scaffoldMat.opacity = 0.9;
    scaffoldMat.color.copy(mix(day.scaffold, dark.scaffold, nightNow));
    windowMat.color.copy(mix(day.window, dark.window, nightNow));

    for (const d of doors) {
      let state = d.state;
      let glow = 1;
      const idx = openDoors.indexOf(d);
      if (driven && idx >= 0) {
        state = idx < driven.closed ? 'closed' : 'open';
        glow = state === 'open' ? clamp01(driven.lit - idx) : 1;
      }
      const c = DOOR[state];
      const nightColor = state === 'open' ? mix(c.day, c.night, glow) : new Color(c.night);
      d.mesh.material.color.copy(mix(c.day, nightColor, nightNow));
      d.mesh.material.emissive.copy(new Color(c.night)).multiplyScalar(c.glow * nightNow * 0.8 * glow);
      d.beam.material.opacity = state === 'open' ? 0.32 * nightNow * glow : 0;
      d.mesh.visible = stage(bodies.findIndex((b) => b.building.service === d.service)) > 0.6;
    }
    if (!opts.stone) (ground.material as MeshLambertMaterial).color.copy(mix(day.ground, dark.ground, nightNow));
    (scene.background as Color).copy(mix(day.sky, dark.sky, nightNow));
    hemi.intensity = 1.6 - 0.9 * nightNow;
    sun.intensity = 1.4 - 1.0 * nightNow;
    // The sun sinks towards the horizon as night falls: the scroll is the sun.
    if (opts.stone) sun.position.set(7, 24 - 22.8 * Math.sqrt(driven?.sun ?? 0), -6).multiplyScalar(3);
    else sun.position.set(6, 12 - 10 * nightNow, 4 + 6 * nightNow);

    const focusB = driven?.focus ? bodies.find((b) => b.building.service === driven!.focus)?.building : undefined;
    const zoom = driven ? driven.zoom : 1;
    const pull = 1 - 1 / zoom;
    const tx = focusB ? focusB.x * pull : 0;
    const tz = focusB ? focusB.z * pull : 0;
    const ang = Math.PI / 4 + (driven ? driven.orbit : 0);
    const pan = driven ? driven.pan : 0;
    const r = 31;
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    const px = tx + Math.cos(ang) * pan;
    const pz = tz - Math.sin(ang) * pan;
    camera.position.set(px + Math.sin(ang) * r + parallax.x, 18 + parallax.y, pz + Math.cos(ang) * r - parallax.x);
    camera.lookAt(px, lookY, pz);
    renderer.render(scene, camera);

    const rect = { w: canvas.clientWidth, h: canvas.clientHeight };
    const project = (v: Vector3) => {
      const p = v.clone().project(camera);
      return { x: (p.x * 0.5 + 0.5) * rect.w, y: (-p.y * 0.5 + 0.5) * rect.h };
    };
    const built = stage(n - 1) >= 1;
    const anchors: Anchor[] = [];
    for (const { building } of bodies) {
      const p = project(new Vector3(building.x, building.height + 0.3, building.z));
      anchors.push({ kind: 'service', service: building.service, label: building.service, state: 'public', ...p, visible: built && (!driven || driven.labels) });
    }
    for (const d of doors) {
      const idx = openDoors.indexOf(d);
      if (idx < 0) continue;
      const state = driven ? (idx < driven.closed ? 'closed' : 'open') : d.state;
      const lit = driven ? driven.lit - idx >= 0.5 || state === 'closed' : true;
      const p = project(d.world);
      anchors.push({ kind: 'door', service: d.service, label: d.label, state, ...p, visible: built && nightNow > 0.5 && lit });
    }
    const target = bodies.find((b) => b.building.service === (focusB?.service ?? plan.worst));
    const kage = target
      ? { ...project(new Vector3(target.building.x, target.building.height + (opts.stone ? 0 : 2.2), target.building.z)), visible: true }
      : { x: rect.w / 2, y: rect.h * 0.4, visible: true };
    onFrame(anchors, kage);
  }

  function animating(now: number) {
    if (driven) return false;
    const buildingNow = buildStart >= 0 && !opts.reducedMotion && now - buildStart < 1300;
    const nightMoving = Math.abs(night - nightTarget) > 0.002;
    const parallaxMoving = Math.abs(parallax.x - pointer.x) + Math.abs(parallax.y - pointer.y) > 0.002;
    return buildingNow || nightMoving || parallaxMoving;
  }

  function frame(now: number) {
    raf = 0;
    const step = opts.reducedMotion ? 1 : 0.12;
    night += (nightTarget - night) * step;
    parallax.x += (pointer.x - parallax.x) * step;
    parallax.y += (pointer.y - parallax.y) * step;
    paint(now);
    if (visible && animating(now)) raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (!raf && visible) raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) kick();
  });
  io.observe(canvas);
  const onPointer = (e: PointerEvent) => {
    if (opts.reducedMotion || e.pointerType !== 'mouse' || driven) return;
    const r = canvas.getBoundingClientRect();
    pointer = { x: ((e.clientX - r.left) / r.width - 0.5) * 2.4, y: ((e.clientY - r.top) / r.height - 0.5) * -1.2 };
    kick();
  };
  canvas.addEventListener('pointermove', onPointer);
  canvas.addEventListener('pointerleave', () => ((pointer = { x: 0, y: 0 }), kick()));

  return {
    update(p) {
      plan = p;
      build(p);
      buildStart = performance.now();
      resize();
    },
    setIntruder(on) {
      nightTarget = on ? 1 : 0;
      kick();
    },
    closeDoor(service, hostPort) {
      const d = doors.find((x) => x.service === service && x.hostPort === hostPort && x.state === 'open');
      if (!d) return false;
      d.state = 'closed';
      kick();
      return true;
    },
    drive(state) {
      driven = state;
      kick();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointermove', onPointer);
      disposeGroup();
      geoBox.dispose();
      geoEdges.dispose();
      geoPlane.dispose();
      geoBeam.dispose();
      scaffoldMat.dispose();
      renderer.dispose();
    },
  };
}
