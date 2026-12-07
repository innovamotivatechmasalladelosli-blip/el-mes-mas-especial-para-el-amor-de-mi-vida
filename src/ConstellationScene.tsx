import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ContactShadows, Line, OrthographicCamera, Sparkles } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import gsap from 'gsap';
import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

type StarKey = 'memory' | 'admiration' | 'wish';
type StarDefinition = { key: StarKey; label: string; x: number; y: number; phase: number };

const starData: StarDefinition[] = [
  // Las tres luces interactivas forman el cinturón de Orión.
  { key: 'memory', label: 'Primera estrella: cinturón de Orión', x: -0.48, y: 0.08, phase: 0.2 },
  { key: 'admiration', label: 'Segunda estrella: cinturón de Orión', x: 0, y: 0, phase: 1.7 },
  { key: 'wish', label: 'Tercera estrella: cinturón de Orión', x: 0.48, y: -0.08, phase: 3.1 },
];

const starGeometry = (() => {
  const shape = new THREE.Shape();
  for (let point = 0; point < 10; point += 1) {
    const angle = (point / 10) * Math.PI * 2 - Math.PI / 2;
    const radius = point % 2 === 0 ? 0.43 : 0.19;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSegments: 3, bevelThickness: 0.055, bevelSize: 0.035 });
  geometry.center();
  return geometry;
})();

export type ConstellationSceneProps = { onStar: (key: StarKey, count: number) => void };

function Star({ definition, aspect, lit, onActivate, reducedMotion }: {
  definition: StarDefinition;
  aspect: number;
  lit: boolean;
  onActivate: () => void;
  reducedMotion: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const baseY = useRef(definition.y);
  const x = Math.sign(definition.x) * Math.min(aspect * 1.66, 3.45);
  const material = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }, delta) => {
    if (group.current && !reducedMotion) {
      const drift = Math.sin(clock.elapsedTime * 0.7 + definition.phase) * 0.11;
      group.current.position.y = THREE.MathUtils.damp(group.current.position.y, baseY.current + drift, 2.8, delta);
      group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, Math.sin(clock.elapsedTime * 0.35 + definition.phase) * 0.045, 1.8, delta);
    }
    if (material.current) {
      const target = lit ? 2.9 : 0.95;
      material.current.emissiveIntensity = THREE.MathUtils.damp(material.current.emissiveIntensity, target, 4.2, delta);
    }
  });

  const activate = (event?: ThreeEvent<MouseEvent>) => {
    event?.stopPropagation();
    if (group.current) {
      gsap.killTweensOf(group.current.scale);
      gsap.fromTo(group.current.scale, { x: 0.78, y: 0.78, z: 0.78 }, {
        x: 1.2, y: 1.2, z: 1.2, duration: 0.62, ease: 'elastic.out(1, 0.44)',
        onComplete: () => { if (group.current) gsap.to(group.current.scale, { x: 1, y: 1, z: 1, duration: 0.42, ease: 'power2.out' }); },
      });
    }
    onActivate();
  };

  return (
    <group ref={group} position={[x, definition.y, 0.45]}>
      <mesh
        geometry={starGeometry}
        castShadow
        onClick={activate}
        onPointerOver={(event) => { event.stopPropagation(); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = ''; }}
      >
        <meshStandardMaterial ref={material} color={lit ? '#ffe7a0' : '#f5d78a'} emissive={lit ? '#ffca60' : '#b49ce9'} emissiveIntensity={lit ? 2.9 : 0.95} metalness={0.68} roughness={0.22} />
      </mesh>
      <mesh scale={1.55}>
        <sphereGeometry args={[0.36, 24, 24]} />
        <meshBasicMaterial color={lit ? '#fff0c4' : '#c8b3ff'} transparent opacity={lit ? 0.12 : 0.075} depthWrite={false} />
      </mesh>
      {!reducedMotion && <Sparkles count={10} scale={1.35} size={2.6} speed={0.22} color={lit ? '#ffe6a4' : '#d9cbff'} />}
    </group>
  );
}

function PanoramaSphere({ rotationTarget }: { rotationTarget: { current: number } }) {
  const sphere = useRef<THREE.Mesh>(null);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    const canvas = document.createElement('canvas'); canvas.width = 2048; canvas.height = 1024;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const sky = ctx.createLinearGradient(0, 0, 0, 1024);
    sky.addColorStop(0, '#050915'); sky.addColorStop(.48, '#101a32'); sky.addColorStop(1, '#070b18');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 2048, 1024);
    const nebula = ctx.createRadialGradient(1024, 520, 20, 1024, 520, 700);
    nebula.addColorStop(0, 'rgba(126,145,194,.18)'); nebula.addColorStop(.55, 'rgba(75,91,143,.11)'); nebula.addColorStop(1, 'rgba(28,40,77,0)');
    ctx.fillStyle = nebula; ctx.fillRect(0, 0, 2048, 1024);
    let seed=20261207; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
    for(let i=0;i<2200;i++){const x=rand()*2048,y=rand()*1024,r=.35+rand()*1.25,a=.25+rand()*.65;ctx.beginPath();ctx.fillStyle=`rgba(${rand()>.75?'255,229,184':'220,231,255'},${a})`;ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
    const t=new THREE.CanvasTexture(canvas); t.colorSpace=THREE.SRGBColorSpace; t.mapping=THREE.EquirectangularReflectionMapping; t.needsUpdate=true; setTexture(t);
    return ()=>t.dispose();
  }, []);
  useFrame((_, delta) => { if (sphere.current) sphere.current.rotation.y=THREE.MathUtils.damp(sphere.current.rotation.y,rotationTarget.current,3.4,delta); });
  if (!texture) return null;
  return <mesh ref={sphere} renderOrder={-10}><sphereGeometry args={[58,72,48]}/><meshBasicMaterial map={texture} side={THREE.BackSide} toneMapped={false} depthWrite={false}/></mesh>;
}

function SceneWorld({ lit, onActivate, reducedMotion, panTarget }: {
  lit: Set<StarKey>;
  onActivate: (key: StarKey) => void;
  reducedMotion: boolean;
  panTarget: { current: number };
}) {
  const parallax = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const aspect = size.height ? size.width / size.height : 1.7;
  const sideX = Math.min(aspect * 1.66, 3.45);

  useEffect(() => {
    if (!(camera instanceof THREE.OrthographicCamera)) return;
    const halfHeight = 3.2;
    const halfWidth = halfHeight * Math.max(aspect, 0.75);
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
  }, [aspect, camera]);

  useFrame(({ pointer }, delta) => {
    if (!parallax.current) return;
    const targetX = reducedMotion ? 0 : -pointer.y * 0.045;
    const targetY = reducedMotion ? 0 : pointer.x * 0.075;
    parallax.current.rotation.x = THREE.MathUtils.damp(parallax.current.rotation.x, targetX, 2.2, delta);
    parallax.current.rotation.y = THREE.MathUtils.damp(parallax.current.rotation.y, targetY, 2.2, delta);
  });

  return (
    <>
      <OrthographicCamera makeDefault position={[0, 0, 12]} near={0.1} far={80} zoom={1} />
      <PanoramaSphere rotationTarget={panTarget} />
      <ambientLight intensity={0.9} color="#c8c0ef" />
      <pointLight position={[0, 0, 7]} intensity={2.2} distance={16} color="#d7d2ff" />

      {/* Trazos de constelación planos: no pertenecen al grupo que recibe parallax 3D. */}
      <Line points={[[-sideX, 0.58, 0.75], [0, 1.65, 0.75], [sideX, 0.58, 0.75]]} color="#e1d5ff" lineWidth={1.05} transparent opacity={0.82} />
      <Line points={[[-sideX, 0.58, 0.75], [0, 0.58, 0.75], [sideX, 0.58, 0.75]]} color="#e1d5ff" lineWidth={1.05} transparent opacity={0.64} />

      <group ref={parallax}>
        {[
          [-1.22, 0.95], [-1.48, -0.72], [1.48, -0.72], [1.22, 0.95],
        ].map(([x, y], index) => (
          <mesh key={`orion-outline-${index}`} position={[x * Math.min(aspect * 1.66, 3.45) / 1.45, y, 0.35]}>
            <sphereGeometry args={[index === 0 ? 0.075 : 0.055, 16, 12]} />
            <meshBasicMaterial color={index === 0 ? '#ffd8b0' : '#e5e9ff'} />
          </mesh>
        ))}
        {starData.map((definition) => (
          <Star key={definition.key} definition={definition} aspect={aspect} lit={lit.has(definition.key)} onActivate={() => onActivate(definition.key)} reducedMotion={reducedMotion} />
        ))}
      </group>
    </>
  );
}

export function ConstellationScene({ onStar }: ConstellationSceneProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [lit, setLit] = useState<Set<StarKey>>(() => new Set());
  const [isPanning, setIsPanning] = useState(false);
  const dragX = useRef<number | null>(null);
  const panTarget = useRef(0);
  const count = lit.size;

  const beginPan = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;
    dragX.current = event.clientX;
    setIsPanning(true);
    event.preventDefault();
  }, []);

  const movePan = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragX.current === null) return;
    const deltaX = event.clientX - dragX.current;
    dragX.current = event.clientX;
    if (event.currentTarget.clientWidth > 0) panTarget.current -= (deltaX / event.currentTarget.clientWidth) * Math.PI * 2;
  }, []);

  const endPan = useCallback(() => {
    dragX.current = null;
    setIsPanning(false);
  }, []);

  const activate = useCallback((key: StarKey) => {
    setLit((previous) => {
      if (previous.has(key)) return previous;
      const next = new Set(previous);
      next.add(key);
      onStar(key, next.size);
      return next;
    });
  }, [onStar]);

  const hitTargets: Array<{ key: StarKey; label: string; left: string; top: string }> = [
    { key: 'memory', label: 'Primera estrella: un recuerdo', left: '24%', top: '41%' },
    { key: 'admiration', label: 'Segunda estrella: algo que admiro', left: '50%', top: '24%' },
    { key: 'wish', label: 'Tercera estrella: un deseo bonito', left: '76%', top: '41%' },
  ];

  return (
    <div className={`r3f-constellation${isPanning ? ' is-panning' : ''}`} aria-label="Cielo estrellado 360 de Orión" onPointerDown={beginPan} onPointerMove={movePan} onPointerUp={endPan} onPointerCancel={endPan} onPointerLeave={endPan}>
      <Canvas
        orthographic
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 12], near: 0.1, far: 80, zoom: 1 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        fallback={<p className="webgl-fallback">Este dispositivo no pudo iniciar WebGL; puedes descubrir las tres estrellas con los controles accesibles.</p>}
      >
        <SceneWorld lit={lit} onActivate={activate} reducedMotion={reducedMotion} panTarget={panTarget} />
      </Canvas>

      <div className="r3f-hotspots" role="group" aria-label="Elegir una estrella">
        {hitTargets.map(({ key, label, left, top }) => (
          <button key={key} className={`r3f-star-hit${lit.has(key) ? ' is-lit' : ''}`} type="button" aria-label={label} aria-pressed={lit.has(key)} onClick={(event) => {
            const glyph = event.currentTarget.querySelector('span');
            if (glyph) {
              gsap.killTweensOf(glyph);
              gsap.fromTo(glyph, { scale: 0.68, opacity: 0.12 }, { scale: 1.22, opacity: 0.88, duration: 0.62, ease: 'elastic.out(1, 0.44)' });
            }
            activate(key);
          }} style={{ left, top }}>
            <span aria-hidden="true">✦</span>
          </button>
        ))}
      </div>

      <motion.div className="r3f-caption" aria-hidden="true" animate={reducedMotion ? undefined : { opacity: [0.55, 0.94, 0.55], y: [0, -3, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
        una pequeña luz para cada día
      </motion.div>

      <AnimatePresence>
        {count === 3 && <motion.span className="r3f-completion-heart" initial={{ opacity: 0, scale: 0.35, y: 9 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.65 }} transition={{ type: 'spring', stiffness: 190, damping: 13 }} aria-hidden="true">♡</motion.span>}
      </AnimatePresence>
    </div>
  );
}
