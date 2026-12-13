import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Issue } from "@/content/issues";
import { bendLeaf, COLS, leafCount, ROWS } from "./leafMath";
import { createPageTexture, PH, PW, type PageTex } from "./pageCanvas";

export const PAGE_W = 1.5;
export const PAGE_H = 2;
const T = 0.0065; // leaf thickness (exaggerated slightly so the stack reads)
const FOV = 32;

export type SceneState = {
  flipped: number;
  mobile: boolean;
  side: "left" | "right";
  zoom: null | "left" | "right";
};
export type SceneHandlers = {
  canDrag: (dir: 1 | -1) => boolean;
  commit: (dir: 1 | -1) => void;
  turn: (dir: 1 | -1) => void;
  swipe: (dir: 1 | -1) => void;
  jump: (page: number) => void;
  zoom: (side: "left" | "right") => void;
};

type Leaf = {
  group: THREE.Group;
  geom: THREE.BufferGeometry;
  front: THREE.Mesh;
  back: THREE.Mesh;
  frontMat: THREE.MeshStandardMaterial;
  backMat: THREE.MeshStandardMaterial;
  p: number;
  dir: number;
  corner: number;
  dragging: boolean;
  dragP: number;
  dirty: boolean;
};

function makeLeafGeometry() {
  const g = new THREE.BufferGeometry();
  const n = (COLS + 1) * (ROWS + 1);
  const pos = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  let k = 0;
  for (let j = 0; j <= ROWS; j++)
    for (let i = 0; i <= COLS; i++) {
      uv[k++] = i / COLS;
      uv[k++] = j / ROWS;
    }
  const idx: number[] = [];
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const a = j * (COLS + 1) + i, b = a + 1, c = a + COLS + 1, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function paperMaterial(glossy: boolean, side: THREE.Side) {
  const m = glossy
    ? new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.22 })
    : new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
  m.side = side;
  m.color.set("#ece6da");
  return m;
}

function tableTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#6b5a49";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const v = Math.random();
    g.fillStyle = `rgba(${v > 0.5 ? "255,240,220" : "30,20,10"},${0.03 + Math.random() * 0.05})`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 10);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Magazine({ issue, state, handlers, flipped }: { issue: Issue; flipped: number; state: React.RefObject<SceneState>; handlers: React.RefObject<SceneHandlers> }) {
  const pages = issue.pages.length;
  const N = leafCount(pages);
  const outer = useRef<THREE.Group>(null);
  const local = useRef<THREE.Group>(null);
  const leftStack = useRef<THREE.Mesh>(null);
  const rightStack = useRef<THREE.Mesh>(null);
  const { gl, size } = useThree();
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null;
  const texCache = useRef(new Map<number, PageTex>());

  const leaves = useMemo<Leaf[]>(
    () =>
      Array.from({ length: N }, (_, i) => {
        const geom = makeLeafGeometry();
        const frontMat = paperMaterial(i === 0, THREE.FrontSide);
        const backMat = paperMaterial(i === N - 1, THREE.BackSide);
        const front = new THREE.Mesh(geom, frontMat);
        const back = new THREE.Mesh(geom, backMat);
        front.castShadow = back.castShadow = true;
        front.receiveShadow = back.receiveShadow = true;
        front.userData = { page: 2 * i + 1, leaf: i };
        back.userData = { page: 2 * i + 2, leaf: i };
        const group = new THREE.Group();
        group.add(front, back);
        return { group, geom, front, back, frontMat, backMat, p: 0, dir: 1, corner: 0, dragging: false, dragP: 0, dirty: true };
      }),
    [N],
  );

  // Init leaf progress from the starting spread so a deep link doesn't animate 12 turns.
  const inited = useRef(false);
  if (!inited.current) {
    inited.current = true;
    leaves.forEach((l, i) => (l.p = i < state.current.flipped ? 1 : 0));
  }

  // Lazy texture loading: keep pages near the current spread, release the rest.
  useEffect(() => {
    const centre = Math.max(1, 2 * flipped);
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    for (let n = 1; n <= pages; n++) {
      const dist = Math.abs(n - centre);
      const leaf = leaves[Math.floor((n - 1) / 2)]!;
      const mat = n % 2 ? leaf.frontMat : leaf.backMat;
      const cache = texCache.current;
      if (dist <= 6 && !cache.has(n)) {
        const t = createPageTexture(issue, n, n % 2 === 0, aniso);
        cache.set(n, t);
        mat.map = t.texture;
        mat.color.set("#ffffff");
        mat.needsUpdate = true;
      } else if (dist > 10 && cache.has(n)) {
        cache.get(n)!.dispose();
        cache.delete(n);
        mat.map = null;
        mat.color.set("#ece6da");
        mat.needsUpdate = true;
      }
    }
  }, [flipped, issue, pages, leaves, gl]);

  useEffect(
    () => () => {
      texCache.current.forEach((t) => t.dispose());
      texCache.current.clear();
    },
    [],
  );

  // ---------- pointer interaction ----------
  const drag = useRef<null | {
    sx: number; lx: number; ly: number; uv: THREE.Vector2 | undefined; obj: THREE.Object3D;
    active: boolean; swipeOnly: boolean; leaf: number; dir: 1 | -1;
  }>(null);

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (controls) controls.enabled = false;
    const lp = local.current!.worldToLocal(e.point.clone());
    drag.current = { sx: e.nativeEvent.clientX, lx: lp.x, ly: lp.y, uv: e.uv?.clone(), obj: e.object, active: false, swipeOnly: false, leaf: -1, dir: 1 };
    const move = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = ev.clientX - d.sx;
      if (!d.active && !d.swipeOnly && Math.abs(dx) > 8) {
        const dir: 1 | -1 = dx < 0 ? 1 : -1;
        if (handlers.current.canDrag(dir)) {
          d.active = true;
          d.dir = dir;
          d.leaf = dir > 0 ? state.current.flipped : state.current.flipped - 1;
          const L = leaves[d.leaf]!;
          L.dragging = true;
          L.dir = dir;
          L.corner = d.ly > 0 ? 1 : -1;
        } else d.swipeOnly = true;
      }
      if (d.active) {
        const frac = Math.min(1, Math.abs(dx) / (size.width * (state.current.mobile ? 0.7 : 0.4)));
        leaves[d.leaf]!.dragP = d.dir > 0 ? Math.max(0, Math.min(1, frac * Math.sign(-dx))) : Math.max(0, Math.min(1, 1 - frac * Math.sign(dx)));
      }
    };
    const restore = () => {
      if (controls) controls.enabled = true;
      window.removeEventListener("pointerup", restore, true);
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      const d = drag.current;
      drag.current = null;
      if (!d) return;
      const dx = ev.clientX - d.sx;
      if (d.active) {
        const L = leaves[d.leaf]!;
        L.dragging = false;
        const commit = d.dir > 0 ? L.dragP > 0.5 : L.dragP < 0.5;
        if (commit) handlers.current.commit(d.dir);
        return;
      }
      if (d.swipeOnly) {
        if (Math.abs(dx) > 40) handlers.current.swipe(dx < 0 ? 1 : -1);
        return;
      }
      if (Math.abs(dx) > 8) return;
      // click: TOC entries are clickable
      const pageNum = d.obj.userData['page'] as number | undefined;
      const tex = pageNum ? texCache.current.get(pageNum) : undefined;
      if (tex && d.uv) {
        const u = pageNum! % 2 === 0 ? 1 - d.uv.x : d.uv.x;
        const cx = u * PW, cy = (1 - d.uv.y) * PH;
        const hit = tex.hotspots.find((h) => cx >= h.x && cx <= h.x + h.w && cy >= h.y && cy <= h.y + h.h);
        if (hit) {
          handlers.current.jump(hit.page);
          return;
        }
      }
      // click near an outer edge turns one page
      if (Math.abs(d.lx) > PAGE_W * 0.68) handlers.current.turn(d.lx > 0 ? 1 : -1);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointerup", restore, true);
  };
  const onDouble = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const lp = local.current!.worldToLocal(e.point.clone());
    handlers.current.zoom(lp.x >= 0 ? "right" : "left");
  };

  // ---------- per-frame: animate leaves, stacks and position ----------
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = state.current;
    for (let i = 0; i < N; i++) {
      const L = leaves[i]!;
      const target = L.dragging ? L.dragP : i < s.flipped ? 1 : 0;
      const k = L.dragging ? 22 : 7;
      const prev = L.p;
      if (!L.dragging && target !== L.p) L.dir = target > L.p ? 1 : -1;
      L.p += (target - L.p) * (1 - Math.exp(-k * dt));
      if (Math.abs(target - L.p) < 0.0008) L.p = target;
      if (!L.dragging && L.p === target && L.corner !== 0) {
        L.corner *= Math.exp(-6 * dt);
        if (Math.abs(L.corner) < 0.01) L.corner = 0;
        L.dirty = true;
      }
      const moving = prev !== L.p;
      const buried = (L.p === 0 && i > s.flipped + 1) || (L.p === 1 && i < s.flipped - 2);
      L.group.visible = !buried;
      if ((moving || L.dirty) && !buried) {
        const zr = (N - i) * T, zl = (i + 1) * T;
        bendLeaf(L.geom.attributes['position']!.array as Float32Array, PAGE_W, PAGE_H, L.p, L.dir, L.corner, zr + (zl - zr) * L.p + 0.001);
        L.geom.attributes['position']!.needsUpdate = true;
        L.geom.computeVertexNormals();
        L.geom.computeBoundingSphere();
        L.dirty = moving;
      }
    }
    // Stacks: thickness grows/shrinks as the reader moves through the issue
    const leftCount = leaves.filter((l) => l.p > 0.5).length;
    const rightCount = N - leftCount;
    const setStack = (m: THREE.Mesh | null, count: number, sign: number) => {
      if (!m) return;
      const depth = Math.max(0.0005, (count - 1) * T);
      m.visible = count > 1;
      m.scale.set(PAGE_W - 0.01, PAGE_H - 0.01, depth);
      m.position.set((sign * PAGE_W) / 2, 0, depth / 2);
    };
    setStack(leftStack.current, leftCount, -1);
    setStack(rightStack.current, rightCount, 1);
    // Centre the visible page(s)
    const desiredX = s.mobile
      ? s.side === "left" ? PAGE_W / 2 : -PAGE_W / 2
      : s.flipped === 0 ? -PAGE_W / 2 : s.flipped >= N ? PAGE_W / 2 : 0;
    if (outer.current) outer.current.position.x += (desiredX - outer.current.position.x) * (1 - Math.exp(-5 * dt));
  });

  return (
    <group ref={outer}>
      <group ref={local} rotation={[-Math.PI / 2, 0, 0]}>
        {leaves.map((l, i) => (
          <primitive key={i} object={l.group} onPointerDown={onDown} onDoubleClick={onDouble} />
        ))}
        <mesh ref={leftStack} castShadow receiveShadow>
          <boxGeometry />
          <meshStandardMaterial color="#e7e0d1" roughness={0.95} />
        </mesh>
        <mesh ref={rightStack} castShadow receiveShadow>
          <boxGeometry />
          <meshStandardMaterial color="#e7e0d1" roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
}

function CameraRig({ state, zoomKey }: { state: React.RefObject<SceneState>; zoomKey: string }) {
  const { camera, size } = useThree();
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const anim = useRef(true);
  useEffect(() => {
    anim.current = true;
  }, [zoomKey, size.width, size.height]);
  useFrame((_, rawDt) => {
    if (!anim.current || !controls) return;
    const dt = Math.min(rawDt, 0.05);
    const s = state.current;
    const aspect = size.width / size.height;
    const t2 = 2 * Math.tan((FOV * Math.PI) / 360);
    const fitW = s.mobile ? PAGE_W * 1.12 : PAGE_W * 2.25;
    const fitH = PAGE_H * 1.25;
    let dist = Math.max(fitH / t2, fitW / (t2 * aspect));
    const target = new THREE.Vector3(0, 0, 0.12);
    let dir = new THREE.Vector3(0, Math.cos(0.5), Math.sin(0.5));
    if (s.zoom && !s.mobile) {
      target.set(s.zoom === "left" ? -PAGE_W / 2 : PAGE_W / 2, 0, 0);
      dist = Math.max(PAGE_H * 1.05 / t2, PAGE_W * 1.05 / (t2 * aspect));
      dir = new THREE.Vector3(0, 1, 0.12).normalize();
    } else if (s.zoom) {
      dist *= 0.62;
      dir = new THREE.Vector3(0, 1, 0.12).normalize();
    }
    const want = target.clone().add(dir.multiplyScalar(dist));
    const a = 1 - Math.exp(-4 * dt);
    camera.position.lerp(want, a);
    controls.target.lerp(target, a);
    controls.update();
    if (camera.position.distanceTo(want) < 0.003) anim.current = false;
  });
  return null;
}

function Ready({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  useFrame(() => {
    if (++n.current === 3) onReady();
  });
  return null;
}

export function MagazineScene({ issue, state, handlers, zoomKey, onReady, flipped }: {
  issue: Issue;
  flipped: number;
  state: React.RefObject<SceneState>;
  handlers: React.RefObject<SceneHandlers>;
  zoomKey: string;
  onReady: () => void;
}) {
  const table = useMemo(() => tableTexture(), []);
  return (
    <Canvas shadows flat dpr={[1, 2]} camera={{ fov: FOV, position: [0, 4.4, 2.4], near: 0.05, far: 60 }}>
      <color attach="background" args={["#2a231d"]} />
      <fog attach="fog" args={["#2a231d", 7, 18]} />
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[-2.2, 6, 2.5]}
        intensity={1.55}
        color="#fff4e4"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
      />
      <pointLight position={[3, 2, -2]} intensity={0.6} color="#ffd9b0" />
      <Environment resolution={64}>
        <Lightformer intensity={1.6} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer intensity={0.8} color="#ffcf9e" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={table} roughness={0.95} />
      </mesh>
      <Magazine issue={issue} state={state} handlers={handlers} flipped={flipped} />
      <CameraRig state={state} zoomKey={zoomKey} />
      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom
        minDistance={1.2}
        maxDistance={8}
        minPolarAngle={0.05}
        maxPolarAngle={1.05}
        minAzimuthAngle={-0.7}
        maxAzimuthAngle={0.7}
        enableDamping
        rotateSpeed={0.5}
      />
      <Ready onReady={onReady} />
    </Canvas>
  );
}
