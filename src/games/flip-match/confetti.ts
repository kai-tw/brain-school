/** 過關灑彩紙：自製，用 Web Animations API，不另外裝套件。偏好減少動態時不播。 */
const COLORS = ['#e9c564', '#fbe9a6', '#9e1636', '#2f3e7a', '#fffaf0', '#d9a93c'];

export function launchConfetti(host: HTMLElement, count = 70): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'fm-confetti';
  layer.setAttribute('aria-hidden', 'true');
  host.append(layer);
  const w = layer.clientWidth || window.innerWidth;
  const h = layer.clientHeight || window.innerHeight;
  let done = 0;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    const size = 6 + Math.random() * 7;
    p.style.cssText = `left:${Math.random() * w}px;width:${size}px;height:${size * 0.45}px;background:${COLORS[i % COLORS.length]}`;
    layer.append(p);
    const drift = (Math.random() - 0.5) * 160;
    const spin = (Math.random() - 0.5) * 1080;
    const anim = p.animate(
      [
        { transform: `translate(0,-20px) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${drift}px,${h + 40}px) rotate(${spin}deg)`, opacity: 0.9 },
      ],
      { duration: 1800 + Math.random() * 1400, delay: Math.random() * 500, easing: 'cubic-bezier(.25,.6,.4,1)', fill: 'forwards' },
    );
    anim.onfinish = () => {
      if (++done === count) layer.remove();
    };
  }
}
