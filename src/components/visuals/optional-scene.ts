import { motionPreference } from '../../lib/motion';
type Three = typeof import('three');
interface Scene {
  render(time: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
}
export async function mountScene(
  canvas: HTMLCanvasElement,
  create: (
    three: Three,
    canvas: HTMLCanvasElement,
    pixelRatio: number,
  ) => Scene,
  signal: AbortSignal,
) {
  const motion = motionPreference();
  if (
    signal.aborted ||
    motion.matches ||
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2)
  )
    return false;
  let scene: Scene;
  try {
    const three = await import('three');
    if (signal.aborted || motion.matches) return false;
    scene = create(three, canvas, Math.min(devicePixelRatio, 1.5));
  } catch {
    return false;
  }
  let frame = 0,
    visible = false,
    elapsed = 0,
    previous = 0;
  const tick = (time: number) => {
    if (previous) elapsed += Math.min(time - previous, 50);
    previous = time;
    scene.render(elapsed);
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    const run =
      visible && !document.hidden && !motion.matches && !signal.aborted;
    if (run && !frame) frame = requestAnimationFrame(tick);
    if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    }
  };
  const observation = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const sizing = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const scale = Math.min(1, 1000 / Math.max(width, height));
    scene.resize(
      Math.max(1, Math.floor(width * scale)),
      Math.max(1, Math.floor(height * scale)),
    );
  });
  observation.observe(canvas);
  sizing.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame);
      observation.disconnect();
      sizing.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      scene.dispose();
    },
    { once: true },
  );
  return true;
}
