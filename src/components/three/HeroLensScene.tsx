import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

interface LensRigProps {
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollRef: React.MutableRefObject<number>;
}

function CameraLensRig({ pointerRef, scrollRef }: LensRigProps) {
  const groupRef = useRef<THREE.Group>(null);
  const irisRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const focusRingRef = useRef<THREE.Mesh>(null);

  const ticks = useMemo(() => {
    const count = 24;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const major = i % 3 === 0;
      return {
        angle,
        major,
        x: Math.cos(angle) * 1.44,
        y: Math.sin(angle) * 1.44,
      };
    });
  }, []);

  const apertureBlades = useMemo(() => {
    const count = 7;
    return Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const targetX = pointerRef.current.x;
    const targetY = pointerRef.current.y;
    const scrollProgress = Math.min(1, Math.max(0, scrollRef.current / 600));

    if (groupRef.current) {
      const desiredRotY = targetX * 0.55 + Math.sin(t * 0.35) * 0.12;
      const desiredRotX = -targetY * 0.38 + scrollProgress * 0.45 + Math.cos(t * 0.28) * 0.06;
      const desiredZ = -scrollProgress * 0.65;

      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        desiredRotY,
        1 - Math.exp(-5 * dt),
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        desiredRotX,
        1 - Math.exp(-5 * dt),
      );
      groupRef.current.position.z = THREE.MathUtils.lerp(
        groupRef.current.position.z,
        desiredZ,
        1 - Math.exp(-4 * dt),
      );
    }

    if (irisRef.current) {
      irisRef.current.rotation.z += dt * (0.28 + scrollProgress * 0.35);
    }

    if (ringRef.current) {
      ringRef.current.rotation.z -= dt * 0.16;
    }

    if (focusRingRef.current) {
      focusRingRef.current.rotation.z =
        Math.sin(t * 0.4) * 0.15 + scrollProgress * Math.PI * 0.5;
    }
  });

  return (
    <Float speed={1.6} rotationIntensity={0.18} floatIntensity={0.32}>
      <group ref={groupRef} rotation={[0.18, -0.35, 0]} scale={0.92}>
        {/* Outer anodized obsidian barrel */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.35]}>
          <cylinderGeometry args={[1.55, 1.48, 0.9, 48, 1, true]} />
          <meshStandardMaterial
            color="#121218"
            metalness={0.85}
            roughness={0.32}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Front bezel rim */}
        <mesh position={[0, 0, 0.1]}>
          <torusGeometry args={[1.52, 0.085, 20, 64]} />
          <meshStandardMaterial
            color="#1E1E28"
            metalness={0.92}
            roughness={0.22}
          />
        </mesh>

        {/* Signature Acid Lime (#EEFF73) accent ring */}
        <mesh ref={ringRef} position={[0, 0, 0.145]}>
          <torusGeometry args={[1.38, 0.024, 16, 64]} />
          <meshStandardMaterial
            color="#EEFF73"
            emissive="#EEFF73"
            emissiveIntensity={0.55}
            metalness={0.4}
            roughness={0.28}
          />
        </mesh>

        {/* Precision focus tick marks */}
        <group ref={focusRingRef} position={[0, 0, 0.16]}>
          {ticks.map((tick, idx) => (
            <mesh
              key={idx}
              position={[tick.x, tick.y, 0]}
              rotation={[0, 0, tick.angle]}
            >
              <boxGeometry
                args={[tick.major ? 0.11 : 0.055, tick.major ? 0.022 : 0.014, 0.018]}
              />
              <meshStandardMaterial
                color={tick.major ? '#EEFF73' : '#8A8A9A'}
                emissive={tick.major ? '#EEFF73' : '#000000'}
                emissiveIntensity={tick.major ? 0.4 : 0}
                metalness={0.5}
                roughness={0.3}
              />
            </mesh>
          ))}
        </group>

        {/* Inner lens barrel */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]}>
          <cylinderGeometry args={[1.22, 1.05, 0.42, 48, 1, true]} />
          <meshStandardMaterial
            color="#0B0B10"
            metalness={0.9}
            roughness={0.25}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Aperture blade ring (Electric Purple subtle metallic sheen) */}
        <group ref={irisRef} position={[0, 0, -0.08]}>
          {apertureBlades.map((angle, idx) => (
            <group key={idx} rotation={[0, 0, angle]}>
              <mesh position={[0.58, 0.24, 0]} rotation={[0, 0, -0.45]}>
                <boxGeometry args={[0.72, 0.46, 0.025]} />
                <meshStandardMaterial
                  color="#261A4A"
                  emissive="#5D2BFF"
                  emissiveIntensity={0.18}
                  metalness={0.82}
                  roughness={0.3}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* Deep central dark backing behind glass */}
        <mesh position={[0, 0, -0.2]}>
          <circleGeometry args={[1.05, 48]} />
          <meshStandardMaterial color="#050508" metalness={0.2} roughness={0.9} />
        </mesh>

        {/* Electric Purple coated optical glass dome */}
        <mesh position={[0, 0, 0.02]}>
          <sphereGeometry args={[1.02, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
          <meshPhysicalMaterial
            color="#5D2BFF"
            metalness={0.1}
            roughness={0.08}
            transmission={0.78}
            thickness={0.8}
            ior={1.52}
            transparent
            opacity={0.76}
            clearcoat={1}
            clearcoatRoughness={0.06}
            attenuationColor="#3A18B8"
            attenuationDistance={2.2}
          />
        </mesh>

        {/* Outer thin floating viewfinder ring */}
        <mesh position={[0, 0, -0.15]} rotation={[0.08, -0.06, 0]}>
          <torusGeometry args={[1.88, 0.012, 12, 96]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.18} />
        </mesh>
      </group>
    </Float>
  );
}

export interface HeroLensSceneProps {
  onContextLost?: () => void;
}

export function HeroLensScene({ onContextLost }: HeroLensSceneProps) {
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
    };

    const onScroll = () => {
      scrollRef.current = window.scrollY || 0;
    };

    onScroll();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 5.1], fov: 36 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const handleLost = (event: Event) => {
          event.preventDefault();
          onContextLost?.();
        };
        canvas.addEventListener('webglcontextlost', handleLost, false);
      }}
      className="w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      <ambientLight intensity={0.45} color="#D8D4FF" />
      <directionalLight position={[4, 4, 5]} intensity={1.8} color="#FFFFFF" />
      <pointLight position={[-3.5, 2.2, 3]} intensity={14} distance={12} color="#5D2BFF" />
      <pointLight position={[3, -2.5, 2.5]} intensity={9} distance={10} color="#EEFF73" />
      <CameraLensRig pointerRef={pointerRef} scrollRef={scrollRef} />
    </Canvas>
  );
}

export default HeroLensScene;
