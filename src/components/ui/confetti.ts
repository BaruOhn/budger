import { DEFAULT_COLORS } from "@/lib/default-colors";

/*
 * Konfety při splnění cíle spoření (SAV-9). Vlastní krátká animace
 * na plátně (canvas) místo knihovny – aplikace má mít co nejméně
 * závislostí. Plátno leží přes celou obrazovku, nepřijímá kliknutí
 * a po doběhnutí se odstraní.
 */

const DURATION_MS = 3200;
const FADE_MS = 900;
const PARTICLE_COUNT = 150;
const GRAVITY = 0.22;
const DRAG = 0.985;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  color: string;
}

function random(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Vystřelí konfety ze dvou dolních rohů obrazovky. Uživatel, který má
 * v systému omezené animace (`prefers-reduced-motion`), je neuvidí –
 * gratulace se mu ukáže jen v okně.
 */
export function launchConfetti(colors: readonly string[] = DEFAULT_COLORS) {
  if (
    typeof window === "undefined" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  const canvas = document.createElement("canvas");

  canvas.setAttribute("aria-hidden", "true");

  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "9999",
  });

  const context = canvas.getContext("2d");

  if (!context) {
    return;
  }

  // Ostré i na displejích s vyšší hustotou pixelů.
  const scale = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);

  document.body.appendChild(canvas);

  const particles: Particle[] = Array.from(
    { length: PARTICLE_COUNT },
    (_, index) => {
      // Polovina z levého rohu doprava nahoru, polovina zrcadlově.
      const fromLeft = index % 2 === 0;

      return {
        x: fromLeft ? 0 : width,
        y: height,
        vx: (fromLeft ? 1 : -1) * random(4, 12),
        vy: -random(12, 22),
        size: random(6, 11),
        rotation: random(0, Math.PI * 2),
        spin: random(-0.25, 0.25),
        color: colors[index % colors.length],
      };
    },
  );

  const start = performance.now();

  const frame = (now: number) => {
    const elapsed = now - start;

    context.clearRect(0, 0, width, height);

    // Na konci konfety postupně zmizí.
    context.globalAlpha = Math.min(1, (DURATION_MS - elapsed) / FADE_MS);

    for (const particle of particles) {
      particle.vx *= DRAG;
      particle.vy = particle.vy * DRAG + GRAVITY;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.rotation += particle.spin;

      context.save();
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      context.fillStyle = particle.color;
      // Obdélníček, který se otáčením „třepotá“.
      context.fillRect(
        -particle.size / 2,
        -particle.size / 4,
        particle.size,
        particle.size / 2,
      );
      context.restore();
    }

    if (elapsed < DURATION_MS) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  };

  requestAnimationFrame(frame);
}
