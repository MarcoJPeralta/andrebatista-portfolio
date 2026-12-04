"use client";

// The home hero's 3D wall: André's project covers in three columns on a wall turned into the
// room, each column running the other way, without end. The wall leans with the pointer;
// scrolling pushes the columns faster and bends the prints like paper caught in the draught; the
// print under the pointer comes forward in full colour while the others fade back toward the
// page's ground, and a label follows the pointer. A click opens the project through the hidden
// links (so the page transition runs). No WebGL: the hero keeps its words alone.
import { useEffect, useRef, useState } from "react";

export type WallItem = { slug: string; title: string; client: string; src: string; width: number; height: number };

const VERT = /* glsl */ `
  uniform float uHover;
  uniform float uBend;
  uniform float uTime;
  varying vec2 vUv;
  varying float vShade;
  void main() {
    vUv = uv;
    vec3 p = position;
    // speed bends every print along its height; the hovered one lifts in the middle
    float y = uv.y - 0.5;
    p.z -= y * y * uBend * 1.6;
    float lift = sin(uv.x * 3.14159) * sin(uv.y * 3.14159);
    p.z += lift * 0.16 * uHover + sin(uTime * 1.6 + uv.y * 5.0) * 0.012 * uHover;
    vShade = 1.0 - abs(y) * uBend * 0.6;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform vec2 uPlane;
  uniform vec2 uImage;
  uniform float uOpacity;
  uniform float uDim;
  uniform float uHover;
  uniform float uShift;
  uniform vec3 uBase;
  uniform vec3 uAccent;
  varying vec2 vUv;
  varying float vShade;

  float roundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 ratio = vec2(
      min((uPlane.x / uPlane.y) / (uImage.x / uImage.y), 1.0),
      min((uPlane.y / uPlane.x) / (uImage.y / uImage.x), 1.0)
    );
    vec2 uv = vec2(vUv.x * ratio.x + (1.0 - ratio.x) * 0.5, vUv.y * ratio.y + (1.0 - ratio.y) * 0.5);
    uv = (uv - 0.5) * (1.0 - 0.07 * uHover) + 0.5;
    // the colours split a little with speed, like a print in motion
    float s = uShift * 0.012;
    vec3 col = vec3(
      texture2D(uMap, uv + vec2(0.0, s)).r,
      texture2D(uMap, uv).g,
      texture2D(uMap, uv - vec2(0.0, s)).b
    );
    col = mix(uBase, col, uHasMap);
    // the others step back toward the ground, grey and quiet
    float grey = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, mix(vec3(grey), uBase, 0.25), uDim * 0.5);
    col *= vShade;
    // a thin accent rim on the print in hand
    float d = roundedBox((vUv - 0.5) * uPlane, uPlane * 0.5, 0.05);
    float rim = smoothstep(-0.03, -0.012, d) * uHover;
    col = mix(col, uAccent, rim);
    float edge = 1.0 - smoothstep(-0.004, 0.004, d);
    gl_FragColor = vec4(col, edge * uOpacity);
  }
`;

type Props = { items: WallItem[] };

export function WorkWall({ items }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const links = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el || items.length === 0) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        return;
      }
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.setAttribute("aria-hidden", "true");
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 0, 11);
      const wall = new THREE.Group(); // turned into the room
      const rig = new THREE.Group(); // leans with the pointer
      rig.add(wall);
      scene.add(rig);

      const css = (name: string, fallback: string) =>
        new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback);

      // One texture per picture, shared by every print of it.
      const loader = new THREE.TextureLoader();
      type Entry = { tex: import("three").Texture; loaded: boolean; waiting: ((t: import("three").Texture) => void)[] };
      const textures = new Map<string, Entry>();
      const texFor = (src: string, onLoad: (t: import("three").Texture) => void) => {
        let e = textures.get(src);
        if (!e) {
          const entry: Entry = { tex: null as never, loaded: false, waiting: [] };
          entry.tex = loader.load(`/_next/image?url=${encodeURIComponent(src)}&w=828&q=75`, (tex) => {
            if (disposed) return;
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = 4;
            entry.loaded = true;
            entry.waiting.forEach((cb) => cb(tex));
            entry.waiting = [];
          });
          textures.set(src, entry);
          e = entry;
        }
        if (e.loaded) onLoad(e.tex);
        else e.waiting.push(onLoad);
      };

      const geo = new THREE.PlaneGeometry(1, 1, 16, 32);
      const COL_W = 1.7;
      const GAP = 0.16;
      let columns = 3;

      type Print = {
        mesh: import("three").Mesh;
        mat: import("three").ShaderMaterial;
        item: WallItem;
        col: number;
        base: number; // its place along the column
        h: number;
        hover: number;
        dim: number;
        reveal: number;
      };
      type Column = { prints: Print[]; length: number; offset: number; dir: number; speed: number };

      let prints: Print[] = [];
      let cols: Column[] = [];

      const build = () => {
        prints.forEach((p) => {
          wall.remove(p.mesh);
          p.mat.dispose();
        });
        prints = [];
        cols = [];
        const base = css("--p-surface", "#d3cec6");
        const accent = css("--p-accent", "#256f82");
        const per = Math.max(5, Math.ceil(16 / columns));
        for (let c = 0; c < columns; c++) {
          const col: Column = { prints: [], length: 0, offset: Math.random() * 3, dir: c % 2 ? -1 : 1, speed: 0.16 + c * 0.03 };
          let y = 0;
          for (let n = 0; n < per; n++) {
            const item = items[(c * 5 + n * 2 + c) % items.length];
            const aspect = item.width / item.height || 1.33;
            const h = Math.min(Math.max(COL_W / aspect, 1.05), 2.3);
            const mat = new THREE.ShaderMaterial({
              vertexShader: VERT,
              fragmentShader: FRAG,
              transparent: true,
              depthWrite: false,
              uniforms: {
                uMap: { value: null },
                uHasMap: { value: 0 },
                uPlane: { value: new THREE.Vector2(COL_W, h) },
                uImage: { value: new THREE.Vector2(item.width, item.height) },
                uOpacity: { value: 0 },
                uDim: { value: 0 },
                uHover: { value: 0 },
                uBend: { value: 0 },
                uShift: { value: 0 },
                uTime: { value: 0 },
                uBase: { value: base.clone() },
                uAccent: { value: accent.clone() },
              },
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.scale.set(COL_W, h, 1);
            mesh.userData.print = prints.length;
            wall.add(mesh);
            const p: Print = { mesh, mat, item, col: c, base: y + h / 2, h, hover: 0, dim: 0, reveal: -n * 0.12 - c * 0.18 };
            texFor(item.src, (tex) => {
              mat.uniforms.uMap.value = tex;
              mat.uniforms.uHasMap.value = 1;
            });
            prints.push(p);
            col.prints.push(p);
            y += h + GAP;
          }
          col.length = y;
          cols.push(col);
        }
      };

      // Layout: on a wide screen the wall stands right of the words, turned toward them;
      // on a tall one it fills the top of the hero, flatter.
      let wide = true;
      const layout = () => {
        const { width, height } = el.getBoundingClientRect();
        renderer.setSize(width, height, false);
        camera.aspect = width / Math.max(1, height);
        camera.updateProjectionMatrix();
        const nextWide = camera.aspect > 1.05;
        const nextCols = nextWide ? (camera.aspect > 1.9 ? 4 : 3) : 3;
        if (nextCols !== columns || prints.length === 0) {
          columns = nextCols;
          build();
        }
        wide = nextWide;
        const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
        const hw = hh * camera.aspect;
        const span = columns * COL_W + (columns - 1) * GAP;
        cols.forEach((col, c) => col.prints.forEach((p) => (p.mesh.position.x = -span / 2 + COL_W / 2 + c * (COL_W + GAP))));
        if (wide) {
          // the wall's width fills the right half of the screen, turned toward the words
          const fit = (hw * 1.05) / span;
          wall.scale.setScalar(fit);
          wall.position.set(hw * 0.52, 0, 0);
          wall.rotation.set(0.12, -0.5, 0.08);
        } else {
          const fit = (hw * 2.1) / span;
          wall.scale.setScalar(fit);
          wall.position.set(0, 0, -0.5);
          wall.rotation.set(0.22, -0.2, 0.06);
        }
      };
      layout();
      const ro = new ResizeObserver(layout);
      ro.observe(el);

      // Pointer
      const pointer = new THREE.Vector2(0, 0);
      const lean = { x: 0, y: 0, tx: 0, ty: 0 };
      const ray = new THREE.Raycaster();
      let inside = false;
      let hovered: Print | null = null;
      let px = 0;
      let py = 0;
      const toNdc = (cx: number, cy: number) => {
        const r = el.getBoundingClientRect();
        return { x: ((cx - r.left) / r.width) * 2 - 1, y: -((cy - r.top) / r.height) * 2 + 1, lx: cx - r.left, ly: cy - r.top };
      };
      const onMove = (e: PointerEvent) => {
        const n = toNdc(e.clientX, e.clientY);
        pointer.set(n.x, n.y);
        px = n.lx;
        py = n.ly;
        lean.tx = n.x;
        lean.ty = n.y;
        inside = e.pointerType === "mouse";
      };
      const onLeave = () => {
        inside = false;
        lean.tx = 0;
        lean.ty = 0;
      };
      const pick = (x: number, y: number) => {
        ray.setFromCamera(new THREE.Vector2(x, y), camera);
        const hit = ray.intersectObjects(prints.map((p) => p.mesh), false)[0];
        return hit ? prints[hit.object.userData.print as number] : null;
      };
      const onClick = (e: MouseEvent) => {
        const n = toNdc(e.clientX, e.clientY);
        const p = pick(n.x, n.y);
        if (p) links.current?.querySelector<HTMLAnchorElement>(`a[data-slug="${p.item.slug}"]`)?.click();
      };
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      el.addEventListener("click", onClick);

      // Scroll: speed and bend from how fast the page moves, depth from how far.
      let lastY = scrollY;
      let velocity = 0;
      let scrollP = 0;
      const onScroll = () => {
        velocity += (scrollY - lastY) * 0.02;
        lastY = scrollY;
        scrollP = Math.min(1, Math.max(0, scrollY / Math.max(1, el.getBoundingClientRect().height)));
      };
      addEventListener("scroll", onScroll, { passive: true });

      const mo = new MutationObserver(() => {
        const base = css("--p-surface", "#d3cec6");
        const accent = css("--p-accent", "#256f82");
        prints.forEach((p) => {
          p.mat.uniforms.uBase.value.copy(base);
          p.mat.uniforms.uAccent.value.copy(accent);
        });
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

      let visible = true;
      let raf = 0;
      const io = new IntersectionObserver(([en]) => {
        visible = en.isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(frame);
      });
      io.observe(el);

      const clock = new THREE.Clock();
      const frame = (now: number) => {
        raf = 0;
        if (!visible || document.hidden) return;
        const dt = Math.min(clock.getDelta(), 0.1);
        const t = now / 1000;
        const ease = (rate: number) => 1 - Math.exp(-dt * rate); // frame-rate independent
        velocity *= Math.exp(-dt * 6);
        const v = Math.max(-3, Math.min(3, velocity));

        lean.x += (lean.tx - lean.x) * ease(3);
        lean.y += (lean.ty - lean.y) * ease(3);
        rig.rotation.y = lean.x * 0.14;
        rig.rotation.x = -lean.y * 0.08;
        camera.position.z = 11 - scrollP * 3.5;

        let hit: Print | null = null;
        if (inside) {
          ray.setFromCamera(pointer, camera);
          const h = ray.intersectObjects(prints.map((p) => p.mesh), false)[0];
          if (h) hit = prints[h.object.userData.print as number];
        }
        if (hit !== hovered) {
          hovered = hit;
          el.style.cursor = hit ? "pointer" : "";
          if (label.current) {
            label.current.dataset.on = hit ? "1" : "";
            if (hit) label.current.innerHTML = `<span class="wall__label-k">View project</span><strong>${escapeHtml(hit.item.title)}</strong><span>${escapeHtml(hit.item.client)}</span>`;
          }
        }
        if (label.current && hovered) label.current.style.transform = `translate3d(${px + 20}px, ${py + 20}px, 0)`;

        // A column slows almost to a stop while a print in it is in hand.
        cols.forEach((col, c) => {
          const holding = hovered && hovered.col === c;
          const speed = reduced ? 0 : col.speed * (holding ? 0.08 : 1) + v * 0.9;
          col.offset += speed * col.dir * dt;
          col.prints.forEach((p) => {
            let y = (p.base + col.offset) % col.length;
            if (y < 0) y += col.length;
            p.mesh.position.y = y - col.length / 2;
          });
        });

        prints.forEach((p) => {
          const isHover = p === hovered;
          p.hover += ((isHover ? 1 : 0) - p.hover) * ease(8);
          p.dim += ((hovered && !isHover ? 1 : 0) - p.dim) * ease(5);
          p.reveal = Math.min(1, p.reveal + dt * 1.4);
          const shown = p.mat.uniforms.uHasMap.value ? Math.max(0, p.reveal) : 0;
          const o = p.mat.uniforms.uOpacity;
          o.value += (shown - o.value) * (reduced ? 1 : ease(7));
          const u = p.mat.uniforms;
          u.uHover.value = p.hover;
          u.uDim.value = p.dim;
          u.uTime.value = t;
          u.uBend.value = Math.abs(v) * 0.35;
          u.uShift.value = v;
          const s = 1 + p.hover * 0.07;
          p.mesh.scale.set(COL_W * s, p.h * s, 1);
          p.mesh.position.z = p.hover * 0.9 + (1 - Math.max(0, p.reveal)) * -2.5;
          p.mesh.renderOrder = p.hover > 0.01 ? 10 : 0;
        });

        renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      const onVis = () => {
        if (!document.hidden && !raf) raf = requestAnimationFrame(frame);
      };
      document.addEventListener("visibilitychange", onVis);
      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        mo.disconnect();
        removeEventListener("scroll", onScroll);
        document.removeEventListener("visibilitychange", onVis);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
        el.removeEventListener("click", onClick);
        prints.forEach((p) => p.mat.dispose());
        textures.forEach((e) => e.tex.dispose());
        geo.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [items]);

  return (
    <div className="wall" ref={host} data-ready={ready || undefined}>
      <div className="wall__label" ref={label} aria-hidden="true" />
      <div className="wall__links sr-only" ref={links}>
        <p>Projects on the wall:</p>
        <ul>
          {items.map((i) => (
            <li key={i.slug}>
              <a href={`/work/${i.slug}`} data-slug={i.slug} tabIndex={-1}>
                {i.title}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
