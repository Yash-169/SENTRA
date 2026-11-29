import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Line, Html } from '@react-three/drei'
import * as THREE from 'three'
import { ROADS, BUILDINGS, PARK, TREES, CAMPUS, METRO, BUS_STOPS, CROSSINGS, ROUTES, SCENARIOS, TYPE_META, STATUS, OPEN } from './data.js'

const statusColor = (s) => STATUS[s]?.color || '#999'

// HTML label pinned to a 3D point. No font loading, so the scene never suspends.
const Label = ({ position, children, bg = 'rgba(17,17,27,.85)', color = '#fff', border }) => (
  <Html position={position} center distanceFactor={70} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
    <div style={{ background: bg, color, fontSize: 13, fontWeight: 700, padding: '4px 11px', borderRadius: 999, whiteSpace: 'nowrap', boxShadow: '0 2px 10px rgba(0,0,0,.3)', border: border ? `1.5px solid ${border}` : 'none' }}>{children}</div>
  </Html>
)

function Ground({ night }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[260, 220]} />
      <meshStandardMaterial color={night ? '#232838' : '#d9dfd2'} />
    </mesh>
  )
}

function Roads({ night }) {
  return ROADS.map((r) => {
    const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1])
    const cx = (r.a[0] + r.b[0]) / 2, cz = (r.a[1] + r.b[1]) / 2
    const rot = Math.atan2(r.b[1] - r.a[1], r.b[0] - r.a[0])
    return (
      <group key={r.id} position={[cx, 0, cz]} rotation={[0, -rot, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[len, r.w]} />
          <meshStandardMaterial color={night ? '#3a3f4e' : '#6b7280'} />
        </mesh>
        {/* footpaths */}
        {[1, -1].map((s) => (
          <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, s * (r.w / 2 + 0.9)]}>
            <planeGeometry args={[len, 1.8]} />
            <meshStandardMaterial color={night ? '#3a3f4d' : '#b8bcc2'} />
          </mesh>
        ))}
        {r.main && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <planeGeometry args={[len, 0.25]} />
            <meshStandardMaterial color="#e5e7eb" />
          </mesh>
        )}
      </group>
    )
  })
}

function Crossings() {
  return CROSSINGS.map(([x, z], i) => (
    <group key={i} position={[x, 0.04, z]}>
      {[-1.5, -0.5, 0.5, 1.5].map((o) => (
        <mesh key={o} rotation={[-Math.PI / 2, 0, 0]} position={[o, 0, 0]}>
          <planeGeometry args={[0.5, 4]} />
          <meshStandardMaterial color="#f3f4f6" />
        </mesh>
      ))}
    </group>
  ))
}

const KIND = { res: ['#e9e4d8', '#d9d2c2', '#efe9df'], campus: ['#f4efe6'], depot: ['#c9cfd6'] }
function Buildings({ night }) {
  return BUILDINGS.map((b, i) => {
    const palette = KIND[b.kind]
    const color = palette[i % palette.length]
    const rows = Math.max(1, Math.floor(b.h / 3))
    return (
      <group key={i} position={[b.x, 0, b.z]}>
        <mesh position={[0, b.h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial color={night ? '#5b6378' : color} />
        </mesh>
        {/* window strips, lit at night */}
        {Array.from({ length: rows }, (_, r) => (
          <mesh key={r} position={[0, 1.8 + r * 3, b.d / 2 + 0.02]}>
            <planeGeometry args={[b.w * 0.8, 1]} />
            <meshStandardMaterial color={night ? '#ffd27a' : '#9fb3c8'} emissive={night ? '#ffb347' : '#000'} emissiveIntensity={night ? 0.9 : 0} />
          </mesh>
        ))}
        {b.kind === 'campus' && b.h > 10 && <Label position={[0, b.h + 2.5, 0]} bg="#ffffff" color="#1f1a3a">MIT-WPU</Label>}
      </group>
    )
  })
}

function Park({ night }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[PARK.x, 0.01, PARK.z]}>
      <planeGeometry args={[PARK.w, PARK.d]} />
      <meshStandardMaterial color={night ? '#1f3a2a' : '#9ccc8a'} />
    </mesh>
  )
}

function Trees({ night }) {
  return TREES.map(([x, z], i) => (
    <group key={i} position={[x, 0, z]}>
      <mesh position={[0, 1, 0]}><cylinderGeometry args={[0.2, 0.3, 2, 6]} /><meshStandardMaterial color="#7c5a3a" /></mesh>
      <mesh position={[0, 3, 0]} castShadow><sphereGeometry args={[1.6, 8, 8]} /><meshStandardMaterial color={night ? '#1e4d33' : '#4f9d5d'} /></mesh>
    </group>
  ))
}

function Metro({ night }) {
  return (
    <group position={[METRO.x, 0, METRO.z]}>
      <mesh position={[0, 4.5, 0]} castShadow><boxGeometry args={[18, 1.2, 10]} /><meshStandardMaterial color="#7c3aed" /></mesh>
      <mesh position={[0, 2, 0]}><boxGeometry args={[14, 4, 7]} /><meshStandardMaterial color={night ? '#cbd5e1' : '#f8fafc'} emissive={night ? '#c4b5fd' : '#000'} emissiveIntensity={night ? 0.35 : 0} /></mesh>
      {[-7, 7].map((x) => <mesh key={x} position={[x, 2.2, 4]}><cylinderGeometry args={[0.4, 0.4, 4.5, 8]} /><meshStandardMaterial color="#a78bfa" /></mesh>)}
      <Label position={[0, 8, 0]} bg="#7c3aed">Vanaz Metro</Label>
      {night && <pointLight position={[0, 6, 0]} intensity={60} distance={30} color="#e9d5ff" />}
    </group>
  )
}

function Bus({ night }) {
  const ref = useRef()
  useFrame(({ clock }) => { if (ref.current) ref.current.position.x = ((clock.elapsedTime * 6) % 200) - 100 })
  return (
    <group ref={ref} position={[0, 0, 57]}>
      <mesh position={[0, 1.6, 0]} castShadow><boxGeometry args={[7, 2.6, 2.4]} /><meshStandardMaterial color="#7c3aed" /></mesh>
      <mesh position={[0, 2, 1.21]}><planeGeometry args={[6, 0.9]} /><meshStandardMaterial color={night ? '#fde68a' : '#bfdbfe'} emissive={night ? '#fde68a' : '#000'} emissiveIntensity={night ? 0.8 : 0} /></mesh>
    </group>
  )
}

function BusStops() {
  return BUS_STOPS.map((b) => (
    <group key={b.id} position={[b.x, 0, b.z]}>
      <mesh position={[0, 2.6, 0]}><boxGeometry args={[4, 0.2, 2]} /><meshStandardMaterial color="#a78bfa" /></mesh>
      {[-1.8, 1.8].map((x) => <mesh key={x} position={[x, 1.3, -0.8]}><cylinderGeometry args={[0.08, 0.08, 2.6, 6]} /><meshStandardMaterial color="#64748b" /></mesh>)}
    </group>
  ))
}

// Pedestrians drift along roads. Count depends on scenario.
function Pedestrians({ count, night }) {
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => {
    const r = ROADS[i % ROADS.length]
    return { r, off: Math.random(), speed: 0.004 + Math.random() * 0.004, side: Math.random() > 0.5 ? 1 : -1, c: ['#c084fc', '#93c5fd', '#fcd34d', '#6ee7b7', '#fda4af'][i % 5] }
  }), [count])
  const refs = useRef([])
  useFrame(({ clock }) => {
    seeds.forEach((s, i) => {
      const m = refs.current[i]; if (!m) return
      const t = (s.off + clock.elapsedTime * s.speed) % 1
      const dx = s.r.b[0] - s.r.a[0], dz = s.r.b[1] - s.r.a[1], len = Math.hypot(dx, dz)
      const nx = -dz / len, nz = dx / len
      const o = (s.r.w / 2 + 0.9) * s.side
      m.position.set(s.r.a[0] + dx * t + nx * o, 0.6, s.r.a[1] + dz * t + nz * o)
    })
  })
  return seeds.map((s, i) => (
    <mesh key={i} ref={(el) => (refs.current[i] = el)} castShadow>
      <capsuleGeometry args={[0.22, 0.7, 4, 6]} />
      <meshStandardMaterial color={night ? '#cbd5e1' : s.c} />
    </mesh>
  ))
}

function Streetlight({ a, night, selected, onSelect, hovered, setHovered }) {
  const on = night && (a.status === 'working' || a.status === 'repaired' || a.status === 'awaiting')
  const broken = OPEN.has(a.status)
  return (
    <group position={[a.x, 0, a.z]} onClick={(e) => { e.stopPropagation(); onSelect(a) }} onPointerOver={(e) => { e.stopPropagation(); setHovered(a.id); document.body.style.cursor = 'pointer' }} onPointerOut={() => { setHovered(null); document.body.style.cursor = '' }}>
      <mesh position={[0, 2.5, 0]}><cylinderGeometry args={[0.1, 0.14, 5, 6]} /><meshStandardMaterial color="#475569" /></mesh>
      <mesh position={[0, 5.1, 0]}>
        <sphereGeometry args={[0.45, 10, 10]} />
        <meshStandardMaterial color={on ? '#fff7cc' : broken ? '#ef4444' : '#94a3b8'} emissive={on ? '#ffd166' : broken && night ? '#ef4444' : '#000'} emissiveIntensity={on ? 2 : broken && night ? 1.2 : 0} />
      </mesh>
      {on && <pointLight position={[0, 5, 0]} intensity={18} distance={16} decay={2} color="#ffd98a" />}
      {broken && night && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <ringGeometry args={[2.2, 3, 24]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.35} />
        </mesh>
      )}
      {(selected || hovered) && (
        <Html position={[0, 7, 0]} center distanceFactor={60} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div style={{ background: broken ? '#ef4444' : '#7c3aed', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(0,0,0,.3)' }}>
            {a.id}{broken ? ' · broken' : ''}
          </div>
        </Html>
      )}
      {selected && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}><ringGeometry args={[1, 1.4, 24]} /><meshBasicMaterial color="#7c3aed" /></mesh>}
    </group>
  )
}

function HazardMarker({ a, night, selected, onSelect, hovered, setHovered }) {
  const ref = useRef()
  useFrame(({ clock }) => { if (ref.current) ref.current.position.y = 3.6 + Math.sin(clock.elapsedTime * 2 + a.x) * 0.25 })
  const meta = TYPE_META[a.type]
  const open = OPEN.has(a.status)
  const color = open ? meta.color : statusColor(a.status)
  if (a.status === 'repaired' && !selected) return (
    <mesh position={[a.x, 0.07, a.z]} rotation={[-Math.PI / 2, 0, 0]} onClick={(e) => { e.stopPropagation(); onSelect(a) }}>
      <circleGeometry args={[1.2, 16]} /><meshBasicMaterial color="#38bdf8" transparent opacity={0.6} />
    </mesh>
  )
  return (
    <group position={[a.x, 0, a.z]} onClick={(e) => { e.stopPropagation(); onSelect(a) }} onPointerOver={(e) => { e.stopPropagation(); setHovered(a.id); document.body.style.cursor = 'pointer' }} onPointerOut={() => { setHovered(null); document.body.style.cursor = '' }}>
      <group ref={ref}>
        <mesh rotation={[Math.PI, 0, 0]} castShadow><coneGeometry args={[0.7, 1.8, 12]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={night ? 0.6 : 0.15} /></mesh>
        <mesh position={[0, 1.3, 0]}><sphereGeometry args={[0.65, 12, 12]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={night ? 0.6 : 0.15} /></mesh>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}><ringGeometry args={[1.6, 2.2, 24]} /><meshBasicMaterial color={color} transparent opacity={selected ? 0.8 : 0.25} /></mesh>
      {(selected || hovered) && <Html position={[0, 6.4, 0]} center distanceFactor={60} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <div style={{ background: 'rgba(17,17,27,.85)', color: '#fff', fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 999, whiteSpace: 'nowrap', border: `1.5px solid ${color}` }}>
          {a.id} · {meta.label}{a.type === 'isolated' && !night ? ' · day: not counted' : ''}
        </div>
      </Html>}
    </group>
  )
}

function Routes({ selected, onSelect, scores }) {
  return ROUTES.map((r, i) => {
    const pts = r.points.map(([x, z]) => new THREE.Vector3(x, 0.35 + i * 0.05, z))
    const active = selected === r.id
    return (
      <group key={r.id} onClick={(e) => { e.stopPropagation(); onSelect(r.id) }}>
        <Line points={pts} color={r.color} lineWidth={active ? 7 : 3} transparent opacity={active ? 1 : 0.45} />
        {active && <Line points={pts} color="#ffffff" lineWidth={2} transparent opacity={0.6} />}
        {/* invisible fat line for easier clicking */}
        <Line points={pts} color="#000" lineWidth={16} transparent opacity={0.001} />
      </group>
    )
  })
}

function Endpoints() {
  return (
    <>
      <Label position={[55, 6, -40]} bg="#111827">Start · {CAMPUS.label}</Label>
      <mesh position={[55, 0.4, -40]}><cylinderGeometry args={[1.4, 1.4, 0.6, 20]} /><meshStandardMaterial color="#111827" /></mesh>
      <mesh position={[-80, 0.4, 62]}><cylinderGeometry args={[1.4, 1.4, 0.6, 20]} /><meshStandardMaterial color="#7c3aed" /></mesh>
    </>
  )
}

export default function Scene({ scenario, assets, layers, selectedRoute, setSelectedRoute, selectedAsset, setSelectedAsset, reducedMotion }) {
  const [hovered, setHovered] = useState(null)
  const sc = SCENARIOS[scenario]
  const night = sc.night
  const lights = assets.filter((a) => a.type === 'streetlight')
  const others = assets.filter((a) => a.type !== 'streetlight')
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [30, 135, 175], fov: 40, near: 1, far: 800 }} onPointerMissed={() => setSelectedAsset(null)} frameloop={reducedMotion ? 'demand' : 'always'}>
      <color attach="background" args={[night ? '#0b0f1a' : '#dfe7f2']} />
      <fog attach="fog" args={[night ? '#0b0f1a' : '#dfe7f2', 220, 420]} />
      <ambientLight intensity={night ? 0.35 : 0.7} color={night ? '#9fb0ff' : '#fff'} />
      <directionalLight position={[80, 120, 40]} intensity={night ? 0.35 : 1.4} color={night ? '#6d7bd3' : '#fff5e0'} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-150} shadow-camera-right={150} shadow-camera-top={150} shadow-camera-bottom={-150} />
      <hemisphereLight intensity={night ? 0.1 : 0.4} color={night ? '#334' : '#cfe3ff'} groundColor={night ? '#000' : '#8a7f6a'} />

      <Ground night={night} />
      <Roads night={night} />
      <Crossings />
      <Park night={night} />
      <Buildings night={night} />
      <Trees night={night} />
      <Metro night={night} />
      <BusStops />
      {!reducedMotion && <Bus night={night} />}
      {layers.pedestrians && <Pedestrians count={sc.pedestrians} night={night} />}
      <Endpoints />
      {layers.routes && <Routes selected={selectedRoute} onSelect={setSelectedRoute} />}
      {layers.streetlights && lights.map((a) => <Streetlight key={a.id} a={a} night={night} selected={selectedAsset?.id === a.id} hovered={hovered === a.id} setHovered={setHovered} onSelect={setSelectedAsset} />)}
      {others.filter((a) => layers[a.type === 'isolated' ? 'isolated' : 'reports']).map((a) => <HazardMarker key={a.id} a={a} night={night} selected={selectedAsset?.id === a.id} hovered={hovered === a.id} setHovered={setHovered} onSelect={setSelectedAsset} />)}

      <OrbitControls makeDefault enableDamping={!reducedMotion} dampingFactor={0.08} minDistance={40} maxDistance={320} maxPolarAngle={Math.PI / 2.25} target={[-15, 0, -5]} />
    </Canvas>
  )
}
