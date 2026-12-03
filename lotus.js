(function (root) {
  "use strict";
  const RAMP = " .,:;-=+*x%#@";
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (t, a, b) => ease((t - a) / (b - a));
  const LIGHT = (() => { const l = [-0.35, 1, 0.45], n = Math.hypot(...l); return l.map((c) => c / n); })();

  function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }

  const PADS = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + hash(i + 1) * 0.6;
    const r = 3.3 + hash(i + 11) * 2.2;
    PADS.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, R: 0.65 + hash(i + 21) * 0.55, rot: hash(i + 31) * TAU, spin: (hash(i + 41) - 0.5) * 0.25 });
  }
  const SPARKS = [];
  for (let i = 0; i < 380; i++) {
    const a = hash(i + 101) * TAU, e = (hash(i + 201) - 0.3) * 2.2, r = 2.5 + hash(i + 301) * 3;
    SPARKS.push({ a, e, r, s: 0.5 + hash(i + 401) * 1.2, d: hash(i + 501) * 0.6 });
  }
  const LAYERS = [
    { n: 12, L: 2.1, W: 0.5, open: 1.32, off: 0.0, r0: 0.22 },
    { n: 10, L: 1.8, W: 0.46, open: 1.0, off: 0.31, r0: 0.17 },
    { n: 8, L: 1.45, W: 0.4, open: 0.62, off: 0.12, r0: 0.12 },
  ];

  function makeRenderer() {
    let cols = 0, rows = 0, z, ch, col;
    const st = { cols: 0, rows: 0 };

    function resize(c, r) {
      cols = c; rows = r; st.cols = c; st.rows = r;
      z = new Float32Array(c * r); ch = new Uint8Array(c * r); col = new Uint32Array(c * r);
      st.ch = ch; st.col = col;
    }

    let cy0, sy0, cp, sp, D, tx, ty, tz, F, halfW, halfH, cellW, cellH, scatter, pid;
    let reflect = false, inRefl = false, T = 0;

    function plot(x, y, zz, b, r, g, bl, chOverride) {
      if (reflect && !inRefl && y > 0) {
        inRefl = true;
        const f = Math.max(0, 1 - y * 0.26);
        plot(x + Math.sin(y * 9 + T * 2.4) * 0.05, -y, zz + Math.sin(x * 7 + T * 1.7) * 0.03,
          b * 0.85 * f, r * 0.6 * f + 12, g * 0.62 * f + 22, bl * 0.85 * f + 50, chOverride);
        inRefl = false;
      }
      pid++;
      if (scatter > 0) {
        const h1 = hash(pid * 0.37), h2 = hash(pid * 0.71 + 3), h3 = hash(pid * 1.13 + 7);
        if (h1 < scatter * 0.55) return;
        const k = scatter * scatter * 4;
        x += (h2 - 0.5) * k * 2; y += h3 * k * 1.2 + scatter * 0.6; zz += (h1 - 0.5) * k * 2;
      }
      x -= tx; y -= ty; zz -= tz;
      const x1 = cy0 * x - sy0 * zz, z1 = sy0 * x + cy0 * zz;
      const y2 = cp * y + sp * z1, z2 = -sp * y + cp * z1 + D;
      if (z2 < 0.3) return;
      const sx = (halfW + (x1 * F) / z2) / cellW, syy = (halfH - (y2 * F) / z2) / cellH;
      const ci = sx | 0, ri = syy | 0;
      if (sx < 0 || syy < 0 || ci >= cols || ri >= rows) return;
      const idx = ri * cols + ci;
      if (z[idx] !== 0 && z[idx] <= z2) return;
      z[idx] = z2;
      b = clamp(b, 0, 1);
      ch[idx] = chOverride || 1 + Math.min(RAMP.length - 2, (Math.pow(b, 1.6) * (RAMP.length - 1)) | 0);
      const m = 0.62 + 0.38 * b;
      col[idx] = (((r * m) | 0) << 16) | (((g * m) | 0) << 8) | ((bl * m) | 0);
    }

    function shade(nx, ny, nz) {
      const n = Math.hypot(nx, ny, nz) || 1;
      return 0.3 + 0.7 * Math.abs((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / n);
    }

    function petal(bx, by, bz, phi, theta, L, W, curl, density, pinkBase, green) {
      const cph = Math.cos(phi), sph = Math.sin(phi);
      const ax = -sph, az = cph;
      const NU = Math.max(10, (34 * density) | 0), NV = Math.max(6, (20 * density) | 0);
      for (let i = 0; i <= NU; i++) {
        const u = i / NU;
        const th = theta - curl * u * u;
        const st2 = Math.sin(th), ct = Math.cos(th);
        const dx = st2 * cph, dy = ct, dz = st2 * sph;
        const nx0 = dy * az, ny0 = dz * ax - dx * az, nz0 = -dy * ax;
        const thm = theta - curl * u * u * 0.5;
        const sx = bx + L * u * Math.sin(thm) * cph, sy = by + L * u * Math.cos(thm), sz = bz + L * u * Math.sin(thm) * sph;
        const w = W * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 1.25);
        for (let j = 0; j <= NV; j++) {
          const v = (j / NV) * 2 - 1;
          const cup = 0.32 * W * v * v * Math.sin(Math.PI * u);
          const px = sx + ax * w * v + nx0 * cup, py = sy + ny0 * cup, pz = sz + az * w * v + nz0 * cup;
          const b = shade(nx0 - ax * v * 0.7, ny0, nz0 - az * v * 0.7);
          if (green) { plot(px, py, pz, b, 60, 205, 90); continue; }
          const pink = clamp(pinkBase + 0.85 * Math.pow(u, 1.8) + 0.5 * Math.pow(Math.abs(v), 4), 0, 1);
          const edge = Math.abs(v) > 0.84 || u > 0.92;
          if (edge) plot(px, py, pz, Math.max(b, 0.8), 255, 55, 150);
          else plot(px, py, pz, b, 255, lerp(228, 105, pink), lerp(240, 185, pink));
        }
      }
    }

    function frame(t, opts) {
      const W = opts.width, H = opts.height;
      cellW = opts.cellW; cellH = opts.cellH;
      halfW = W / 2; halfH = H / 2;
      z.fill(0); ch.fill(0);
      pid = 0;
      scatter = opts.scatter || 0;

      const grow = seg(t, 2.6, 6.2);
      const pads = seg(t, 3.2, 6.5);
      const open = seg(t, 8.0, 13.5);
      const view = seg(t, 8.5, 14.0);
      const stemH = 1.35 * grow;
      const fy = stemH - 0.15;

      const yaw = 0.6 + t * 0.12;
      cy0 = Math.cos(yaw); sy0 = Math.sin(yaw);
      const portrait = H > W * 1.2;
      T = t;
      const pitch = lerp(0.18, portrait ? 0.74 : 1.22, view);
      cp = Math.cos(pitch); sp = Math.sin(pitch);
      D = lerp(7.2, 7.0, view);
      const minWH = Math.min(W, H * 1.15);
      F = portrait ? W * 1.3 : minWH * (W > H ? 1.15 : 0.95);
      tx = 0; tz = 0; ty = lerp(lerp(0.9, Math.max(0.9, fy + 0.6), grow), portrait ? fy - 0.1 : fy + 0.35, view);
      const sway = Math.sin(t * 0.9) * 0.04 * (1 - open * 0.6);

      if (t < 3.2) {
        const k = seg(t, 0, 2.5);
        for (const s of SPARKS) {
          const local = clamp((k - s.d * 0.5) / (1 - s.d * 0.5), 0, 1);
          const r = s.r * (1 - local), a = s.a + local * 4 * s.s;
          const x = Math.cos(a) * r, zz = Math.sin(a) * r, y = 0.25 + s.e * (1 - local) + Math.sin(t * 7 + s.a) * 0.05;
          const fade = t > 2.5 ? 1 - (t - 2.5) / 0.7 : 1;
          if (hash(s.a * 99 + ((t * 20) | 0)) > fade) continue;
          plot(x, y, zz, 0.6 + 0.4 * hash(s.a + t), 255, 175, 50, local > 0.9 ? 9 : 0);
        }
        if (t > 2.0) for (let i = 0; i < 60; i++) {
          const a = i * 2.4, r = 0.12 * Math.sqrt(i / 60);
          plot(Math.cos(a) * r, 0.25 + Math.sin(i) * 0.05, Math.sin(a) * r, 1, 255, 200, 90);
        }
      }

      for (const t0 of [2.5, 3.1, 3.8, 9.0, 9.8]) {
        const dt = t - t0;
        if (dt < 0 || dt > 4) continue;
        const R = 0.3 + dt * 1.25, fade = 1 - dt / 4;
        const N = (90 + R * 40) | 0;
        for (let i = 0; i < N; i++) {
          if (hash(i * 3.3 + t0) > fade + 0.15) continue;
          const a = (i / N) * TAU;
          plot(Math.cos(a) * R, 0.01, Math.sin(a) * R, 0.5 + fade * 0.5, 80, 200, 255, i % 3 ? 0 : 10);
        }
      }

      if (pads > 0) {
        for (const p of PADS) {
          const R = p.R * pads, rot = p.rot + t * p.spin;
          const bob = Math.sin(t * 1.3 + p.rot) * 0.02;
          const NR = 12, NA = 54;
          for (let i = 1; i <= NR; i++) {
            const r = (i / NR) * R;
            for (let j = 0; j < NA; j++) {
              const a = (j / NA) * TAU;
              if (a < 0.42) continue;
              const vein = Math.abs(((a * 8 / TAU) % 1) - 0.5) < 0.06;
              const x = p.x + Math.cos(a + rot) * r, zz = p.z + Math.sin(a + rot) * r;
              const b = vein ? 0.45 : 0.7 + 0.3 * (i / NR);
              plot(x, 0.02 + bob + r * r * 0.02, zz, b, 40, 235, 85);
            }
          }
        }
      }

      reflect = true;
      if (grow > 0) {
        for (let i = 0; i <= 30; i++) {
          const y = (i / 30) * stemH;
          for (let j = 0; j < 10; j++) {
            const a = (j / 10) * TAU;
            plot(Math.cos(a) * 0.07 + sway * y, y, Math.sin(a) * 0.07, shade(Math.cos(a), 0, Math.sin(a)), 50, 190, 70);
          }
        }
        const bx = sway * stemH, by = fy, bz = 0;
        const size = lerp(0.35, 1, ease(grow * 1.1)) * lerp(0.75, 1, open);
        for (let i = 0; i < 5; i++)
          petal(bx, by - 0.05, bz, (i / 5) * TAU + 0.3, lerp(0.55, 1.75, open), 0.75 * size, 0.32 * size, 0, 0.6, 0, true);
        LAYERS.forEach((ly, li) => {
          for (let i = 0; i < ly.n; i++) {
            const phi = (i / ly.n) * TAU + ly.off + t * 0.05;
            const closed = 0.5 - li * 0.08;
            const th = lerp(closed, ly.open, open) + Math.sin(t * 1.1 + i) * 0.015;
            const curl = lerp(0.95 - li * 0.1, li === 0 ? 0.55 : 0.35, open);
            const r0 = ly.r0 * lerp(0.6, 1, open);
            petal(bx + Math.cos(phi) * r0, by + li * 0.04, bz + Math.sin(phi) * r0, phi, th,
              ly.L * size, ly.W * size * lerp(0.75, 1, open), curl, 1 - li * 0.15, li === 2 ? -0.1 : 0, false);
          }
        });
        if (open > 0.3) {
          const o = seg(open, 0.3, 1);
          for (let i = 0; i < 260; i++) {
            const a = i * 2.39996, r = 0.34 * Math.sqrt(i / 260) * o;
            const dome = 0.08 * (1 - (r / 0.34) ** 2);
            plot(bx + Math.cos(a) * r, by + 0.42 + dome, bz + Math.sin(a) * r, 0.85 + 0.15 * hash(i), 255, 222, 40, i % 9 === 0 ? 10 : 0);
          }
          for (let i = 0; i < 40; i++) {
            const a = (i / 40) * TAU;
            for (let k = 0; k < 6; k++) {
              const r = 0.36 + k * 0.025 * o, y = by + 0.3 + k * 0.035;
              plot(bx + Math.cos(a) * r, y, bz + Math.sin(a) * r, 0.9, 255, 170, 40);
            }
          }
        }
      }
      reflect = false;
      return st;
    }

    return { resize, frame, RAMP };
  }

  root.Lotus = { makeRenderer, RAMP };
  if (typeof module !== "undefined") module.exports = root.Lotus;
})(typeof window !== "undefined" ? window : globalThis);
