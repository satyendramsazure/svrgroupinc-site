// SVR Group Inc. — offices globe (contact page).
// A slowly turning dotted globe with gold markers on the four offices. Drag to turn it; hovering
// or focusing an office card turns the globe to that city and enlarges its marker. Uses the
// vendored cobe library (WebGL). Pauses when off-screen; no auto-rotation under reduced motion.
import createGlobe from './vendor/cobe.js';

const figure = document.querySelector('.offices-globe');
const canvas = figure && figure.querySelector('canvas');

if (canvas) {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const offices = Array.from(document.querySelectorAll('.office-list li[data-lat]')).map((li) => ({
    li, lat: +li.dataset.lat, lng: +li.dataset.lng,
  }));

  // cobe angles for a lat/lng: phi turns the globe, theta tilts it toward the latitude
  const anglesFor = (lat, lng) => [Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2), (lat * Math.PI) / 180 * 0.8];
  const TAU = Math.PI * 2;
  const shortest = (from, to) => { let d = (to - from) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

  const india = offices.find((o) => /India/.test(o.li.textContent)) || offices[0];
  let [phi, theta] = india ? anglesFor(india.lat, india.lng) : [0, 0.25];
  let target = null;          // [phi, theta] while an office card is hovered/focused
  let active = null;          // the hovered/focused office
  let dragging = false, dragX = 0, resumeAt = 0, last = 0;
  const AUTO_RAD_PER_S = 0.12; // gentle turn
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let size = canvas.offsetWidth;

  const markers = () => offices.map((o) => ({ location: [o.lat, o.lng], size: o === active ? 0.12 : 0.075 }));

  let globe;
  try {
    globe = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: size * dpr,
      height: size * dpr,
      phi,
      theta,
      dark: 1,
      diffuse: 1.2,
      mapSamples: 16000,
      mapBrightness: 5,
      baseColor: [0.24, 0.24, 0.23],    // charcoal
      markerColor: [0.69, 0.58, 0.36],  // brand gold #B0935C
      glowColor: [0.94, 0.9, 0.82],     // warm cream halo
      markers: markers(),
      onRender: (state) => {
        const now = performance.now();
        const dt = last ? Math.min(now - last, 64) / 1000 : 0.016;
        last = now;
        if (target && !dragging) {
          // Ease toward the chosen office along the shortest way round
          phi += shortest(phi, target[0]) * Math.min(1, dt * 6);
          theta += (target[1] - theta) * Math.min(1, dt * 6);
        } else if (!dragging && now >= resumeAt && !reduceMotion.matches) {
          phi += AUTO_RAD_PER_S * dt;
          theta += (0.25 - theta) * Math.min(1, dt * 1.5); // settle back to a gentle tilt
        }
        state.phi = phi;
        state.theta = theta;
        state.width = size * dpr;
        state.height = size * dpr;
        state.markers = markers();
      },
    });
  } catch (e) {
    figure.hidden = true; // no WebGL: the office cards still carry all the information
  }

  if (globe) {
    requestAnimationFrame(() => canvas.classList.add('is-ready'));
    addEventListener('resize', () => { size = canvas.offsetWidth; });

    // Only render while visible
    new IntersectionObserver(([entry]) => {
      globe.toggle(entry.isIntersecting);
      last = 0;
    }).observe(figure);

    // Drag to turn
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true; dragX = e.clientX; target = null;
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('is-dragging');
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      phi += (e.clientX - dragX) * 0.006;
      dragX = e.clientX;
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      canvas.classList.remove('is-dragging');
      resumeAt = performance.now() + 1500;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // Office cards point the globe at their city
    const focusOffice = (o) => {
      active = o;
      target = anglesFor(o.lat, o.lng);
      offices.forEach((x) => x.li.classList.toggle('is-active', x === o));
    };
    const release = () => {
      active = null; target = null;
      offices.forEach((x) => x.li.classList.remove('is-active'));
      resumeAt = performance.now() + 1200;
    };
    offices.forEach((o) => {
      o.li.addEventListener('pointerenter', () => focusOffice(o));
      o.li.addEventListener('pointerleave', release);
      o.li.addEventListener('focusin', () => focusOffice(o));
      o.li.addEventListener('focusout', release);
    });
  }
}
