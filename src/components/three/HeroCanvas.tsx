"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Sparkles,
  MeshReflectorMaterial,
} from "@react-three/drei";
import { ArchitecturalLighting } from "./ArchitecturalLighting";
import { HeroArchitecturalTower } from "./HeroArchitecturalTower";
import { PROJECTS } from "@/data/projects";
import { useAppStore } from "@/store/useAppStore";
import {
  useCanvasVisibility,
  useIsMobileOrTouch,
} from "@/hooks/useMobileAndVisibility";

/** Animated golden headlight & crimson taillight trails gliding past the plaza */
function CityLightTrails({ timeOfDay }: { timeOfDay: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const trails = useMemo(
    () => [
      { z: 5.4, dir: 1, speed: 5.2, offset: 0, color: "#ffd896", len: 2.2 },
      { z: 5.8, dir: 1, speed: 6.4, offset: 9, color: "#fff1d0", len: 1.8 },
      { z: 6.4, dir: -1, speed: 5.6, offset: 4, color: "#ff5c5c", len: 2.0 },
      { z: 6.8, dir: -1, speed: 4.9, offset: 14, color: "#ff4757", len: 2.4 },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.children.forEach((child, idx) => {
      const tr = trails[idx];
      const span = 34;
      const raw = ((t * tr.speed + tr.offset) % span) - span / 2;
      child.position.x = raw * tr.dir;
    });
  });

  const glow = 0.65 + timeOfDay * 2.4;

  return (
    <group ref={groupRef} position={[0, -4.82, 0]}>
      {trails.map((tr, i) => (
        <mesh key={i} position={[0, 0, tr.z]}>
          <boxGeometry args={[tr.len, 0.045, 0.06]} />
          <meshStandardMaterial
            color={tr.color}
            emissive={tr.color}
            emissiveIntensity={glow}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Delicate rotating architectural compass & orbital halo rings */
function ArchitecturalOrbitalRings({
  timeOfDay,
  centerPos,
}: {
  timeOfDay: number;
  centerPos: [number, number, number];
}) {
  const outerRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (outerRef.current) outerRef.current.rotation.z = t * 0.08;
    if (innerRef.current) innerRef.current.rotation.z = -t * 0.14;
  });

  return (
    <group position={centerPos} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh ref={outerRef}>
        <ringGeometry args={[5.4, 5.45, 72]} />
        <meshStandardMaterial
          color="#D9B682"
          emissive="#D9B682"
          emissiveIntensity={0.8 + timeOfDay * 1.1}
          transparent
          opacity={0.45}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={innerRef}>
        <ringGeometry args={[4.45, 4.48, 64]} />
        <meshStandardMaterial
          color="#2A8CE6"
          emissive="#2A8CE6"
          emissiveIntensity={0.9 + timeOfDay * 1.2}
          transparent
          opacity={0.4}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Atmospheric Sun / Golden Dusk / Moonlight Celestial Disc on the distant Tbilisi horizon */
function CelestialHorizonDisc({ timeOfDay }: { timeOfDay: number }) {
  const t = Math.max(0, Math.min(1, timeOfDay));
  const y = THREE.MathUtils.lerp(14.5, 4.5, Math.min(1, t * 1.4));
  const x = THREE.MathUtils.lerp(-18, -6, t);
  const color = t < 0.35 ? "#fff1d6" : t < 0.72 ? "#ff9e52" : "#7aaeff";

  return (
    <mesh position={[x, y, -32]}>
      <circleGeometry args={[t < 0.72 ? 3.2 : 1.8, 40]} />
      <meshBasicMaterial color={color} transparent opacity={t > 0.75 ? 0.5 : 0.72} />
    </mesh>
  );
}

/** Dark obsidian architectural plaza + Tbilisi ghost skyline (mobile skips heavy double-render mirror pass) */
function CinematicUrbanStage({
  timeOfDay,
  isMobile,
  ringCenter,
}: {
  timeOfDay: number;
  isMobile: boolean;
  ringCenter: [number, number, number];
}) {
  const blocks = useMemo(
    () => [
      { pos: [-8.0, -2.4, -5.8] as [number, number, number], size: [2.8, 5.4, 2.2] as [number, number, number] },
      { pos: [-10.5, -3.1, 1.8] as [number, number, number], size: [2.4, 3.8, 3.0] as [number, number, number] },
      { pos: [8.4, -2.1, -4.4] as [number, number, number], size: [3.0, 5.8, 2.5] as [number, number, number] },
      { pos: [10.2, -3.4, 3.4] as [number, number, number], size: [2.6, 3.2, 2.4] as [number, number, number] },
      { pos: [-4.8, -3.2, -10.5] as [number, number, number], size: [3.8, 3.8, 2.2] as [number, number, number] },
      { pos: [4.5, -2.8, -11.0] as [number, number, number], size: [3.2, 4.6, 2.6] as [number, number, number] },
      { pos: [-6.8, -3.6, 8.2] as [number, number, number], size: [2.5, 2.8, 2.2] as [number, number, number] },
    ],
    []
  );

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.92, 0]} receiveShadow={!isMobile}>
        <planeGeometry args={[90, 90]} />
        {isMobile ? (
          <meshStandardMaterial
            color="#0b121e"
            metalness={0.82}
            roughness={0.22}
          />
        ) : (
          <MeshReflectorMaterial
            blur={[320, 100]}
            resolution={512}
            mixBlur={0.9}
            mixStrength={timeOfDay > 0.45 ? 1.85 : 1.05}
            roughness={0.36}
            depthScale={0.9}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#0a1019"
            metalness={0.65}
            mirror={0.65}
          />
        )}
      </mesh>

      <gridHelper args={[64, isMobile ? 32 : 48, "#1f324b", "#101a28"]} position={[0, -4.89, 0]} />

      {blocks.map((b, i) => (
        <mesh key={i} position={b.pos}>
          <boxGeometry args={b.size} />
          <meshStandardMaterial
            color="#0f1724"
            roughness={0.72}
            metalness={0.28}
            transparent
            opacity={0.78}
          />
        </mesh>
      ))}

      <ArchitecturalOrbitalRings timeOfDay={timeOfDay} centerPos={ringCenter} />
      {!isMobile && <CityLightTrails timeOfDay={timeOfDay} />}
      <CelestialHorizonDisc timeOfDay={timeOfDay} />
    </group>
  );
}

/** Calm, centered mobile camera — zero scroll-hijacking, zero touch trapping */
function MobileHeroCamera({ floors }: { floors: number }) {
  const { camera } = useThree();
  const targetVec = useMemo(() => new THREE.Vector3(0, 0.3, 0), []);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const distScale = floors >= 15 ? 1.0 : 0.86;
    desiredPos.set(16.8 * distScale, 4.1 * distScale, 17.2 * distScale);
    camera.position.lerp(desiredPos, Math.min(1, delta * 4));
    camera.lookAt(targetVec);
  });

  return null;
}

/** Desktop scroll-choreographed + mouse-parallax cinematic camera spline */
function DesktopHeroCamera({ floors }: { floors: number }) {
  const { camera } = useThree();
  const scrollRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const userDragging = useRef(false);
  const targetPos = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const onScroll = () => {
      const h = Math.max(1, window.innerHeight);
      scrollRef.current = Math.max(0, Math.min(1, window.scrollY / h));
    };
    const onMove = (e: MouseEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  useFrame((_, delta) => {
    if (userDragging.current) return;
    const s = scrollRef.current;
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;
    const distScale = floors >= 15 ? 1.0 : 0.84;

    const angle = THREE.MathUtils.lerp(0.62, 1.48, s) + px * 0.14;
    const radius = THREE.MathUtils.lerp(21.4, 15.2, s) * distScale;
    const height = THREE.MathUtils.lerp(3.4, 8.6, s) * distScale - py * 0.6;

    targetPos.set(
      Math.cos(angle) * radius + 1.2,
      height,
      Math.sin(angle) * radius + 0.2
    );

    camera.position.lerp(targetPos, Math.min(1, delta * 3.2));
  });

  return (
    <OrbitControls
      enablePan={false}
      enableZoom={false}
      minPolarAngle={Math.PI * 0.22}
      maxPolarAngle={Math.PI * 0.51}
      target={[1.2, 0.35, 0.2]}
      enableDamping
      dampingFactor={0.05}
      onStart={() => {
        userDragging.current = true;
      }}
      onEnd={() => {
        setTimeout(() => {
          userDragging.current = false;
        }, 2500);
      }}
    />
  );
}

export function HeroCanvas({ projectSlug = "universiteti" }: { projectSlug?: string }) {
  const timeOfDay = useAppStore((s) => s.timeOfDay);
  const activeProject =
    PROJECTS.find((p) => p.slug === projectSlug) ?? PROJECTS[0];

  const containerRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobileOrTouch();
  const { inView } = useCanvasVisibility(containerRef, "150px 0px");

  const towerPos: [number, number, number] = isMobile ? [0, -0.2, 0] : [3.6, 0, -1.6];
  const ringCenter: [number, number, number] = isMobile
    ? [0, -4.84, 0]
    : [3.6, -4.84, -1.6];

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full isolate overflow-hidden z-0 ${
        isMobile ? "pointer-events-none touch-pan-y" : ""
      }`}
    >
      <Canvas
        frameloop={inView ? "always" : "never"}
        shadows={!isMobile}
        dpr={isMobile ? [1, 1.25] : [1, 1.75]}
        style={{
          pointerEvents: isMobile ? "none" : "auto",
          touchAction: isMobile ? "pan-y" : "none",
        }}
        camera={{
          position: isMobile ? [16.8, 4.1, 17.2] : [18.6, 3.4, 12.6],
          fov: isMobile ? 42 : 36,
          near: 0.1,
          far: 140,
        }}
        gl={{
          antialias: !isMobile,
          powerPreference: "high-performance",
        }}
      >
        <Suspense fallback={null}>
          <ArchitecturalLighting
            timeOfDay={timeOfDay}
            enableBloom={!isMobile}
            isMobile={isMobile}
          />

          {/* Dedicated warm gallery key + crisp cool architectural rim light for the hero facade */}
          <directionalLight
            position={[14, 9, 12]}
            intensity={timeOfDay > 0.72 ? 1.15 : 1.75}
            color="#ffe5be"
          />
          <pointLight
            position={[7.5, -2.8, 3.2]}
            intensity={3.4}
            distance={18}
            color="#D9B682"
          />
          <pointLight
            position={[1.0, 5.5, 6.5]}
            intensity={1.6}
            distance={18}
            color="#6bb8ff"
          />

          <group position={towerPos}>
            <HeroArchitecturalTower
              key={activeProject.slug}
              project={activeProject}
              timeOfDay={timeOfDay}
              autoRotateSpeed={isMobile ? 0.08 : 0.05}
            />
          </group>

          <CinematicUrbanStage
            timeOfDay={timeOfDay}
            isMobile={isMobile}
            ringCenter={ringCenter}
          />

          <Sparkles
            count={isMobile ? 20 : 65}
            scale={[20, 14, 20]}
            size={1.9}
            speed={0.32}
            opacity={timeOfDay > 0.35 ? 0.62 : 0.22}
            color="#D9B682"
          />

          {isMobile ? (
            <MobileHeroCamera floors={activeProject.floors} />
          ) : (
            <DesktopHeroCamera floors={activeProject.floors} />
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}
