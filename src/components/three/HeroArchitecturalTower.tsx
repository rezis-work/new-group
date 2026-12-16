"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { ProjectData } from "@/data/projects";

interface HeroArchitecturalTowerProps {
  project: ProjectData;
  timeOfDay: number;
  autoRotateSpeed?: number;
}

/**
 * Generates a high-detail procedural architectural interior window texture
 * showing realistic lit/unlit luxury apartments, warm ceiling coves, vertical mullions & drapes.
 */
function createInteriorWindowTextures(seedOffset: number) {
  if (typeof document === "undefined") {
    return { map: null, emissiveMap: null };
  }

  const w = 512;
  const h = 1024;

  const diffCanvas = document.createElement("canvas");
  diffCanvas.width = w;
  diffCanvas.height = h;
  const dctx = diffCanvas.getContext("2d")!;

  const emCanvas = document.createElement("canvas");
  emCanvas.width = w;
  emCanvas.height = h;
  const ectx = emCanvas.getContext("2d")!;

  // Dark architectural tinted glass base
  dctx.fillStyle = "#101a28";
  dctx.fillRect(0, 0, w, h);
  ectx.fillStyle = "#000000";
  ectx.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 20;
  const cellW = w / cols;
  const cellH = h / rows;

  const seeded = (n: number) => {
    const x = Math.sin(n * 91.7 + seedOffset * 37.3) * 43758.5453;
    return x - Math.floor(x);
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const rand = seeded(idx + 1);
      const x = c * cellW;
      const y = r * cellH;
      const padX = 5;
      const padY = 6;
      const rw = cellW - padX * 2;
      const rh = cellH - padY * 2;

      // Subtle glass sky reflection gradient on every pane
      const glassGrad = dctx.createLinearGradient(x, y, x, y + cellH);
      glassGrad.addColorStop(0, "#1d2f45");
      glassGrad.addColorStop(0.5, "#142133");
      glassGrad.addColorStop(1, "#0d1624");
      dctx.fillStyle = glassGrad;
      dctx.fillRect(x + padX, y + padY, rw, rh);

      // Lit luxury interior rooms (~58% lit with rich warm variation)
      if (rand > 0.42) {
        const warmth = seeded(idx * 3.1);
        const topColor =
          warmth > 0.65
            ? "#ffdfa6"
            : warmth > 0.3
              ? "#ffc878"
              : "#ffe8c2";
        const botColor =
          warmth > 0.65
            ? "#b57a3c"
            : warmth > 0.3
              ? "#8c5626"
              : "#7a5e42";

        const roomGrad = ectx.createLinearGradient(x, y + padY, x, y + padY + rh);
        roomGrad.addColorStop(0, topColor); // Bright ceiling cove strip
        roomGrad.addColorStop(0.28, topColor);
        roomGrad.addColorStop(1, botColor); // Warm shadowed floor

        const brightness = 0.45 + seeded(idx * 5.7) * 0.55;
        ectx.globalAlpha = brightness;
        ectx.fillStyle = roomGrad;
        ectx.fillRect(x + padX, y + padY, rw, rh);

        // Subtle interior curtain/furniture silhouettes
        ectx.fillStyle = "#1a120b";
        ectx.globalAlpha = 0.35;
        if (seeded(idx * 9.3) > 0.4) {
          ectx.fillRect(x + padX, y + padY, rw * 0.18, rh); // Left drape
        }
        if (seeded(idx * 11.7) > 0.5) {
          ectx.fillRect(x + padX + rw * 0.82, y + padY, rw * 0.18, rh); // Right drape
        }
        // Bright ceiling linear cove light bar
        ectx.globalAlpha = 0.95;
        ectx.fillStyle = "#fff4d6";
        ectx.fillRect(x + padX + 3, y + padY + 2, rw - 6, 3);
        ectx.globalAlpha = 1;

        dctx.fillStyle = "#4d3a27";
        dctx.globalAlpha = 0.45;
        dctx.fillRect(x + padX, y + padY, rw, rh);
        dctx.globalAlpha = 1;
      }

      // Crisp dark aluminum window mullions
      dctx.strokeStyle = "#080d14";
      dctx.lineWidth = 3;
      dctx.strokeRect(x + 2, y + 2, cellW - 4, cellH - 4);
    }
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

/** Custom GLSL Soft Volumetric Architectural Uplight Beams rising from plaza corners */
function VolumetricPlazaBeams({ timeOfDay }: { timeOfDay: number }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color("#D9B682") },
      uIntensity: { value: 0.25 },
    }),
    []
  );

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    const nightBoost = Math.max(0.08, timeOfDay * 0.34);
    matRef.current.uniforms.uIntensity.value =
      nightBoost * (0.92 + Math.sin(clock.elapsedTime * 1.4) * 0.08);
  });

  const positions: [number, number, number][] = [
    [-3.4, 3.6, 2.7],
    [3.4, 3.6, 2.7],
    [-3.4, 3.6, -2.7],
    [3.4, 3.6, -2.7],
  ];

  return (
    <group>
      {positions.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.95, 0.14, 7.2, 20, 1, true]} />
          <shaderMaterial
            ref={idx === 0 ? matRef : undefined}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            uniforms={uniforms}
            vertexShader={`
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              uniform vec3 uColor;
              uniform float uIntensity;
              varying vec2 vUv;
              void main() {
                float fadeY = pow(1.0 - vUv.y, 1.8) * smoothstep(0.0, 0.12, vUv.y);
                gl_FragColor = vec4(uColor, fadeY * uIntensity);
              }
            `}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Animated Panoramic Glass Elevator gliding smoothly inside the central atrium spine */
function PanoramicElevatorPod({
  minY,
  maxY,
  zPos,
}: {
  minY: number;
  maxY: number;
  zPos: number;
}) {
  const podRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!podRef.current) return;
    // Smooth eased elevator motion pausing gracefully at lobby & sky-deck
    const wave = (Math.sin(clock.elapsedTime * 0.42 - Math.PI / 2) + 1) * 0.5;
    const eased = wave * wave * (3 - 2 * wave);
    podRef.current.position.y = THREE.MathUtils.lerp(minY, maxY, eased);
  });

  return (
    <group ref={podRef} position={[0.02, minY, zPos]}>
      <mesh>
        <boxGeometry args={[0.38, 0.46, 0.34]} />
        <meshStandardMaterial
          color="#fff1d6"
          emissive="#ffca7a"
          emissiveIntensity={2.8}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[0.42, 0.04, 0.38]} />
        <meshStandardMaterial color="#D9B682" roughness={0.25} metalness={0.85} />
      </mesh>
      <mesh position={[0, -0.25, 0]}>
        <boxGeometry args={[0.42, 0.04, 0.38]} />
        <meshStandardMaterial color="#D9B682" roughness={0.25} metalness={0.85} />
      </mesh>
    </group>
  );
}

/** Sculpted Architectural Cypress/Olive Courtyard Tree */
function ArchitecturalTree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.055, 0.56, 8]} />
        <meshStandardMaterial color="#3c2e24" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <dodecahedronGeometry args={[0.32, 1]} />
        <meshStandardMaterial color="#214f3b" roughness={0.85} />
      </mesh>
      <mesh position={[0.14, 0.9, 0.08]} castShadow>
        <dodecahedronGeometry args={[0.2, 1]} />
        <meshStandardMaterial color="#2c634a" roughness={0.85} />
      </mesh>
    </group>
  );
}

export function HeroArchitecturalTower({
  project,
  timeOfDay,
  autoRotateSpeed = 0.055,
}: HeroArchitecturalTowerProps) {
  const rootRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const entranceStartRef = useRef<number | null>(null);

  const textures = useMemo(
    () => createInteriorWindowTextures(project.slug.length * 13 + project.floors),
    [project.slug, project.floors]
  );

  useFrame(({ clock }, delta) => {
    if (rootRef.current) {
      if (entranceStartRef.current === null) {
        entranceStartRef.current = clock.elapsedTime;
      }
      const elapsed = clock.elapsedTime - entranceStartRef.current;
      const p = Math.min(1, elapsed / 1.15);
      const eased = 1 - Math.pow(1 - p, 4);

      rootRef.current.scale.y = THREE.MathUtils.lerp(0.84, 1.0, eased);
      rootRef.current.rotation.y += delta * autoRotateSpeed;
    }
    if (beaconRef.current) {
      const mat = beaconRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.6 + Math.sin(clock.elapsedTime * 3.8) * 1.4;
    }
  });

  // Hero visual proportions scaled dynamically by selected showcase tower
  const isFlagshipUniv = project.slug === "universiteti";
  const isPaliashvili = project.slug === "paliashvili";
  const isNutsubidze = project.slug === "nucubidze4";
  const isVazisubani = project.slug === "vazisubani";

  const floors = project.floors;
  const floorH = isFlagshipUniv ? 0.42 : 0.56;
  const podiumH = 1.18;
  const towerH = podiumH + (floors - 1) * floorH;
  const windowEmissiveIntensity = THREE.MathUtils.lerp(0.45, 2.15, timeOfDay);
  const ledStripGlow = THREE.MathUtils.lerp(0.65, 2.35, timeOfDay);

  const primaryWidth = isNutsubidze ? 4.8 : isFlagshipUniv ? 4.35 : 3.7;
  const primaryDepth = isNutsubidze ? 2.45 : 2.75;

  return (
    <group ref={rootRef} position={[0, -4.9, 0]}>
      {/* ================= GRAND ARCHITECTURAL ARRIVAL PLAZA ================= */}
      {/* Multi-tiered Travertine & Obsidian Stepped Plinth */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[primaryWidth + 4.4, 0.16, primaryDepth + 4.2]} />
        <meshStandardMaterial color="#101824" roughness={0.48} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.22, 0]} receiveShadow>
        <boxGeometry args={[primaryWidth + 3.2, 0.14, primaryDepth + 3.0]} />
        <meshStandardMaterial color="#182232" roughness={0.42} metalness={0.38} />
      </mesh>
      {/* Illuminated Perimeter Step Gold Light Line */}
      <mesh position={[0, 0.165, 0]}>
        <boxGeometry args={[primaryWidth + 4.44, 0.025, primaryDepth + 4.24]} />
        <meshStandardMaterial
          color="#D9B682"
          emissive="#D9B682"
          emissiveIntensity={ledStripGlow * 0.75}
          toneMapped={false}
        />
      </mesh>
      {/* Front Reflecting Pool Water Strip */}
      <mesh position={[0, 0.3, primaryDepth / 2 + 1.05]}>
        <boxGeometry args={[primaryWidth + 1.2, 0.03, 0.75]} />
        <meshPhysicalMaterial
          color="#0e3a66"
          emissive="#1e6bb8"
          emissiveIntensity={0.35 + timeOfDay * 0.65}
          roughness={0.06}
          metalness={0.85}
          clearcoat={1}
        />
      </mesh>

      {/* Landscaped Arrival Trees */}
      <ArchitecturalTree position={[-primaryWidth / 2 - 1.35, 0.28, primaryDepth / 2 + 0.9]} scale={1.15} />
      <ArchitecturalTree position={[primaryWidth / 2 + 1.35, 0.28, primaryDepth / 2 + 0.9]} scale={1.15} />
      <ArchitecturalTree position={[-primaryWidth / 2 - 1.45, 0.28, -primaryDepth / 2 - 0.8]} scale={1.05} />
      <ArchitecturalTree position={[primaryWidth / 2 + 1.45, 0.28, -primaryDepth / 2 - 0.8]} scale={1.05} />

      {/* ================= DOUBLE-HEIGHT GRAND LOBBY PODIUM ================= */}
      <group position={[0, 0.28 + podiumH / 2, 0]}>
        {/* Recessed Warm Glowing Double-Height Lobby Curtain Wall */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[primaryWidth - 0.1, podiumH, primaryDepth - 0.1]} />
          <meshPhysicalMaterial
            color="#1f2836"
            roughness={0.12}
            metalness={0.55}
            emissive="#ffd089"
            emissiveIntensity={0.75 + timeOfDay * 1.45}
          />
        </mesh>

        {/* Sculpted Cantilevered Porte-Cochere Arrival Canopy */}
        <mesh position={[0, podiumH / 2 - 0.06, 0.38]} castShadow receiveShadow>
          <boxGeometry args={[primaryWidth + 0.85, 0.16, primaryDepth + 1.15]} />
          <meshStandardMaterial color="#dfd9ce" roughness={0.38} metalness={0.18} />
        </mesh>
        {/* Warm Recessed Canopy Soffit LED Strip */}
        <mesh position={[0, podiumH / 2 - 0.15, primaryDepth / 2 + 0.86]}>
          <boxGeometry args={[primaryWidth + 0.55, 0.03, 0.08]} />
          <meshStandardMaterial
            color="#ffe5b8"
            emissive="#ffca7a"
            emissiveIntensity={ledStripGlow}
            toneMapped={false}
          />
        </mesh>

        {/* Brushed Champagne Architectural Colonnade Columns */}
        {[-0.45, -0.18, 0.18, 0.45].map((ratio, idx) => (
          <group key={idx}>
            <mesh position={[primaryWidth * ratio, 0, primaryDepth / 2 + 0.32]} castShadow>
              <boxGeometry args={[0.14, podiumH, 0.16]} />
              <meshStandardMaterial color="#d9cfc0" roughness={0.36} metalness={0.25} />
            </mesh>
            <mesh position={[primaryWidth * ratio, 0, -(primaryDepth / 2 + 0.16)]} castShadow>
              <boxGeometry args={[0.14, podiumH, 0.16]} />
              <meshStandardMaterial color="#2a3444" roughness={0.4} metalness={0.5} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================= TOWER BODY (HIGH-DETAIL SHOWPIECE SCULPTURE) ================= */}
      {/* 1. FLAGSHIP NEW GROUP UNIVERSITY: Sculptural 3-Wing Copper / Obsidian / Travertine Skyscraper */}
      {isFlagshipUniv && (
        <group position={[0, 0.28 + podiumH, 0]}>
          {/* === LEFT WING: Lower White Cantilevered Podium (4F) + Upper Brushed Copper Fin Cage (15F) === */}
          <group position={[-1.42, 0, 0.14]}>
            {/* Lower 4 Floors Glass + Ivory Ribbons */}
            <mesh position={[0, floorH * 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.52, floorH * 4, primaryDepth * 0.94]} />
              <meshPhysicalMaterial
                map={textures.map}
                emissiveMap={textures.emissiveMap}
                emissive="#ffd28a"
                emissiveIntensity={windowEmissiveIntensity}
                roughness={0.14}
                metalness={0.72}
                clearcoat={0.7}
              />
            </mesh>
            {[1, 2, 3, 4].map((f) => (
              <group key={f} position={[0, f * floorH, 0.1]}>
                <mesh castShadow>
                  <boxGeometry args={[1.82, 0.1, primaryDepth + 0.34]} />
                  <meshStandardMaterial color="#ebe7df" roughness={0.38} metalness={0.12} />
                </mesh>
                <mesh position={[0, -0.06, primaryDepth / 2 + 0.15]}>
                  <boxGeometry args={[1.72, 0.02, 0.03]} />
                  <meshStandardMaterial
                    color="#ffd99e"
                    emissive="#ffca7a"
                    emissiveIntensity={ledStripGlow * 0.65}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            ))}

            {/* Upper 15 Floors: Iconic Cantilevered Brushed Copper Perforated Architectural Volume */}
            <group position={[-0.08, floorH * 4 + floorH * 7.5, 0.14]}>
              {/* Lit Architectural Curtain Wall behind Copper Fins */}
              <mesh castShadow receiveShadow>
                <boxGeometry args={[1.56, floorH * 15, primaryDepth * 0.98]} />
                <meshPhysicalMaterial
                  map={textures.map}
                  emissiveMap={textures.emissiveMap}
                  emissive="#ffd088"
                  emissiveIntensity={windowEmissiveIntensity * 1.08}
                  roughness={0.14}
                  metalness={0.72}
                  clearcoat={0.75}
                />
              </mesh>
              {/* Sculpted Outer Copper Architectural Box Frame */}
              <mesh position={[-0.82, 0, 0]} castShadow>
                <boxGeometry args={[0.1, floorH * 15 + 0.12, primaryDepth + 0.12]} />
                <meshStandardMaterial color="#8d5336" roughness={0.34} metalness={0.62} />
              </mesh>
              <mesh position={[0.82, 0, 0]} castShadow>
                <boxGeometry args={[0.08, floorH * 15 + 0.12, primaryDepth + 0.12]} />
                <meshStandardMaterial color="#6e3f28" roughness={0.38} metalness={0.58} />
              </mesh>
              {/* Dense Brushed Copper Vertical Fin Screen (Front & Back) catching golden sunlight */}
              {Array.from({ length: 9 }, (_, i) => -0.72 + i * 0.18).map((fx, idx) => (
                <group key={idx}>
                  <mesh position={[fx, 0, primaryDepth / 2 + 0.04]} castShadow>
                    <boxGeometry args={[0.045, floorH * 15, 0.11]} />
                    <meshStandardMaterial
                      color={idx % 2 === 0 ? "#c27a52" : "#9c5c3b"}
                      roughness={0.3}
                      metalness={0.68}
                    />
                  </mesh>
                  <mesh position={[fx, 0, -(primaryDepth / 2 + 0.04)]} castShadow>
                    <boxGeometry args={[0.045, floorH * 15, 0.11]} />
                    <meshStandardMaterial color="#8c4f31" roughness={0.35} metalness={0.62} />
                  </mesh>
                </group>
              ))}
              {/* Horizontal Copper Mullion Bands every 2 floors */}
              {Array.from({ length: 8 }, (_, i) => -floorH * 7 + i * floorH * 2).map((fy, i) => (
                <mesh key={i} position={[0, fy, 0]}>
                  <boxGeometry args={[1.68, 0.075, primaryDepth + 0.16]} />
                  <meshStandardMaterial color="#a66442" roughness={0.36} metalness={0.6} />
                </mesh>
              ))}
            </group>
          </group>

          {/* === CENTER MONOLITH SPINE: Smoked Obsidian Atrium + Live Panoramic Glass Elevator + Vertical Light Blade === */}
          <group position={[0.04, (floorH * 19) / 2, 0.28]}>
            {/* Left & Right Obsidian Anthracite Structural Blades */}
            <mesh position={[-0.36, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.42, floorH * 19 + 0.45, primaryDepth * 1.06]} />
              <meshStandardMaterial color="#1f2732" roughness={0.38} metalness={0.55} />
            </mesh>
            <mesh position={[0.36, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.42, floorH * 19 + 0.45, primaryDepth * 1.06]} />
              <meshStandardMaterial color="#1f2732" roughness={0.38} metalness={0.55} />
            </mesh>
            {/* Central Recessed Panoramic Smoked Glass Shaft */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.46, floorH * 19 + 0.2, primaryDepth * 0.96]} />
              <meshPhysicalMaterial
                color="#0d1724"
                roughness={0.08}
                metalness={0.85}
                transparent
                opacity={0.48}
                clearcoat={1}
              />
            </mesh>
            {/* Signature Vertical Champagne Gold Architectural Light Blades flanking the Atrium */}
            <mesh position={[-0.22, 0, primaryDepth * 0.54]}>
              <boxGeometry args={[0.025, floorH * 19 + 0.3, 0.03]} />
              <meshStandardMaterial
                color="#D9B682"
                emissive="#D9B682"
                emissiveIntensity={ledStripGlow}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0.22, 0, primaryDepth * 0.54]}>
              <boxGeometry args={[0.025, floorH * 19 + 0.3, 0.03]} />
              <meshStandardMaterial
                color="#D9B682"
                emissive="#D9B682"
                emissiveIntensity={ledStripGlow}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Animated Glowing Panoramic Glass Elevator gliding inside Central Spine */}
          <PanoramicElevatorPod minY={0.4} maxY={floorH * 18.2} zPos={primaryDepth * 0.48 + 0.2} />

          {/* === RIGHT WING: Sculpted Ivory-Travertine Ribbon Balconies + Double-Height Sky Gardens === */}
          <group position={[1.45, 0, -0.06]}>
            {/* Recessed High-Detail Lit Curtain Wall */}
            <mesh position={[0, (floorH * 18.5) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.5, floorH * 18.5, primaryDepth * 0.9]} />
              <meshPhysicalMaterial
                map={textures.map}
                emissiveMap={textures.emissiveMap}
                emissive="#ffd594"
                emissiveIntensity={windowEmissiveIntensity}
                roughness={0.14}
                metalness={0.7}
                clearcoat={0.7}
              />
            </mesh>

            {/* Cantilevered Ivory-Travertine Balcony Slabs + Linear Warm LED Cove Strips */}
            {Array.from({ length: 19 }, (_, idx) => {
              const f = idx + 1;
              const isSkyGarden = f === 10 || f === 16;
              const stepBack = f >= 17 ? 0.88 : 1.0;
              return (
                <group key={f} position={[0.06, f * floorH, 0.04]}>
                  <mesh castShadow receiveShadow>
                    <boxGeometry
                      args={[1.82 * stepBack, 0.095, (primaryDepth + 0.34) * stepBack]}
                    />
                    <meshStandardMaterial color="#ece8e0" roughness={0.36} metalness={0.14} />
                  </mesh>
                  {/* Frameless Smoked Glass Balustrade */}
                  <mesh position={[0, 0.14, ((primaryDepth + 0.32) * stepBack) / 2]}>
                    <boxGeometry args={[1.78 * stepBack, 0.2, 0.025]} />
                    <meshPhysicalMaterial
                      color="#93c5fd"
                      transparent
                      opacity={0.28}
                      roughness={0.08}
                    />
                  </mesh>
                  {/* Warm Champagne Linear LED Under-Slab Cove Strip */}
                  {f % 2 === 0 && (
                    <mesh position={[0, -0.055, ((primaryDepth + 0.3) * stepBack) / 2]}>
                      <boxGeometry args={[1.72 * stepBack, 0.018, 0.03]} />
                      <meshStandardMaterial
                        color="#ffe4b5"
                        emissive="#ffca7a"
                        emissiveIntensity={ledStripGlow * 0.72}
                        toneMapped={false}
                      />
                    </mesh>
                  )}
                  {/* Lush Illuminated Sky-Garden Trees recessed on Floors 10 & 16! */}
                  {isSkyGarden && (
                    <group position={[0.45, 0.05, primaryDepth * 0.36]}>
                      <ArchitecturalTree position={[0, 0, 0]} scale={0.55} />
                      <ArchitecturalTree position={[-0.55, 0, 0.05]} scale={0.45} />
                    </group>
                  )}
                </group>
              );
            })}
          </group>
        </group>
      )}

      {/* 2. PALIASHVILI / NUTSUBIDZE / VAZISUBANI ELEVATED HERO SHOWPIECES */}
      {!isFlagshipUniv && (
        <group position={[0, 0.28 + podiumH, 0]}>
          {/* Main High-Detail Lit Architectural Curtain Wall */}
          <mesh position={[0, ((floors - 1) * floorH) / 2, 0]} castShadow receiveShadow>
            <boxGeometry
              args={[primaryWidth - 0.18, (floors - 1) * floorH, primaryDepth - 0.22]}
            />
            <meshPhysicalMaterial
              map={textures.map}
              emissiveMap={textures.emissiveMap}
              emissive="#ffd28c"
              emissiveIntensity={windowEmissiveIntensity}
              roughness={0.14}
              metalness={0.7}
              clearcoat={0.7}
            />
          </mesh>

          {/* Floor Slabs + Warm Soffit LED Strips */}
          {Array.from({ length: floors - 1 }, (_, i) => i + 1).map((f) => (
            <group key={f} position={[0, f * floorH, 0]}>
              <mesh castShadow receiveShadow>
                <boxGeometry
                  args={[primaryWidth + 0.28, 0.1, primaryDepth + 0.34]}
                />
                <meshStandardMaterial
                  color={
                    isPaliashvili
                      ? "#4a433d"
                      : isNutsubidze
                        ? "#d2cec5"
                        : "#e2e6df"
                  }
                  roughness={0.42}
                  metalness={isPaliashvili ? 0.45 : 0.15}
                />
              </mesh>
              <mesh position={[0, -0.06, primaryDepth / 2 + 0.16]}>
                <boxGeometry args={[primaryWidth + 0.1, 0.02, 0.03]} />
                <meshStandardMaterial
                  color="#ffe4b5"
                  emissive="#ffca7a"
                  emissiveIntensity={ledStripGlow * 0.7}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}

          {/* Signature Hero Facade Architecture per Selected Tower */}
          {isPaliashvili && (
            <>
              {/* Projecting Dark Bronze 3D Grid Cage */}
              <group position={[-0.52, ((floors - 3) * floorH) / 2, primaryDepth / 2 + 0.22]}>
                {[-0.84, -0.28, 0.28, 0.84].map((x, idx) => (
                  <mesh key={idx} position={[x, 0, 0]} castShadow>
                    <boxGeometry args={[0.11, (floors - 3) * floorH, 0.4]} />
                    <meshStandardMaterial color="#6e5645" roughness={0.34} metalness={0.58} />
                  </mesh>
                ))}
              </group>
              {/* Tall Fluted Travertine Twin Frame */}
              <group position={[0.92, ((floors - 2) * floorH) / 2, primaryDepth / 2 + 0.18]}>
                {[-0.48, 0, 0.48].map((x, idx) => (
                  <mesh key={idx} position={[x, 0, 0]} castShadow>
                    <boxGeometry args={[0.14, (floors - 2) * floorH, 0.34]} />
                    <meshStandardMaterial color="#d4cfc4" roughness={0.48} />
                  </mesh>
                ))}
              </group>
            </>
          )}

          {isNutsubidze &&
            Array.from({ length: 11 }, (_, i) => -primaryWidth / 2 + i * (primaryWidth / 10)).map(
              (x, idx) => (
                <group key={idx} position={[x, ((floors - 1) * floorH) / 2, primaryDepth / 2 + 0.1]}>
                  <mesh castShadow>
                    <boxGeometry args={[0.11, (floors - 1) * floorH, 0.3]} />
                    <meshStandardMaterial color="#d6d2c9" roughness={0.55} />
                  </mesh>
                  {idx < 10 && (
                    <mesh position={[0.11, 0, -0.05]}>
                      <boxGeometry args={[0.06, (floors - 1) * floorH, 0.24]} />
                      <meshStandardMaterial color="#b37e47" roughness={0.5} />
                    </mesh>
                  )}
                </group>
              )
            )}

          {isVazisubani &&
            [-0.55, 0.65].map((lx, idx) => (
              <group key={idx} position={[lx, ((floors - 1) * floorH) / 2, primaryDepth / 2 + 0.2]}>
                {[-0.16, -0.08, 0, 0.08, 0.16].map((s, si) => (
                  <mesh key={si} position={[s, 0, 0]} castShadow>
                    <boxGeometry args={[0.036, (floors - 1) * floorH, 0.09]} />
                    <meshStandardMaterial color="#cf9159" roughness={0.48} />
                  </mesh>
                ))}
              </group>
            ))}
        </group>
      )}

      {/* ================= DRAMATIC FLOATING SKY-PENTHOUSE CROWN ================= */}
      <group position={[0, 0.28 + towerH, 0]}>
        {/* Glass Sky-Lounge Penthouse Pavilion */}
        <mesh position={[0, 0.36, 0]} castShadow>
          <boxGeometry args={[primaryWidth * 0.62, 0.68, primaryDepth * 0.62]} />
          <meshPhysicalMaterial
            color="#1c2738"
            emissive="#ffd28c"
            emissiveIntensity={0.7 + timeOfDay * 1.4}
            roughness={0.1}
            metalness={0.65}
          />
        </mesh>

        {/* Floating Cantilevered Architectural Halo Roof Canopy */}
        <mesh position={[0, 0.78, 0]} castShadow>
          <boxGeometry args={[primaryWidth * 0.88, 0.11, primaryDepth * 0.88]} />
          <meshStandardMaterial color="#202835" roughness={0.35} metalness={0.65} />
        </mesh>
        {/* Glowing Champagne Crown Perimeter Halo */}
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[primaryWidth * 0.9, 0.04, primaryDepth * 0.9]} />
          <meshStandardMaterial
            color="#D9B682"
            emissive="#D9B682"
            emissiveIntensity={1.6 + timeOfDay * 1.8}
            toneMapped={false}
          />
        </mesh>

        {/* Rooftop Sky-Garden Planter Trees */}
        <ArchitecturalTree position={[-primaryWidth * 0.34, 0.02, primaryDepth * 0.28]} scale={0.6} />
        <ArchitecturalTree position={[primaryWidth * 0.34, 0.02, primaryDepth * 0.28]} scale={0.6} />

        {/* Architectural Spire & Blinking Aviation Beacon */}
        <mesh position={[0, 1.35, 0]}>
          <cylinderGeometry args={[0.012, 0.03, 1.0, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh ref={beaconRef} position={[0, 1.88, 0]}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshStandardMaterial
            color="#ff4757"
            emissive="#ff4757"
            emissiveIntensity={2.5}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Soft Volumetric Architectural Plaza Uplight Shafts */}
      <VolumetricPlazaBeams timeOfDay={timeOfDay} />
    </group>
  );
}
