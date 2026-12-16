"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { Environment, Lightformer } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";

interface ArchitecturalLightingProps {
  /** 0 = Morning Mist, 0.5 = Golden Hour, 1 = Tbilisi Night */
  timeOfDay: number;
  enableBloom?: boolean;
  isMobile?: boolean;
}

export function ArchitecturalLighting({
  timeOfDay,
  enableBloom = true,
  isMobile = false,
}: ArchitecturalLightingProps) {
  const lighting = useMemo(() => {
    const t = Math.max(0, Math.min(1, timeOfDay));

    // Interpolate background / fog color
    const morningBg = new THREE.Color("#142235");
    const goldenBg = new THREE.Color("#161522");
    const nightBg = new THREE.Color("#060A11");

    const bg = new THREE.Color();
    if (t < 0.5) {
      bg.lerpColors(morningBg, goldenBg, t * 2);
    } else {
      bg.lerpColors(goldenBg, nightBg, (t - 0.5) * 2);
    }

    // Sun angle & color
    const angle = THREE.MathUtils.lerp(0.65, 2.55, t);
    const elevation = Math.sin(Math.max(0.18, 1 - t * 0.85) * Math.PI * 0.5);
    const sunPos: [number, number, number] = [
      Math.cos(angle) * 26,
      Math.max(5, elevation * 22),
      Math.sin(angle) * 22,
    ];

    const morningSun = new THREE.Color("#FFF4E4");
    const goldenSun = new THREE.Color("#FFAE63");
    const moonLight = new THREE.Color("#5E8AE8");

    const sunColor = new THREE.Color();
    if (t < 0.55) {
      sunColor.lerpColors(morningSun, goldenSun, t / 0.55);
    } else {
      sunColor.lerpColors(goldenSun, moonLight, (t - 0.55) / 0.45);
    }

    const sunIntensity =
      t < 0.55
        ? THREE.MathUtils.lerp(2.4, 2.8, t / 0.55)
        : THREE.MathUtils.lerp(2.8, 0.9, (t - 0.55) / 0.45);

    const ambientIntensity = THREE.MathUtils.lerp(0.75, 0.28, t);
    const rimIntensity = THREE.MathUtils.lerp(0.45, 1.35, t);
    const bloomIntensity = THREE.MathUtils.lerp(0.28, 0.85, t);

    return {
      bgHex: `#${bg.getHexString()}`,
      sunPos,
      sunColorHex: `#${sunColor.getHexString()}`,
      sunIntensity,
      ambientIntensity,
      rimIntensity,
      bloomIntensity,
    };
  }, [timeOfDay]);

  return (
    <>
      <color attach="background" args={[lighting.bgHex]} />
      <fog attach="fog" args={[lighting.bgHex, 24, 72]} />

      <ambientLight intensity={lighting.ambientIntensity} color="#b7cbe6" />

      <hemisphereLight
        args={[
          timeOfDay > 0.7 ? "#203860" : "#89b4e8",
          "#0d1117",
          timeOfDay > 0.7 ? 0.5 : 0.8,
        ]}
      />

      {/* Primary Key Sun / Moon Light */}
      <directionalLight
        position={lighting.sunPos}
        intensity={lighting.sunIntensity}
        color={lighting.sunColorHex}
        castShadow={!isMobile}
        shadow-mapSize-width={isMobile ? 512 : 1024}
        shadow-mapSize-height={isMobile ? 512 : 1024}
        shadow-camera-far={65}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={24}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0004}
      />

      {/* Cerulean architectural rim light */}
      <directionalLight
        position={[-18, 12, -16]}
        intensity={lighting.rimIntensity}
        color="#2A8CE6"
      />

      {/* Warm plaza bounce uplight */}
      <pointLight
        position={[0, 1.5, 4.5]}
        intensity={timeOfDay > 0.4 ? 4.5 : 1.2}
        distance={16}
        decay={2}
        color="#ffbe76"
      />

      {/* Procedural studio HDR reflections (no external network HDRI needed) */}
      <Environment resolution={isMobile ? 64 : 128} frames={1}>
        <Lightformer
          form="rect"
          intensity={timeOfDay > 0.65 ? 1.1 : 2.2}
          color={timeOfDay > 0.65 ? "#4a78b8" : "#ffe6c7"}
          scale={[24, 6, 1]}
          position={[0, 12, -12]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.4}
          color="#d9b682"
          scale={12}
          position={[14, 8, 10]}
          target={[0, 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.0}
          color="#2A8CE6"
          scale={[18, 4, 1]}
          position={[-14, 5, 6]}
          target={[0, 2, 0]}
        />
      </Environment>

      {enableBloom && !isMobile && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.92}
            luminanceSmoothing={0.25}
            intensity={lighting.bloomIntensity}
          />
        </EffectComposer>
      )}
    </>
  );
}
