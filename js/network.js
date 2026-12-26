/**
 * Modernized interactive tech-network background canvas.
 * Adapts to Dark/Light theme and respects prefers-reduced-motion.
 */

export function initNetworkCanvas() {
  const canvas = document.getElementById('network-canvas');
  if (!canvas) return;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    canvas.style.display = 'none';
    return;
  }

  const ctx = canvas.getContext('2d');
  let particles = [];
  let rafId = null;

  const mouse = { x: null, y: null, radius: 140 };

  const getColor = () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    return isLight ? '29, 111, 226' : '64, 153, 255';
  };

  class Particle {
    constructor(width, height) {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.size = Math.random() * 1.8 + 0.9;
      this.vx = (Math.random() - 0.5) * 0.45;
      this.vy = (Math.random() - 0.5) * 0.45;
    }

    update(width, height) {
      this.x += this.vx;
      this.y += this.vy;
      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;
    }

    draw(rgb) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, 0.55)`;
      ctx.fill();
    }
  }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const count = Math.min(75, Math.max(24, Math.floor((canvas.width * canvas.height) / 18000)));
    particles = Array.from({ length: count }, () => new Particle(canvas.width, canvas.height));
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const rgb = getColor();

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.update(canvas.width, canvas.height);
      p.draw(rgb);

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 115) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(${rgb}, ${(1 - dist / 115) * 0.28})`;
          ctx.lineWidth = 0.7;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }

      if (mouse.x !== null && mouse.y !== null) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < mouse.radius) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(${rgb}, ${(1 - dist / mouse.radius) * 0.42})`;
          ctx.lineWidth = 1;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    }

    rafId = requestAnimationFrame(animate);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', (e) => {
    if (e.clientY < 70) {
      mouse.x = null;
      mouse.y = null;
    } else {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }
  });
  window.addEventListener('mouseout', () => {
    mouse.x = null;
    mouse.y = null;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId) {
      animate();
    }
  });

  resize();
  animate();
}
