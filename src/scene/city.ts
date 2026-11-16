// The city: one building per service, one door per published port. Plain Three.js, rendered on
// demand (only while something moves), paused off screen, DPR capped at 1.5. Kage is not drawn here:
// the page lays the canonical SVG sprite over the canvas at the position this module reports.
import {
  BoxGeometry, Color, DirectionalLight, EdgesGeometry, Group, HemisphereLight, LineBasicMaterial, LineSegments,
  Mesh, MeshLambertMaterial, OrthographicCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer, type Material,
} from 'three';
import type { Building, CityPlan, DoorState } from './layout';

const DAY = { ground: '#E7E0D3', body: '#FBF8F2', edge: '#0B0B10', window: '#D8D0C2', sky: '#F4EFE6' };
const NIGHT = { ground: '#0E1433', body: '#1A2251', edge: '#3A4590', window: '#121842', sky: '#141B3D' };
const DOOR: Record<DoorState | 'closed', { day: string; night: string; glow: number }> = {
  open: { day: '#0B0B10', night: '#FF3B5C', glow: 1 },
  public: { day: '#0B0B10', night: '#4A4A57', glow: 0 },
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

export interface City {
  update(plan: CityPlan): void;
  setIntruder(on: boolean): void;
  closeDoor(service: string, hostPort: number): boolean;
  dispose(): void;
}

interface BuiltDoor {
  mesh: Mesh<PlaneGeometry, MeshLambertMaterial>;
  beam: Mesh<PlaneGeometry, MeshLambertMaterial>;
  state: DoorState | 'closed';
  service: string;
  label: string;
  hostPort: number;
  world: Vector3;
}

const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

export function createCity(
  canvas: HTMLCanvasElement,
  onFrame: (anchors: Anchor[], kage: { x: number; y: number; visible: boolean }) => void,
  opts: { reducedMotion: boolean },
): City {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  const scene = new Scene();
  scene.background = new Color(DAY.sky);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const hemi = new HemisphereLight('#ffffff', '#b8b0a2', 1.6);
  const sun = new DirectionalLight('#ffffff', 1.4);
  sun.position.set(6, 12, 4);
  scene.add(hemi, sun);

  const ground = new Mesh(new PlaneGeometry(1, 1), new MeshLambertMaterial({ color: DAY.ground }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  let group = new Group();
  scene.add(group);
  let doors: BuiltDoor[] = [];
  let bodies: { mesh: Mesh; edges: LineSegments; windows: Mesh[]; building: Building }[] = [];
  let plan: CityPlan = { buildings: [], worst: null, extent: 1, hidden: 0 };
  let lookY = 0.6;
  let night = 0; // 0 day … 1 night
  let nightTarget = 0;
  let buildStart = -1;
  let raf = 0;
  let visible = true;
  let pointer = { x: 0, y: 0 };
  let parallax = { x: 0, y: 0 };

  const geoBox = new BoxGeometry(1, 1, 1);
  geoBox.translate(0, 0.5, 0);
  const geoEdges = new EdgesGeometry(geoBox);
  const geoPlane = new PlaneGeometry(1, 1);

  function disposeGroup() {
    group.traverse((o) => {
      const m = (o as Mesh).material as Material | undefined;
      m?.dispose();
    });
    scene.remove(group);
    group = new Group();
    scene.add(group);
  }

  let windowMat = new MeshLambertMaterial({ color: DAY.window });
  function build(p: CityPlan) {
    disposeGroup();
    windowMat = new MeshLambertMaterial({ color: DAY.window });
    doors = [];
    bodies = [];
    for (const b of p.buildings) {
      const w = 1.9;
      const body = new Mesh(geoBox, new MeshLambertMaterial({ color: DAY.body }));
      body.scale.set(w, b.height, w);
      body.position.set(b.x, 0, b.z);
      const edges = new LineSegments(geoEdges, new LineBasicMaterial({ color: DAY.edge }));
      edges.scale.copy(body.scale);
      edges.position.copy(body.position);
      group.add(body, edges);

      // Windows on the two faces the camera sees, in rows above the doors.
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
      bodies.push({ mesh: body, edges, windows, building: b });

      // Doors along the front face (+z), the face that looks at the camera.
      const n = b.doors.length;
      b.doors.forEach((d, i) => {
        const door = new Mesh(geoPlane, new MeshLambertMaterial({ color: DOOR[d.state].day, emissive: '#000000' }));
        door.scale.set(0.3, 0.62, 1);
        const x = b.x + (i - (n - 1) / 2) * (w / Math.max(n, 3));
        door.position.set(x, 0.31, b.z + w / 2 + 0.01);
        const beam = new Mesh(geoPlane, new MeshLambertMaterial({ color: '#FF3B5C', emissive: '#FF3B5C', transparent: true, opacity: 0, depthWrite: false }));
        beam.rotation.x = -Math.PI / 2;
        beam.scale.set(0.3, 1.4, 1);
        beam.position.set(x, 0.02, b.z + w / 2 + 0.72);
        group.add(door, beam);
        doors.push({ mesh: door, beam, state: d.state, service: b.service, label: d.label, hostPort: d.hostPort, world: new Vector3(x, 0.6, b.z + w / 2) });
      });
    }
    lookY = Math.max(0.6, Math.max(0, ...p.buildings.map((b) => b.height)) * 0.42);
    const size = Math.max(p.extent + 4, 8);
    ground.scale.set(size, size, 1);
  }

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const view = Math.max(plan.extent * 0.5, 3.6);
    camera.left = -view * aspect;
    camera.right = view * aspect;
    camera.top = view;
    camera.bottom = -view;
    camera.updateProjectionMatrix();
    kick();
  }

  const mix = (a: string, b: string, t: number) => new Color(a).lerp(new Color(b), t);

  function paint(now: number) {
    const build = buildStart < 0 ? 1 : opts.reducedMotion ? 1 : (now - buildStart) / 1000;
    bodies.forEach(({ mesh, edges, windows, building }, i) => {
      const k = easeOut((build - i * 0.04) / 0.7) || 0.001;
      mesh.scale.y = edges.scale.y = Math.max(building.height * k, 0.001);
      (mesh.material as MeshLambertMaterial).color.copy(mix(DAY.body, NIGHT.body, night));
      (edges.material as LineBasicMaterial).color.copy(mix(DAY.edge, NIGHT.edge, night));
      for (const win of windows) win.visible = win.userData.y < building.height * k;
    });
    for (const d of doors) {
      const c = DOOR[d.state];
      d.mesh.material.color.copy(mix(c.day, c.night, night));
      d.mesh.material.emissive.copy(new Color(c.night)).multiplyScalar(c.glow * night * 0.8);
      d.beam.material.opacity = d.state === 'open' ? 0.32 * night : 0;
      d.mesh.visible = build > 0.6;
    }
    windowMat.color.copy(mix(DAY.window, NIGHT.window, night));
    (ground.material as MeshLambertMaterial).color.copy(mix(DAY.ground, NIGHT.ground, night));
    (scene.background as Color).copy(mix(DAY.sky, NIGHT.sky, night));
    hemi.intensity = 1.6 - 0.9 * night;
    sun.intensity = 1.4 - 1.0 * night;

    const r = 22;
    camera.position.set(r + parallax.x, r * 0.82 + parallax.y, r - parallax.x);
    camera.lookAt(0, lookY, 0);
    renderer.render(scene, camera);

    const rect = { w: canvas.clientWidth, h: canvas.clientHeight };
    const project = (v: Vector3) => {
      const p = v.clone().project(camera);
      return { x: (p.x * 0.5 + 0.5) * rect.w, y: (-p.y * 0.5 + 0.5) * rect.h };
    };
    const anchors: Anchor[] = [];
    for (const { building } of bodies) {
      const p = project(new Vector3(building.x, building.height + 0.3, building.z));
      anchors.push({ kind: 'service', service: building.service, label: building.service, state: 'public', ...p, visible: build >= 1 });
    }
    for (const d of doors) {
      if (d.state !== 'open' && d.state !== 'closed') continue;
      const p = project(d.world);
      anchors.push({ kind: 'door', service: d.service, label: d.label, state: d.state, ...p, visible: build >= 1 && night > 0.5 });
    }
    const worst = bodies.find((b) => b.building.service === plan.worst);
    const kage = worst
      ? { ...project(new Vector3(worst.building.x, worst.building.height + 2.2, worst.building.z)), visible: true }
      : { x: rect.w / 2, y: rect.h * 0.4, visible: true };
    onFrame(anchors, kage);
  }

  function animating(now: number) {
    const building = buildStart >= 0 && !opts.reducedMotion && now - buildStart < 1300;
    const nightMoving = Math.abs(night - nightTarget) > 0.002;
    const parallaxMoving = Math.abs(parallax.x - pointer.x) + Math.abs(parallax.y - pointer.y) > 0.002;
    return building || nightMoving || parallaxMoving;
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
    if (opts.reducedMotion || e.pointerType !== 'mouse') return;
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
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointermove', onPointer);
      disposeGroup();
      geoBox.dispose();
      geoEdges.dispose();
      geoPlane.dispose();
      renderer.dispose();
    },
  };
}
