// Peripheral streaks expand from the vanishing point; keep the driving line clear.
export function airflow(canvas) {
  const ctx = canvas.getContext("2d");
  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);
  let intensity = 0,
    painted = false;
  return (p, time, elapsed, menu) => {
    const { width: w, height: h } = canvas;
    if (painted) ctx.clearRect(0, 0, w, h);
    const target = menu
      ? 0
      : Math.max(0, (p.v - 46) / 28) * (p.boost ? 1 : p.air ? 0.68 : 0.34);
    intensity += (target - intensity) * (1 - Math.exp(-elapsed * 7));
    painted = !menu && intensity >= 0.02;
    if (!painted) return;
    const y = h * (p.air ? 0.33 : 0.394);
    for (let k = 0; k < 48; k++) {
      const phase = (time * (1.44 + intensity) + k * 0.618) % 1;
      const radius = 0.49 + 0.61 * phase * phase;
      const dx = w * (k % 2 ? -0.5 : 0.5),
        dy = h * (0.58 * Math.sin(k * 9.876) + 0.185);
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + radius * dx, y + radius * dy);
      const end = radius + 0.24 * intensity * phase;
      ctx.lineTo(w * 0.5 + end * dx, y + end * dy);
      ctx.strokeStyle = "rgba(230,248,255," + 0.32 * intensity * phase + ")";
      ctx.lineWidth = 0.65 + phase;
      ctx.stroke();
    }
  };
}
