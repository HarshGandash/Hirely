import { useEffect, useRef, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';

const OUTER_PLANETS = [
  {
    label: 'PyMuPDF',
    role: 'PDF Parser',
    detail: 'Extracts selectable text and page counts locally from uploaded PDFs.',
    angle: 24,
    radius: 230,
    size: 8.5,
    color: '#F59E0B',
    ringed: true,
  },
  {
    label: 'ReportLab',
    role: 'PDF Export',
    detail: 'Generates formatted downloadable analysis reports directly on your machine.',
    angle: 84,
    radius: 230,
    size: 7.5,
    color: '#EC4899',
  },
  {
    label: 'SQLAlchemy',
    role: 'ORM Layer',
    detail: 'Manages analysis models and history queries cleanly in Python.',
    angle: 144,
    radius: 230,
    size: 8,
    color: '#EF4444',
  },
  {
    label: 'SQLite',
    role: 'Local DB',
    detail: 'Persists your resume review history locally without cloud databases.',
    angle: 204,
    radius: 230,
    size: 8.5,
    color: '#60A5FA',
    ringed: true,
  },
  {
    label: 'Uvicorn',
    role: 'ASGI Server',
    detail: 'Serves the local FastAPI backend quickly with hot reload.',
    angle: 264,
    radius: 230,
    size: 7.5,
    color: '#22C55E',
  },
  {
    label: 'Lucide',
    role: 'Icon System',
    detail: 'Provides crisp, lightweight vector icons across the workspace.',
    angle: 324,
    radius: 230,
    size: 7,
    color: '#14B8A6',
  },
];

const INNER_PLANETS = [
  {
    label: 'React',
    role: 'Frontend UI',
    detail: 'Powers the interactive workspace, reports, and live theme switching.',
    angle: 35,
    radius: 132,
    size: 9,
    color: '#38BDF8',
    ringed: true,
  },
  {
    label: 'FastAPI',
    role: 'Backend API',
    detail: 'Handles local PDF uploads, validation, and report endpoints.',
    angle: 125,
    radius: 132,
    size: 9,
    color: '#10B981',
  },
  {
    label: 'Python',
    role: 'Rule Engine',
    detail: 'Runs deterministic section, contact, skill-evidence, and role matching.',
    angle: 215,
    radius: 132,
    size: 9.5,
    color: '#3B82F6',
    ringed: true,
  },
  {
    label: 'Vite',
    role: 'Build & HMR',
    detail: 'Compiles and serves the React frontend with instant updates.',
    angle: 305,
    radius: 132,
    size: 8,
    color: '#A855F7',
  },
];

function normalizeDeltaDeg(deg) {
  let d = deg;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

function NaturalStarfield() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const palette = [
      [255, 255, 255],
      [219, 234, 254],
      [224, 231, 255],
      [254, 243, 199],
    ];
    const lightPalette = [
      [51, 65, 85],
      [37, 99, 235],
      [79, 70, 229],
      [100, 116, 139],
    ];

    const stars = Array.from({ length: 145 }, (_, i) => {
      const bright = i % 9 === 0;
      return {
        nx: ((i * 197 + 41) % 1000) / 1000,
        ny: ((i * 313 + 73) % 1000) / 1000,
        radius: bright ? 1.55 : i % 3 === 0 ? 1.15 : 0.75,
        baseAlpha: bright ? 0.85 : 0.28 + (i % 5) * 0.1,
        speed1: 0.7 + (i % 7) * 0.28,
        speed2: 1.3 + (i % 5) * 0.35,
        phase: (i * 1.37) % (Math.PI * 2),
        colorIdx: i % palette.length,
        bright,
      };
    });

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    const draw = (now) => {
      const t = now * 0.001;
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      const activePalette = isLight ? lightPalette : palette;

      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        const x = s.nx * width;
        const y = s.ny * height;
        // Organic dual-wave stellar scintillation
        const shimmer = prefersReduced
          ? 1
          : 0.65 + 0.25 * Math.sin(t * s.speed1 + s.phase) + 0.12 * Math.sin(t * s.speed2 + s.phase * 1.7);
        const alpha = Math.max(0.08, Math.min(1, s.baseAlpha * shimmer));
        const [r, g, b] = activePalette[s.colorIdx];

        if (s.bright) {
          const glowRadius = s.radius * 5.2;
          const grad = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha * 0.55})`);
          grad.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, ${alpha * 0.16})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="starfield-canvas" aria-hidden="true" />;
}

function PlanetNode({
  planet,
  ringAngle,
  cx = 400,
  cy = 400,
  lineOpacity,
  showRole,
  selected,
  onSelect,
}) {
  const rad = (planet.angle * Math.PI) / 180;
  const x = cx + Math.cos(rad) * planet.radius;
  const y = cy + Math.sin(rad) * planet.radius;

  return (
    <g
      className={`planet-node ${selected ? 'is-selected' : ''}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(planet);
      }}
    >
      <line
        x1={cx}
        y1={cy}
        x2={x}
        y2={y}
        stroke={planet.color}
        strokeOpacity={selected ? 0.65 : lineOpacity}
        strokeWidth={selected ? '1.6' : '1'}
      />
      <circle cx={x} cy={y} r={planet.size + 14} fill="transparent" />
      <circle
        cx={x}
        cy={y}
        r={planet.size + (selected ? 9 : 6.5)}
        fill={planet.color}
        fillOpacity={selected ? '0.28' : '0.16'}
      />
      {planet.ringed && (
        <ellipse
          cx={x}
          cy={y}
          rx={planet.size + 6}
          ry={planet.size * 0.42}
          transform={`rotate(-22 ${x} ${y})`}
          fill="none"
          stroke={planet.color}
          strokeOpacity="0.6"
          strokeWidth="1.2"
        />
      )}
      <circle cx={x} cy={y} r={planet.size} fill={planet.color} />
      <circle
        cx={x - planet.size * 0.28}
        cy={y - planet.size * 0.28}
        r={planet.size * 0.28}
        fill="#FFFFFF"
        fillOpacity="0.4"
      />
      <g transform={`rotate(${-ringAngle} ${x} ${y})`}>
        <text x={x + planet.size + 10} y={y + 3} className="orbit-node-label visible">
          {planet.label}
        </text>
        <text
          x={x + planet.size + 10}
          y={y + 15}
          className={`orbit-node-role ${showRole || selected ? 'visible' : ''}`}
        >
          {planet.role}
        </text>
      </g>
    </g>
  );
}

export default function IntroSequence({ historyCount, avgQualityNum, onDone }) {
  const [exiting, setExiting] = useState(false);
  const [angles, setAngles] = useState({ outer: 0, inner: 0 });
  const [dragging, setDragging] = useState(false);
  const [selectedPlanet, setSelectedPlanet] = useState(null);

  const canvasRef = useRef(null);
  const rotRef = useRef({
    userAngle: 0,
    velocity: 0,
    outerOrbit: 0,
    innerOrbit: 0,
    isDragging: false,
    lastPointerDeg: 0,
  });

  function finish() {
    if (exiting) return;
    setExiting(true);
    setTimeout(onDone, 440);
  }

  // Smooth RAF loop: steady circular orbits with Keplerian planet motion + user drag inertia
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const tick = () => {
      const rot = rotRef.current;
      if (!rot.isDragging) {
        if (!prefersReduced) {
          rot.outerOrbit += 0.085;
          rot.innerOrbit += 0.21;
        }
        if (Math.abs(rot.velocity) > 0.004) {
          rot.userAngle += rot.velocity;
          rot.velocity *= 0.93;
        } else {
          rot.velocity = 0;
        }
        setAngles({
          outer: rot.outerOrbit + rot.userAngle,
          inner: rot.innerOrbit + rot.userAngle * 1.25,
        });
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (selectedPlanet) setSelectedPlanet(null);
        else finish();
      }
      if (e.key === 'Enter') finish();
      if (e.key === 'ArrowRight') rotRef.current.velocity = 2.0;
      if (e.key === 'ArrowLeft') rotRef.current.velocity = -2.0;
      if (e.key === '0') {
        rotRef.current.userAngle = 0;
        rotRef.current.velocity = 0;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exiting, selectedPlanet]);

  function getPointerAngleDeg(clientX, clientY) {
    const el = canvasRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  }

  function handlePointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target.closest('.intro-copy-card, .intro-top, .intro-bottom, .planet-inspector')) {
      return;
    }
    const deg = getPointerAngleDeg(e.clientX, e.clientY);
    rotRef.current.isDragging = true;
    rotRef.current.lastPointerDeg = deg;
    rotRef.current.velocity = 0;
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function handlePointerMove(e) {
    if (!rotRef.current.isDragging) return;
    const deg = getPointerAngleDeg(e.clientX, e.clientY);
    const delta = normalizeDeltaDeg(deg - rotRef.current.lastPointerDeg);
    rotRef.current.lastPointerDeg = deg;
    rotRef.current.userAngle += delta;
    rotRef.current.velocity = delta * 0.75;
    setAngles({
      outer: rotRef.current.outerOrbit + rotRef.current.userAngle,
      inner: rotRef.current.innerOrbit + rotRef.current.userAngle * 1.25,
    });
  }

  function handlePointerUp() {
    rotRef.current.isDragging = false;
    setDragging(false);
  }

  const outerAngle = angles.outer;
  const innerAngle = angles.inner;

  return (
    <div
      className={`intro-curtain interactive ${dragging ? 'is-dragging' : ''} ${exiting ? 'is-exiting' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="dialog"
      aria-label="Hirely workspace intro"
    >
      <NaturalStarfield />

      {/* Rock-solid centered orbital circles that stay inside the screen */}
      <div ref={canvasRef} className="universe-canvas universe-bounded">
        <svg viewBox="0 0 800 800" className="universe-svg" preserveAspectRatio="xMidYMid meet">
          <defs>
            <radialGradient id="universeCoreGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#3B82F6" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx="400" cy="400" r="300" fill="url(#universeCoreGlow)" />

          {/* Outer tool planets */}
          <g transform={`rotate(${outerAngle} 400 400)`}>
            <circle className="orbit-ring ring-outer" cx="400" cy="400" r="230" />
            {OUTER_PLANETS.map((planet) => (
              <PlanetNode
                key={planet.label}
                planet={planet}
                ringAngle={outerAngle}
                lineOpacity={0.18}
                showRole={false}
                selected={selectedPlanet?.label === planet.label}
                onSelect={setSelectedPlanet}
              />
            ))}
          </g>

          {/* Inner tool planets */}
          <g transform={`rotate(${innerAngle} 400 400)`}>
            <circle className="orbit-ring ring-mid" cx="400" cy="400" r="132" />
            <circle className="orbit-ring ring-inner" cx="400" cy="400" r="74" />
            {INNER_PLANETS.map((planet) => (
              <PlanetNode
                key={planet.label}
                planet={planet}
                ringAngle={innerAngle}
                lineOpacity={0.22}
                showRole={false}
                selected={selectedPlanet?.label === planet.label}
                onSelect={setSelectedPlanet}
              />
            ))}
          </g>

          {/* Central Hirely H core */}
          <g
            className="core-planet"
            transform="translate(400, 400) scale(1.75) translate(-16, -16)"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedPlanet({
                label: 'Hirely Core',
                role: 'Offline Workspace',
                color: '#3B82F6',
                detail: 'Click "Enter workspace" to upload a resume PDF or inspect saved reviews.',
              });
            }}
          >
            <circle cx="16" cy="16" r="15.5" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="0.9" />
            <g transform="translate(3.2, 3.2) scale(0.8)">
              <path d="M6 7.5C6 6.12 7.12 5 8.5 5H11.5V27H8.5C7.12 27 6 25.88 6 24.5V7.5Z" fill="#2563EB" />
              <path d="M20.5 5H23.5C24.88 5 26 6.12 26 7.5V24.5C26 25.88 24.88 27 23.5 27H20.5V5Z" fill="#3B82F6" />
              <path d="M11.5 13.5L20.5 10.2V18.5L11.5 21.8V13.5Z" fill="#60A5FA" />
              <path d="M11.5 13.5L20.5 10.2V13.2L11.5 16.5V13.5Z" fill="#BAE6FD" />
            </g>
          </g>
        </svg>
      </div>

      {/* Top minimal bar */}
      <div className="intro-top">
        <span className="intro-brand-tag">Hirely · Local Resume Intelligence</span>
      </div>

      {/* Compact side-aligned copy */}
      <div className="intro-stage-overlay side-aligned">
        <div className="intro-copy-card compact">
          <h1>
            <span className="reveal-line">Your resume,</span>
            <span className="reveal-line delay-1">in clear signal.</span>
          </h1>
          <p className="reveal-fade">
            Local PDF parsing, real skill-line evidence, and role matching—built without external AI
            keys.
          </p>

          <div className="intro-mini-meta num">
            {historyCount > 0 ? (
              <span>
                {historyCount} saved · {avgQualityNum}% avg quality
              </span>
            ) : (
              <span>51 skills · 12 role tracks · 100% local</span>
            )}
          </div>

          <div className="intro-cta">
            <button type="button" className="primary" onClick={finish}>
              Enter workspace <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {selectedPlanet && (
        <div className="planet-inspector" role="status">
          <span
            className="planet-dot-badge"
            style={{ background: selectedPlanet.color }}
            aria-hidden="true"
          />
          <div>
            <b>
              {selectedPlanet.label} <small>· {selectedPlanet.role}</small>
            </b>
            <p>{selectedPlanet.detail}</p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedPlanet(null)}
            aria-label="Close tool info"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="intro-bottom">
        <span className="intro-hint">Drag to rotate · Click a planet</span>
      </div>
    </div>
  );
}
