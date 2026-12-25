"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

// Seasonal layer: falling snow, a string of twinkling lights along the top
// edge, and a small greeting. It only shows between the dates below (India
// time), so it switches itself off after Christmas without a new deploy.
// Add ?xmas=1 to any URL to preview it outside those dates.
const START = Date.parse("2026-12-20T00:00:00+05:30");
const END = Date.parse("2026-12-27T00:00:00+05:30");

function inSeason() {
  if (typeof window === "undefined") return false;
  const q = new URLSearchParams(window.location.search);
  if (q.has("ny")) return false; // previewing the New Year layer
  if (q.has("xmas")) return true;
  const now = Date.now();
  return now >= START && now < END;
}

const BULB_COLORS = ["#E53935", "#FBC02D", "#2E7D32", "#1D4ED8", "#E53935", "#FB8C00"];

function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type Flake = { x: number; y: number; r: number; vy: number; vx: number; phase: number; a: number };
    let flakes: Flake[] = [];
    const make = (top = false): Flake => ({
      x: Math.random() * w,
      y: top ? -10 : Math.random() * h,
      r: 2 + Math.random() * 3.5,
      vy: 0.35 + Math.random() * 0.9,
      vx: -0.2 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      a: 0.55 + Math.random() * 0.4,
    });
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(140, (w * h) / 10000));
      flakes = Array.from({ length: count }, () => make());
    };
    resize();
    window.addEventListener("resize", resize);
    let t = 0;
    const tick = () => {
      t += 0.01;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(t * 2 + f.phase) * 0.3;
        if (f.y > h + 10) Object.assign(f, make(true));
        if (f.x > w + 10) f.x = -10;
        if (f.x < -10) f.x = w + 10;
        // Pale blue-grey flakes with a soft edge, so they show on the white page.
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, `rgba(96,165,250,${f.a})`);
        g.addColorStop(0.6, `rgba(147,197,253,${f.a * 0.75})`);
        g.addColorStop(1, "rgba(191,219,254,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[70]" />;
}

function Lights() {
  const bulbs = Array.from({ length: 36 });
  return (
    <div aria-hidden className="xmas-lights pointer-events-none fixed inset-x-0 top-0 z-[89] h-5 overflow-hidden">
      <svg className="absolute inset-x-0 top-0 h-4 w-full" preserveAspectRatio="none" viewBox="0 0 100 10">
        <path d="M0 2 Q 1.4 6 2.8 2 T 5.6 2 T 8.4 2 T 11.2 2 T 14 2 T 16.8 2 T 19.6 2 T 22.4 2 T 25.2 2 T 28 2 T 30.8 2 T 33.6 2 T 36.4 2 T 39.2 2 T 42 2 T 44.8 2 T 47.6 2 T 50.4 2 T 53.2 2 T 56 2 T 58.8 2 T 61.6 2 T 64.4 2 T 67.2 2 T 70 2 T 72.8 2 T 75.6 2 T 78.4 2 T 81.2 2 T 84 2 T 86.8 2 T 89.6 2 T 92.4 2 T 95.2 2 T 98 2 T 100.8 2"
          fill="none" stroke="#334155" strokeWidth="0.35" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="relative flex justify-between px-[0.7%]">
        {bulbs.map((_, i) => (
          <span key={i} className="xmas-bulb mt-[7px] block h-[9px] w-[6px] rounded-b-full rounded-t-sm"
            style={{
              background: BULB_COLORS[i % BULB_COLORS.length],
              color: BULB_COLORS[i % BULB_COLORS.length],
              animationDelay: `${(i % 6) * 0.35}s`,
            }} />
        ))}
      </div>
    </div>
  );
}

function Sleigh() {
  // Santa's sleigh crosses the top of the page every 24 seconds.
  return (
    <div aria-hidden className="xmas-sleigh pointer-events-none fixed left-0 top-[150px] z-[71] whitespace-nowrap text-[26px] leading-none sm:top-[170px] sm:text-[34px]">
      <span className="xmas-trail" />
      <span className="inline-block">🦌</span>
      <span className="ml-1 inline-block">🦌</span>
      <span className="relative ml-1 inline-block">
        <span className="absolute left-[0.38em] top-[-0.42em] text-[0.72em]">🎅</span>
        <span className="relative inline-block -scale-x-100">🛷</span>
      </span>
    </div>
  );
}

function Greeting() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem("ks-xmas-closed")) return;
    const id = setTimeout(() => setShow(true), 1200);
    return () => clearTimeout(id);
  }, []);
  // Sits just under the navbar; fades away once the visitor scrolls down.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const on = () => setHidden(window.scrollY > 160);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  if (!show) return null;
  const close = () => { sessionStorage.setItem("ks-xmas-closed", "1"); setShow(false); };
  return (
    <div role="status"
      className={`xmas-greeting fixed top-[84px] left-1/2 z-[84] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 transition-opacity duration-300 ${hidden ? "pointer-events-none opacity-0" : "opacity-100"} items-center gap-2 rounded-full border border-red-200 bg-snow/95 py-2 pl-3 pr-2 text-[13px] font-medium shadow-[0_14px_40px_-14px_rgba(185,28,28,0.45)] backdrop-blur sm:gap-3 sm:pl-4 sm:text-sm`}>
      <span aria-hidden className="text-lg leading-none">🎄</span>
      <span className="truncate">
        <span className="font-semibold text-red-600">Merry Christmas!</span>
        <span className="hidden text-slate-600 sm:inline"> Warm wishes from KS Digital Studio for a great 2027.</span>
      </span>
      <button onClick={close} aria-label="Close greeting"
        className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export default function Christmas() {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(inSeason()); }, []);
  if (!on) return null;
  return (
    <>
      <Lights />
      <Snow />
      <Sleigh />
      <Greeting />
    </>
  );
}
