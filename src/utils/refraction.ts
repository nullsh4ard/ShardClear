/* ============================================================================
   Optical Liquid Glass Refraction (SVG Displacement Map in WebView2 / Chromium)
   Ported from apple-liquid-glass skill (assets/refraction.js)
   ========================================================================== */

const SVG_NS = "http://www.w3.org/2000/svg";

interface RefractState {
  key: string;
  id: string;
}

let counter = 0;
let svgDefs: SVGDefsElement | null = null;
const observed = new WeakMap<Element, RefractState>();
let resizeObserver: ResizeObserver | null = null;
let initialized = false;

function isSupported(): boolean {
  if (typeof window === "undefined" || typeof CSS === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-transparency: reduce)").matches) return false;
  const ua = navigator.userAgent;
  const isChromiumEngine = /Chrome\/\d+|Edg\/\d+/.test(ua) && !/Firefox|FxiOS/.test(ua);
  if (!isChromiumEngine) return false;
  return CSS.supports("backdrop-filter", "url(#a)");
}

function ensureDefs(): SVGDefsElement {
  if (svgDefs) return svgDefs;
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.cssText =
    "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  svgDefs = document.createElementNS(SVG_NS, "defs");
  svg.appendChild(svgDefs);
  document.body.appendChild(svg);
  return svgDefs;
}

function roundedRectField(x: number, y: number, hw: number, hh: number, r: number) {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const qx = ax - (hw - r);
  const qy = ay - (hh - r);
  const sx = x < 0 ? -1 : 1;
  const sy = y < 0 ? -1 : 1;

  let dist: number;
  let nx: number;
  let ny: number;

  if (qx > 0 && qy > 0) {
    const len = Math.sqrt(qx * qx + qy * qy) || 1;
    dist = len - r;
    nx = (qx / len) * sx;
    ny = (qy / len) * sy;
  } else if (qx > qy) {
    dist = qx - r;
    nx = sx;
    ny = 0;
  } else {
    dist = qy - r;
    nx = 0;
    ny = sy;
  }
  return { d: dist, nx, ny };
}

function buildDisplacementMap(w: number, h: number, radius: number, bezel: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const img = ctx.createImageData(w, h);
  const data = img.data;
  const hw = w / 2;
  const hh = h / 2;

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const x = px + 0.5 - hw;
      const y = py + 0.5 - hh;
      const f = roundedRectField(x, y, hw, hh, radius);
      const inside = -f.d;
      let vx = 0;
      let vy = 0;
      if (inside < bezel && inside > -1) {
        const t = 1 - Math.max(0, inside) / bezel;
        let m = t * t * (3 - 2 * t);
        m = Math.pow(m, 1.6);
        vx = -f.nx * m;
        vy = -f.ny * m;
      }
      const idx = (py * w + px) * 4;
      data[idx] = Math.round(128 + Math.max(-1, Math.min(1, vx)) * 127);
      data[idx + 1] = Math.round(128 + Math.max(-1, Math.min(1, vy)) * 127);
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}

function readNum(el: Element, attr: string, fallback: number): number {
  const raw = el.getAttribute(attr);
  if (!raw) return fallback;
  const v = parseFloat(raw);
  return Number.isFinite(v) ? v : fallback;
}

function applyRefraction(el: HTMLElement): void {
  const rect = el.getBoundingClientRect();
  const w = Math.round(rect.width);
  const h = Math.round(rect.height);
  if (w < 8 || h < 8) return;

  const cs = getComputedStyle(el);
  let radius = parseFloat(cs.borderTopLeftRadius) || 0;
  radius = Math.min(radius, w / 2, h / 2);

  const strength = Math.max(0, Math.min(2, readNum(el, "data-refract", 1)));
  let bezel = readNum(
    el,
    "data-refract-bezel",
    Math.max(8, Math.min(20, radius * 0.5 || 12))
  );
  bezel = Math.min(bezel, Math.min(w, h) * 0.32);

  const blur = readNum(el, "data-refract-blur", 12);
  const dispersion = Math.max(0, Math.min(0.2, readNum(el, "data-refract-dispersion", 0.04)));
  const scale = Math.round(bezel * 1.15 * strength);

  const key = `${w}|${h}|${radius}|${bezel}|${scale}|${blur}|${dispersion}`;
  const prev = observed.get(el);
  if (prev && prev.key === key) return;

  const id = prev ? prev.id : `lg-refract-${++counter}`;
  const old = document.getElementById(id);
  if (old) old.remove();

  const filter = document.createElementNS(SVG_NS, "filter");
  filter.setAttribute("id", id);
  filter.setAttribute("x", "0");
  filter.setAttribute("y", "0");
  filter.setAttribute("width", String(w));
  filter.setAttribute("height", String(h));
  filter.setAttribute("filterUnits", "userSpaceOnUse");
  filter.setAttribute("color-interpolation-filters", "sRGB");

  const addNode = (tag: string, attrs: Record<string, string | number>) => {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, String(v)));
    filter.appendChild(n);
    return n;
  };

  addNode("feImage", {
    href: buildDisplacementMap(w, h, radius, bezel),
    x: 0,
    y: 0,
    width: w,
    height: h,
    preserveAspectRatio: "none",
    result: "raw",
  });
  addNode("feGaussianBlur", {
    in: "raw",
    stdDeviation: Math.max(1.5, bezel * 0.25).toFixed(1),
    result: "map",
  });

  if (dispersion > 0) {
    const channels = [
      { c: "r", s: scale, m: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
      { c: "g", s: scale * (1 - dispersion), m: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
      { c: "b", s: scale * (1 - 2 * dispersion), m: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
    ];
    channels.forEach((ch) => {
      addNode("feDisplacementMap", {
        in: "SourceGraphic",
        in2: "map",
        scale: ch.s.toFixed(2),
        xChannelSelector: "R",
        yChannelSelector: "G",
        result: `d${ch.c}`,
      });
      addNode("feColorMatrix", {
        in: `d${ch.c}`,
        type: "matrix",
        values: ch.m,
        result: ch.c,
      });
    });
    addNode("feComposite", {
      in: "r",
      in2: "g",
      operator: "arithmetic",
      k1: 0,
      k2: 1,
      k3: 1,
      k4: 0,
      result: "rg",
    });
    addNode("feComposite", {
      in: "rg",
      in2: "b",
      operator: "arithmetic",
      k1: 0,
      k2: 1,
      k3: 1,
      k4: 0,
    });
  } else {
    addNode("feDisplacementMap", {
      in: "SourceGraphic",
      in2: "map",
      scale,
      xChannelSelector: "R",
      yChannelSelector: "G",
    });
  }

  ensureDefs().appendChild(filter);
  const value = `url(#${id}) blur(${blur}px) saturate(180%)`;
  el.style.setProperty("backdrop-filter", value);
  el.style.setProperty("-webkit-backdrop-filter", value);
  el.classList.add("is-refracting");
  observed.set(el, { key, id });
}

function removeRefraction(el: HTMLElement): void {
  const st = observed.get(el);
  if (!st) return;
  document.getElementById(st.id)?.remove();
  el.style.removeProperty("backdrop-filter");
  el.style.removeProperty("-webkit-backdrop-filter");
  el.classList.remove("is-refracting");
  observed.delete(el);
}

export function refreshLiquidGlassRefraction(): void {
  const ok = isSupported();
  const els = document.querySelectorAll<HTMLElement>("[data-refract]");
  els.forEach((el) => {
    if (ok) {
      applyRefraction(el);
      resizeObserver?.observe(el);
    } else {
      removeRefraction(el);
      resizeObserver?.unobserve(el);
    }
  });
}

export function initLiquidGlassRefraction(): void {
  if (initialized) {
    refreshLiquidGlassRefraction();
    return;
  }
  initialized = true;

  if (typeof ResizeObserver === "function") {
    resizeObserver = new ResizeObserver((entries) => {
      if (!isSupported()) return;
      entries.forEach((entry) => {
        if (entry.target instanceof HTMLElement) {
          applyRefraction(entry.target);
        }
      });
    });
  }

  refreshLiquidGlassRefraction();
  const mq = window.matchMedia("(prefers-reduced-transparency: reduce)");
  mq.addEventListener?.("change", refreshLiquidGlassRefraction);
  document.fonts?.ready.then(refreshLiquidGlassRefraction);
}
