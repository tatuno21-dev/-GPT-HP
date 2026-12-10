const menuToggle = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('#company-mobile-nav');
const mobileLayout = window.matchMedia('(max-width: 960px)');

function setMenuOpen(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
  mobileNav.hidden = !open;
}

menuToggle.addEventListener('click', () => setMenuOpen(mobileNav.hidden));
mobileNav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => setMenuOpen(false));
});
mobileLayout.addEventListener('change', () => setMenuOpen(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !mobileNav.hidden) {
    setMenuOpen(false);
    menuToggle.focus();
  }
});

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -7% 0px' });

  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
}

const story = document.querySelector('.company-story');
const viewport = story.querySelector('.space-viewport');
const canvas = viewport.querySelector('canvas');
const context = canvas.getContext('2d');
const motionToggle = document.querySelector('.motion-toggle');

// Camera positions are tied to the page's headings, so anchor links also land in the corresponding scene.
const cameraStops = [
  { selector: '.company-hero', depth: 0, x: 0.76, y: 0.49 },
  { selector: '#history', depth: 4.1, x: 0.69, y: 0.46 },
  { selector: '#philosophy', depth: 8.6, x: 0.83, y: 0.51 },
  { selector: '#business', depth: 13.1, x: 0.73, y: 0.45 },
  { selector: '.safety-bridge', depth: 17.7, x: 0.81, y: 0.53 },
  { selector: '#trust', depth: 22.2, x: 0.72, y: 0.48 },
  { selector: '#profile', depth: 29.5, x: 0.82, y: 0.43 },
].map(stop => ({ ...stop, section: story.querySelector(stop.selector) }));

const corners = [[-1, -0.68], [1, -0.68], [1, 0.68], [-1, 0.68]];
const rails = [...corners, [-0.5, 0.68], [0, 0.68], [0.5, 0.68], [1, 0.22], [1, -0.22]];
const mix = (from, to, fraction) => from + (to - from) * fraction;
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

let width = 0;
let height = 0;
let frame = 0;
let paused = false;
let storyBottom = 0;
let camera;

function drawSpace({ depth, x, y }, drift = 0) {
  const narrow = width <= 700;
  const originX = width * (narrow ? 0.58 + (x - 0.7) * 0.45 : x);
  const originY = height * (narrow ? y + mix(0.16, 0.05, Math.min(depth / 4, 1)) : y);
  const unit = narrow ? Math.max(width * 0.87, height * 0.55) : Math.min(width * 0.55, height * 0.94);
  const firstRing = Math.ceil(depth);
  const rings = [];

  function project(localX, localY, atDepth) {
    const size = unit / (atDepth - depth + 0.7);
    const twist = Math.sin(atDepth * 0.38) * 0.1 + drift;
    const bend = Math.sin(atDepth * 0.32) - Math.sin(depth * 0.32);
    return [
      originX + (localX - localY * twist + bend * 0.29) * size,
      originY + (localY + localX * twist + bend * 0.12) * size,
    ];
  }

  function trace(points, closed = false) {
    context.beginPath();
    context.moveTo(...points[0]);
    for (let index = 1; index < points.length; index++) context.lineTo(...points[index]);
    if (closed) context.closePath();
  }

  context.clearRect(0, 0, width, height);
  for (let index = firstRing; index <= firstRing + 15; index++) {
    const distance = index - depth;
    const fade = Math.min(1, distance * 4) * clamp((16 - distance) / 13, 0, 1);
    const points = corners.map(([px, py]) => project(px, py, index));
    rings.push({ index, points, fade });
  }

  for (let i = rings.length - 1; i >= 0; i--) {
    const { index, points, fade } = rings[i];
    const farther = rings[i + 1];
    if (farther) {
      // Low-contrast surfaces and receding rails make the direction of travel visible.
      trace([points[2], points[3], farther.points[3], farther.points[2]], true);
      context.fillStyle = index % 2 ? 'rgba(61, 99, 148, .038)' : 'rgba(255, 255, 255, .38)';
      context.fill();
      for (const [px, py] of rails) {
        trace([project(px, py, index), project(px, py, index + 1)]);
        context.strokeStyle = `rgba(50, 82, 126, ${fade * 0.29})`;
        context.lineWidth = 1;
        context.stroke();
      }
    }

    trace(points, true);
    context.strokeStyle = `rgba(29, 58, 99, ${fade * (index % 4 === 0 ? 0.52 : 0.28)})`;
    context.lineWidth = index % 4 === 0 ? 1.45 : 1;
    context.stroke();

    if (index % 2 === 0) {
      const [px, py] = points[2];
      const [qx, qy] = points[0];
      context.fillStyle = `rgba(32, 72, 123, ${fade * 0.65})`;
      context.fillRect(px - 2, py - 2, 4, 4);
      context.fillRect(qx - 1, qy - 1, 2, 2);
    }
  }

  // Offset prisms give the foreground a different parallax speed from the far corridor.
  for (let index = firstRing + 12; index >= firstRing; index--) {
    if (index % 3 !== 1) continue;
    const side = index % 2 ? 1 : -1;
    const centerX = side * 0.75;
    const centerY = Math.sin(index * 1.9) * 0.54;
    const face = corners.map(([px, py]) => [centerX + px * 0.18, centerY + py * 0.22]);
    const front = face.map(([px, py]) => project(px, py, index));
    const back = face.map(([px, py]) => project(px, py, index + 0.52));
    const distance = index - depth;
    const alpha = 0.29 * Math.min(1, distance * 2) * clamp((13 - distance) / 11, 0, 1);
    const faces = [[front[1], back[1], back[2], front[2]], [front[0], front[1], back[1], back[0]], front];
    for (const plane of faces) {
      trace(plane, true);
      context.fillStyle = `rgba(99, 134, 180, ${alpha * 0.34})`;
      context.fill();
      context.strokeStyle = `rgba(37, 73, 122, ${alpha})`;
      context.lineWidth = 1;
      context.stroke();
    }
  }
}

function measure() {
  width = viewport.clientWidth;
  height = viewport.clientHeight;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  context.setTransform(density, 0, 0, density, 0, 0);

  const scroll = window.scrollY;
  storyBottom = story.getBoundingClientRect().bottom + scroll;
  cameraStops.forEach((stop, index) => {
    stop.scroll = index === 0 ? 0 : stop.section.getBoundingClientRect().top + scroll - height * 0.32;
  });
  schedule();
}

function render(time) {
  frame = 0;
  if (!width || !height) return;
  if (paused || reduceMotion.matches) {
    drawSpace(reduceMotion.matches ? cameraStops[0] : camera || cameraStops[0]);
    return;
  }

  const scroll = window.scrollY;
  if (scroll >= storyBottom) return;
  const nextIndex = cameraStops.findIndex(stop => stop.scroll > scroll);
  const next = nextIndex === -1 ? cameraStops.at(-1) : cameraStops[nextIndex];
  const previous = nextIndex <= 0 ? next : cameraStops[nextIndex - 1];
  const progress = previous === next ? 1 : clamp((scroll - previous.scroll) / (next.scroll - previous.scroll), 0, 1);
  const easing = progress * progress * (3 - 2 * progress);
  camera = {
    depth: mix(previous.depth, next.depth, progress),
    x: mix(previous.x, next.x, easing),
    y: mix(previous.y, next.y, easing),
  };
  const heroDrift = 1 - clamp(scroll / (height * 0.72), 0, 1);
  drawSpace(camera, Math.sin(time / 1900) * 0.03 * heroDrift);
  if (heroDrift > 0) schedule();
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(render);
}

if (context) {
  const resizeObserver = new ResizeObserver(measure);
  resizeObserver.observe(story);
  resizeObserver.observe(viewport);
  window.addEventListener('scroll', () => {
    if (!paused && !reduceMotion.matches) schedule();
  }, { passive: true });
  motionToggle.hidden = reduceMotion.matches;

  motionToggle.addEventListener('click', () => {
    paused = !paused;
    motionToggle.setAttribute('aria-pressed', String(paused));
    motionToggle.setAttribute('aria-label', paused ? '背景のアニメーションを再開' : '背景のアニメーションを一時停止');
    schedule();
  });

  reduceMotion.addEventListener('change', event => {
    motionToggle.hidden = event.matches;
    schedule();
  });
  measure();
}
