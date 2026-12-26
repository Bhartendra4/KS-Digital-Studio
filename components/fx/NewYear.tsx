"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

// New Year layer: fireworks, a gold sparkle strip along the top edge and a
// greeting. Before midnight the greeting counts down to 2027; after midnight
// it says Happy New Year and the fireworks get busier for a while.
// It only shows between the dates below (India time), so it switches itself
// off without a new deploy. Preview: ?ny=1 (countdown) or ?ny=after (after midnight).
const START = Date.parse("2026-12-27T00:00:00+05:30");
const MIDNIGHT = Date.parse("2027-01-01T00:00:00+05:30");
const END = Date.parse("2027-01-04T00:00:00+05:30");

type Mode = "off" | "before" | "after";

function readMode(): Mode {
  const q = new URLSearchParams(window.location.search).get("ny");
  if (q === "after") return "after";
  if (q !== null) return "before";
  const now = Date.now();
  if (now < START || now >= END) return "off";
  return now < MIDNIGHT ? "before" : "after";
}

const COLORS = ["#F59E0B", "#FBBF24", "#2563EB", "#3B82F6", "#E53935", "#16A34A", "#7C3AED", "#EC4899"];

function Fireworks({ busy }: { busy: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type Rocket = { x: number; y: number; vy: number; ty: number; color: string };
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; r: number };
    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const launch = () => {
      rockets.push({
        x: w * (0.1 + Math.random() * 0.8),
        y: h + 10,
        vy: -(h / 70) * (0.9 + Math.random() * 0.25),
        ty: h * (0.12 + Math.random() * 0.33),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    };
    const explode = (r: Rocket) => {
      const n = 80 + Math.floor(Math.random() * 40);
      const speed = (3.6 + Math.random() * 2.4) * Math.min(1.2, Math.max(0.7, w / 1200));
      const second = Math.random() < 0.4 ? COLORS[Math.floor(Math.random() * COLORS.length)] : r.color;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.1;
        const s = speed * (0.55 + Math.random() * 0.45);
        const max = 70 + Math.random() * 35;
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: max, max,
          color: i % 3 === 0 ? second : r.color, r: 2 + Math.random() * 1.6 });
      }
    };
    // Busier right after midnight, calm the rest of the time.
    const started = performance.now();
    let next = started + 600;
    const tick = (now: number) => {
      const fast = busy && now - started < 20000;
      if (now >= next) {
        launch();
        if (fast && Math.random() < 0.5) launch();
        next = now + (fast ? 500 + Math.random() * 400 : 1600 + Math.random() * 1400);
      }
      ctx.clearRect(0, 0, w, h);
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy; r.vy *= 0.985;
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = r.color;
        ctx.beginPath(); ctx.arc(r.x, r.y, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.35;
        ctx.fillRect(r.x - 1, r.y, 2, 22);
        if (r.y <= r.ty || r.vy > -1) { explode(r); rockets.splice(i, 1); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy;
        s.vx *= 0.97; s.vy = s.vy * 0.97 + 0.045;
        s.life -= 1;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        const t = s.life / s.max;
        ctx.globalAlpha = Math.min(1, t * 1.4);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (0.5 + t * 0.5), 0, Math.PI * 2); ctx.fill();
        // a short tail behind each spark
        ctx.globalAlpha = t * 0.35;
        ctx.beginPath(); ctx.arc(s.x - s.vx * 2.2, s.y - s.vy * 2.2, s.r * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { next = performance.now() + 400; raf = requestAnimationFrame(tick); }
    };
    raf = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [busy]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[70]" />;
}

function GoldStrip() {
  return <div aria-hidden className="ny-strip pointer-events-none fixed inset-x-0 top-0 z-[89] h-[3px]" />;
}

function useCountdown(active: boolean) {
  const [left, setLeft] = useState(() => Math.max(0, MIDNIGHT - Date.now()));
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setLeft(Math.max(0, MIDNIGHT - Date.now())), 1000);
    return () => clearInterval(id);
  }, [active]);
  const d = Math.floor(left / 86400000);
  const hh = Math.floor((left % 86400000) / 3600000);
  const mm = Math.floor((left % 3600000) / 60000);
  const ss = Math.floor((left % 60000) / 1000);
  return { left, d, hh, mm, ss };
}

function Greeting({ mode, onMidnight }: { mode: Mode; onMidnight: () => void }) {
  const [show, setShow] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { left, d, hh, mm, ss } = useCountdown(mode === "before");
  useEffect(() => {
    if (sessionStorage.getItem("ks-ny-closed")) return;
    const id = setTimeout(() => setShow(true), 1000);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    const on = () => setHidden(window.scrollY > 160);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  // Visitor is on the page when the clock strikes midnight: switch to the celebration.
  useEffect(() => { if (mode === "before" && left === 0) onMidnight(); }, [mode, left, onMidnight]);
  if (!show) return null;
  const close = () => { sessionStorage.setItem("ks-ny-closed", "1"); setShow(false); };
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div role="status"
      className={`ny-greeting fixed top-[84px] left-1/2 z-[84] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-amber-200 bg-snow/95 py-2 pl-3 pr-2 text-[13px] font-medium shadow-[0_14px_40px_-14px_rgba(217,119,6,0.5)] backdrop-blur transition-opacity duration-300 sm:gap-3 sm:pl-4 sm:text-sm ${hidden ? "pointer-events-none opacity-0" : "opacity-100"}`}>
      <span aria-hidden className="text-lg leading-none">{mode === "after" ? "🎆" : "🎉"}</span>
      {mode === "after" ? (
        <span className="truncate">
          <span className="ny-gold font-bold">Happy New Year 2027!</span>
          <span className="hidden text-slate-600 sm:inline"> Thank you for being with KS Digital Studio.</span>
        </span>
      ) : (
        <span className="flex items-center gap-2 truncate">
          <span className="ny-gold font-bold">2027</span>
          <span className="text-slate-600">in</span>
          <span className="font-semibold tabular-nums text-slate-900">
            {d > 0 && <>{d}d </>}{pad(hh)}:{pad(mm)}:{pad(ss)}
          </span>
          <span className="hidden text-slate-600 sm:inline">· Happy New Year from KS Digital Studio</span>
        </span>
      )}
      <button onClick={close} aria-label="Close greeting"
        className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export default function NewYear() {
  const [mode, setMode] = useState<Mode>("off");
  useEffect(() => { setMode(readMode()); }, []);
  if (mode === "off") return null;
  return (
    <>
      <GoldStrip />
      <Fireworks busy={mode === "after"} />
      <Greeting mode={mode} onMidnight={() => setMode("after")} />
    </>
  );
}
