import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ContactShadows, Line, OrthographicCamera, Sparkles } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import gsap from 'gsap';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

type StarKey = 'memory' | 'admiration' | 'wish';
type StarDefinition = { key: StarKey; label: string; x: number; y: number; phase: number };

const starData: StarDefinition[] = [
  { key: 'memory', label: 'Primera estrella: un recuerdo', x: -1, y: 0.58, phase: 0.2 },
  { key: 'admiration', label: 'Segunda estrella: algo que admiro', x: 0, y: 1.65, phase: 1.7 },
  { key: 'wish', label: 'Tercera estrella: un deseo bonito', x: 1, y: 0.58, phase: 3.1 },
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

function GravityWell({ reducedMotion }: { reducedMotion: boolean }) {
  const lens = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    if (!lens.current || reducedMotion) return;
    lens.current.rotation.z = THREE.MathUtils.damp(
      lens.current.rotation.z,
      Math.sin(clock.elapsedTime * 0.2) * 0.055,
      1.6,
      delta,
    );
  });

  return (
    <group ref={lens} position={[0, -1.48, -1.55]} rotation={[1.08, 0.08, 0]}>
      <mesh castShadow receiveShadow scale={[1, 1, 0.72]}>
        <sphereGeometry args={[0.46, 48, 32]} />
        <meshPhysicalMaterial color="#111321" emissive="#35274f" emissiveIntensity={0.72} roughness={0.24} metalness={0.42} clearcoat={1} clearcoatRoughness={0.12} />
      </mesh>
      <mesh rotation={[0, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.82, 0.075, 18, 144]} />
        <meshPhysicalMaterial color="#f0d28a" emissive="#ca8df1" emissiveIntensity={1.15} roughness={0.2} metalness={0.58} clearcoat={0.9} />
      </mesh>
      <mesh rotation={[0, 0, 0.12]}>
        <torusGeometry args={[1.12, 0.026, 12, 160]} />
        <meshStandardMaterial color="#d9c5ff" emissive="#9276dc" emissiveIntensity={0.8} metalness={0.65} roughness={0.28} transparent opacity={0.82} />
      </mesh>
      <mesh rotation={[0, 0, -0.1]}>
        <torusGeometry args={[1.42, 0.014, 10, 160]} />
        <meshBasicMaterial color="#ffe9b1" transparent opacity={0.62} />
      </mesh>
      <pointLight position={[0, 0, 0.5]} intensity={3.5} distance={4.5} color="#c8a4ff" />
      <mesh position={[-1.75, 0.02, 0.28]} castShadow>
        <icosahedronGeometry args={[0.13, 1]} />
        <meshStandardMaterial color="#d9d0ec" roughness={0.82} metalness={0.12} />
      </mesh>
      <mesh position={[1.9, -0.12, -0.2]} castShadow>
        <sphereGeometry args={[0.09, 24, 20]} />
        <meshStandardMaterial color="#ffe0a0" emissive="#d2a763" emissiveIntensity={0.5} roughness={0.36} />
      </mesh>
    </group>
  );
}

function SceneWorld({ lit, onActivate, reducedMotion }: {
  lit: Set<StarKey>;
  onActivate: (key: StarKey) => void;
  reducedMotion: boolean;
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
      <ambientLight intensity={0.72} color="#c8c0ef" />
      <hemisphereLight args={['#dad4ff', '#28344c', 1.1]} />
      <directionalLight position={[-4, 7, 7]} intensity={2.15} color="#fff2d2" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.00035} />
      <pointLight position={[0, 1.5, 4]} intensity={12} distance={15} color="#a993ff" />
      <pointLight position={[3, -0.2, 2]} intensity={7} distance={10} color="#f6c66e" />

      <GravityWell reducedMotion={reducedMotion} />

      {/* Trazos de constelación planos: no pertenecen al grupo que recibe parallax 3D. */}
      <Line points={[[-sideX, 0.58, 0.75], [0, 1.65, 0.75], [sideX, 0.58, 0.75]]} color="#e1d5ff" lineWidth={1.05} transparent opacity={0.82} />
      <Line points={[[-sideX, 0.58, 0.75], [0, 0.58, 0.75], [sideX, 0.58, 0.75]]} color="#e1d5ff" lineWidth={1.05} transparent opacity={0.64} />

      <group ref={parallax}>
        <Sparkles count={72} scale={[Math.max(10, aspect * 6.4), 6, 4]} size={1.8} speed={reducedMotion ? 0 : 0.12} color="#d5ccff" position={[0, 0.1, -2.8]} />
        <mesh position={[0, -5.1, -2.4]} scale={[8.8, 3.55, 1.8]} receiveShadow castShadow>
          <sphereGeometry args={[1, 72, 48]} />
          <meshPhysicalMaterial color="#687292" roughness={0.82} metalness={0.08} clearcoat={0.28} clearcoatRoughness={0.6} />
        </mesh>
        <mesh position={[0, -2.22, -1.95]} rotation={[0.05, 0, 0]} scale={[1.16, 0.34, 0.78]}>
          <torusGeometry args={[4.65, 0.055, 10, 120]} />
          <meshBasicMaterial color="#c4b1ff" transparent opacity={0.33} />
        </mesh>
        <mesh position={[0, -2.12, -1.8]} rotation={[0.08, 0, 0]} scale={[1.12, 0.22, 0.72]}>
          <torusGeometry args={[4.85, 0.022, 8, 120]} />
          <meshBasicMaterial color="#f3d994" transparent opacity={0.55} />
        </mesh>
        {starData.map((definition) => (
          <Star key={definition.key} definition={definition} aspect={aspect} lit={lit.has(definition.key)} onActivate={() => onActivate(definition.key)} reducedMotion={reducedMotion} />
        ))}
      </group>
      <ContactShadows position={[0, -2.45, 0.2]} scale={13} blur={2.7} far={5.5} opacity={0.3} color="#171a2e" />
    </>
  );
}

export function ConstellationScene({ onStar }: ConstellationSceneProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [lit, setLit] = useState<Set<StarKey>>(() => new Set());
  const count = lit.size;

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
    <div className="r3f-constellation" aria-label="Escena 3D interactiva de la constelación de diciembre">
      <Canvas
        orthographic
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 12], near: 0.1, far: 80, zoom: 1 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        fallback={<p className="webgl-fallback">Este dispositivo no pudo iniciar WebGL; puedes descubrir las tres estrellas con los controles accesibles.</p>}
      >
        <SceneWorld lit={lit} onActivate={activate} reducedMotion={reducedMotion} />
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
