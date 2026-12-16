"use client";

import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { ProjectData, ApartmentUnit } from "@/data/projects";

export interface FloorSummary {
  floor: number;
  total: number;
  available: number;
  reserved: number;
  sold: number;
  minPriceUsd: number;
  minAreaSqm: number;
  maxAreaSqm: number;
}

interface ProceduralTowerProps {
  project: ProjectData;
  inventory?: ApartmentUnit[];
  timeOfDay: number;
  xrayMode?: boolean;
  interactiveFloors?: boolean;
  hoveredFloor?: number | null;
  selectedFloor?: number | null;
  onHoverFloor?: (floor: number | null) => void;
  onSelectFloor?: (floor: number) => void;
  autoRotateSpeed?: number;
  compact?: boolean;
  /** Play kinetic floor-by-floor architectural assembly animation on mount */
  kineticReveal?: boolean;
}

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Custom GLSL Holographic Architectural Scan-Wave sweeping smoothly up the building */
function ArchitecturalScanWave({
  width,
  depth,
  totalHeight,
  active,
  colorHex,
}: {
  width: number;
  depth: number;
  totalHeight: number;
  active: boolean;
  colorHex: string;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame(({ clock }, delta) => {
    if (!meshRef.current || !matRef.current) return;
    const t = clock.elapsedTime;
    matRef.current.uniforms.uTime.value = t;
    matRef.current.uniforms.uColor.value.set(colorHex);

    // Sweep continuously when X-Ray is on, or run an entrance sweep for first 3.5s
    const entranceActive = t < 3.6;
    const shouldShow = active || entranceActive;
    const targetOpacity = shouldShow ? (active ? 0.65 : Math.max(0, 1 - t / 3.6) * 0.75) : 0;

    matRef.current.uniforms.uOpacity.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uOpacity.value,
      targetOpacity,
      Math.min(1, delta * 5)
    );

    const cycle = active ? (t * 0.28) % 1 : Math.min(1, t / 2.6);
    meshRef.current.position.y = cycle * (totalHeight + 0.6);
    meshRef.current.visible = matRef.current.uniforms.uOpacity.value > 0.015;
  });

  return (
    <mesh ref={meshRef} position={[0, 0, 0]}>
      <boxGeometry args={[width + 1.35, 0.22, depth + 1.35]} />
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vNormal;
          void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormal;
          void main() {
            float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
            float beam = pow(max(0.0, edge), 2.2);
            float grid = 0.75 + 0.25 * sin(vUv.x * 48.0 + uTime * 4.0);
            gl_FragColor = vec4(uColor * 1.9 * grid, beam * uOpacity);
          }
        `}
      />
    </mesh>
  );
}

interface BespokeFloorProps {
  slug: string;
  floor: number;
  floorIndex: number;
  totalFloors: number;
  yPos: number;
  floorHeight: number;
  width: number;
  depth: number;
  timeOfDay: number;
  xrayMode: boolean;
  interactive: boolean;
  isHovered: boolean;
  isSelected: boolean;
  isAboveSelected: boolean;
  availableCount: number;
  totalCount: number;
  kineticReveal: boolean;
  onHover: (floor: number | null) => void;
  onSelect: (floor: number) => void;
}

function BespokeFloorSlice({
  slug,
  floor,
  floorIndex,
  totalFloors,
  yPos,
  floorHeight,
  width,
  depth,
  timeOfDay,
  xrayMode,
  interactive,
  isHovered,
  isSelected,
  isAboveSelected,
  availableCount,
  totalCount,
  kineticReveal,
  onHover,
  onSelect,
}: BespokeFloorProps) {
  const groupRef = useRef<THREE.Group>(null);
  const startTimeRef = useRef<number | null>(null);

  const hasAvailable = availableCount > 0;
  const availRatio = totalCount > 0 ? availableCount / totalCount : 0;

  // Dynamic dusk/night window warm interior lighting
  const windowGlow = useMemo(() => {
    const nightAmt = Math.max(0, (timeOfDay - 0.28) / 0.72);
    const lit = seeded(floor * 19.3 + slug.length * 7) > 0.2;
    const warm = seeded(floor * 11.1) > 0.32 ? "#FFCA7A" : "#FFE7BA";
    return {
      intensity: lit ? nightAmt * (0.95 + seeded(floor * 5.7) * 1.25) : nightAmt * 0.22,
      color: warm,
    };
  }, [floor, slug, timeOfDay]);

  // Kinetic floor-by-floor rise-in + smooth hover/explode physics
  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return;
    if (startTimeRef.current === null) {
      startTimeRef.current = clock.elapsedTime;
    }
    const elapsed = clock.elapsedTime - startTimeRef.current;

    let revealOffset = 0;
    let revealScale = 1;
    if (kineticReveal) {
      const delay = floorIndex * 0.032;
      const p = Math.max(0, Math.min(1, (elapsed - delay) / 0.55));
      const eased = 1 - Math.pow(1 - p, 4);
      revealOffset = (1 - eased) * -1.4;
      revealScale = 0.88 + 0.12 * eased;
    }

    const targetY = (isAboveSelected ? yPos + 5.8 : yPos) + revealOffset;
    const targetScale = (isHovered ? 1.032 : 1.0) * revealScale;

    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetY,
      Math.min(1, delta * 9)
    );
    groupRef.current.scale.x = THREE.MathUtils.lerp(
      groupRef.current.scale.x,
      targetScale,
      Math.min(1, delta * 10)
    );
    groupRef.current.scale.z = THREE.MathUtils.lerp(
      groupRef.current.scale.z,
      targetScale,
      Math.min(1, delta * 10)
    );
    groupRef.current.visible = !isAboveSelected || groupRef.current.position.y < yPos + 5.0;
  });

  const glassColor = xrayMode
    ? hasAvailable
      ? "#104c42"
      : "#111827"
    : "#162436";

  const glassEmissive =
    isHovered || isSelected
      ? hasAvailable
        ? "#22C58B"
        : "#2A8CE6"
      : xrayMode
        ? hasAvailable
          ? "#22C58B"
          : "#090f1a"
        : windowGlow.color;

  const glassEmissiveIntensity =
    isHovered || isSelected
      ? 1.7
      : xrayMode
        ? hasAvailable
          ? 0.75 + availRatio * 1.1
          : 0.04
        : windowGlow.intensity;

  const hoverRingColor = hasAvailable ? "#D9B682" : "#2A8CE6";

  const pointerHandlers = {
    onPointerOver: (e: { stopPropagation: () => void }) => {
      if (!interactive) return;
      e.stopPropagation();
      onHover(floor);
      document.body.style.cursor = "pointer";
    },
    onPointerOut: (e: { stopPropagation: () => void }) => {
      if (!interactive) return;
      e.stopPropagation();
      onHover(null);
      document.body.style.cursor = "auto";
    },
    onClick: (e: { stopPropagation: () => void }) => {
      if (!interactive) return;
      e.stopPropagation();
      onSelect(floor);
    },
  };

  // =========================================================================
  // 1. NEW GROUP UNIVERSITY (universiteti.png)
  //    3-wing interlocking 20F landmark:
  //    - Left: Warm copper/terracotta cantilevered grid (F6-20) over white lower balconies (F2-5)
  //    - Center: Matte charcoal-anthracite vertical monolith spine
  //    - Right: Crisp white horizontal ribbon balconies
  // =========================================================================
  if (slug === "universiteti") {
    const isCopperWing = floor >= 6;
    const isTopSetback = floor >= totalFloors - 1;
    const leftW = 1.48;
    const midW = 1.12;
    const rightW = 1.42;
    const fh = floorHeight;

    return (
      <group ref={groupRef} position={[0, yPos, 0]} {...pointerHandlers}>
        {/* LEFT WING */}
        <group position={[-1.28, 0, isCopperWing ? 0.14 : 0.04]}>
          {/* Interior glowing window core */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[leftW - 0.1, fh - 0.04, depth * 0.96]} />
            <meshPhysicalMaterial
              color={glassColor}
              roughness={0.14}
              metalness={0.68}
              emissive={glassEmissive}
              emissiveIntensity={glassEmissiveIntensity}
              transparent={xrayMode && !hasAvailable}
              opacity={xrayMode && !hasAvailable ? 0.3 : 1}
            />
          </mesh>

          {isCopperWing ? (
            <>
              {/* Signature Warm Copper / Terracotta Perforated Facade Grid */}
              <mesh position={[0, -fh / 2 + 0.04, 0]} castShadow>
                <boxGeometry args={[leftW + 0.08, 0.08, depth + 0.14]} />
                <meshStandardMaterial color="#8f5538" roughness={0.52} metalness={0.35} />
              </mesh>
              {/* Vertical copper architectural grid ribs */}
              {[-0.68, -0.24, 0.24, 0.68].map((rx, idx) => (
                <mesh key={idx} position={[rx, 0, depth / 2 + 0.05]} castShadow>
                  <boxGeometry args={[0.09, fh, 0.09]} />
                  <meshStandardMaterial
                    color={idx === 1 || idx === 2 ? "#a86744" : "#6c3f2a"}
                    roughness={0.5}
                    metalness={0.35}
                  />
                </mesh>
              ))}
              {/* Outer dark-bronze flank cladding */}
              <mesh position={[-leftW / 2 - 0.02, 0, 0]} castShadow>
                <boxGeometry args={[0.08, fh, depth + 0.08]} />
                <meshStandardMaterial color="#4e3429" roughness={0.58} metalness={0.3} />
              </mesh>
            </>
          ) : (
            /* Lower F2-F5 Crisp White Cantilevered Balcony Ribbons */
            <>
              <mesh position={[0, -fh / 2 + 0.05, 0.1]} castShadow>
                <boxGeometry args={[leftW + 0.34, 0.11, depth + 0.38]} />
                <meshStandardMaterial color="#e4e8ee" roughness={0.42} metalness={0.12} />
              </mesh>
              <mesh position={[0, -fh / 2 + 0.17, depth / 2 + 0.26]}>
                <boxGeometry args={[leftW + 0.32, 0.16, 0.05]} />
                <meshStandardMaterial color="#edf0f5" roughness={0.4} />
              </mesh>
            </>
          )}
        </group>

        {/* CENTER MATTE CHARCOAL MONOLITH SPINE */}
        <group position={[0.04, 0, 0.24]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[midW, fh, depth * 1.06]} />
            <meshStandardMaterial
              color={isHovered ? "#455264" : "#2f363f"}
              roughness={0.62}
              metalness={0.28}
              transparent={xrayMode && !hasAvailable}
              opacity={xrayMode && !hasAvailable ? 0.38 : 1}
            />
          </mesh>
          {/* Recessed charcoal balcony niches flanking the spine */}
          <mesh position={[-midW / 2 - 0.08, 0, depth * 0.22]}>
            <boxGeometry args={[0.16, fh - 0.06, depth * 0.42]} />
            <meshPhysicalMaterial
              color={glassColor}
              emissive={glassEmissive}
              emissiveIntensity={glassEmissiveIntensity}
              roughness={0.18}
            />
          </mesh>
          <mesh position={[midW / 2 + 0.08, 0, depth * 0.22]}>
            <boxGeometry args={[0.16, fh - 0.06, depth * 0.42]} />
            <meshPhysicalMaterial
              color={glassColor}
              emissive={glassEmissive}
              emissiveIntensity={glassEmissiveIntensity}
              roughness={0.18}
            />
          </mesh>
        </group>

        {/* RIGHT WING: CRISP WHITE HORIZONTAL RIBBON BALCONIES */}
        <group position={[1.32, 0, -0.06]}>
          <mesh castShadow receiveShadow>
            <boxGeometry
              args={[
                rightW * (isTopSetback ? 0.92 : 1),
                fh - 0.04,
                depth * 0.92,
              ]}
            />
            <meshPhysicalMaterial
              color={glassColor}
              roughness={0.15}
              metalness={0.65}
              emissive={glassEmissive}
              emissiveIntensity={glassEmissiveIntensity}
              transparent={xrayMode && !hasAvailable}
              opacity={xrayMode && !hasAvailable ? 0.3 : 1}
            />
          </mesh>
          {/* Crisp white cantilevered slab + parapet band */}
          <mesh position={[0.06, -fh / 2 + 0.055, 0.04]} castShadow>
            <boxGeometry args={[rightW + 0.26, 0.11, depth + 0.26]} />
            <meshStandardMaterial color="#e6eaf0" roughness={0.38} metalness={0.12} />
          </mesh>
          <mesh position={[0.06, -fh / 2 + 0.18, depth / 2 + 0.15]}>
            <boxGeometry args={[rightW + 0.24, 0.16, 0.045]} />
            <meshStandardMaterial color="#f1f4f8" roughness={0.35} />
          </mesh>
          <mesh position={[rightW / 2 + 0.17, -fh / 2 + 0.18, 0.04]}>
            <boxGeometry args={[0.045, 0.16, depth + 0.24]} />
            <meshStandardMaterial color="#f1f4f8" roughness={0.35} />
          </mesh>
        </group>

        {/* Luminous Floor Selection Halo */}
        {(isHovered || isSelected) && (
          <mesh position={[0, -fh / 2 + 0.04, 0.06]}>
            <boxGeometry args={[4.55, 0.05, depth + 0.72]} />
            <meshStandardMaterial
              color={hoverRingColor}
              emissive={hoverRingColor}
              emissiveIntensity={2.6}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>
    );
  }

  // =========================================================================
  // 2. NEW GROUP PALIASHVILI (paliashvili.png)
  //    9-story Vake boutique:
  //    - Left-center projecting dark bronze 3-bay grid cage (F2-F7)
  //    - Right-center taller fluted travertine stone frame (F2-F8)
  //    - Outer planter balconies + Floor 9 recessed glass penthouse
  // =========================================================================
  if (slug === "paliashvili") {
    const isPenthouse = floor === totalFloors;
    const hasBronzeCage = floor <= totalFloors - 2;
    const hasStoneFrame = floor <= totalFloors - 1;
    const fh = floorHeight;

    return (
      <group ref={groupRef} position={[0, yPos, 0]} {...pointerHandlers}>
        {/* Main Recessed Glazed Volume */}
        <mesh castShadow receiveShadow>
          <boxGeometry
            args={[
              width * (isPenthouse ? 0.9 : 1),
              fh - 0.04,
              depth * (isPenthouse ? 0.85 : 1),
            ]}
          />
          <meshPhysicalMaterial
            color={glassColor}
            roughness={0.14}
            metalness={0.7}
            emissive={glassEmissive}
            emissiveIntensity={glassEmissiveIntensity}
            transparent={xrayMode && !hasAvailable}
            opacity={xrayMode && !hasAvailable ? 0.3 : 1}
          />
        </mesh>

        {/* Floor slab */}
        <mesh position={[0, -fh / 2 + 0.04, 0]} castShadow>
          <boxGeometry args={[width + 0.32, 0.08, depth + 0.28]} />
          <meshStandardMaterial color="#3c3a37" roughness={0.5} metalness={0.35} />
        </mesh>

        {/* Left-Center Projecting Dark Bronze Box Grid Cage */}
        {hasBronzeCage && (
          <group position={[-0.42, 0, depth / 2 + 0.16]}>
            <mesh position={[0, -fh / 2 + 0.05, 0]} castShadow>
              <boxGeometry args={[1.52, 0.09, 0.34]} />
              <meshStandardMaterial color="#6a5445" roughness={0.42} metalness={0.45} />
            </mesh>
            {[-0.72, -0.24, 0.24, 0.72].map((bx, i) => (
              <mesh key={i} position={[bx, 0, 0]} castShadow>
                <boxGeometry args={[0.1, fh, 0.36]} />
                <meshStandardMaterial color="#584539" roughness={0.45} metalness={0.45} />
              </mesh>
            ))}
          </group>
        )}

        {/* Right-Center Taller Fluted Light-Travertine Twin Frame */}
        {hasStoneFrame && (
          <group position={[0.78, 0, depth / 2 + 0.12]}>
            <mesh position={[0, -fh / 2 + 0.045, 0]} castShadow>
              <boxGeometry args={[0.92, 0.09, 0.28]} />
              <meshStandardMaterial color="#bdb9b0" roughness={0.62} />
            </mesh>
            {[-0.42, 0.0, 0.42].map((sx, i) => (
              <mesh key={i} position={[sx, 0, 0]} castShadow>
                <boxGeometry args={[0.12, fh, 0.3]} />
                <meshStandardMaterial color="#c9c5bc" roughness={0.58} />
              </mesh>
            ))}
          </group>
        )}

        {/* Outer Stone Pier Pilasters & Balcony Planter Greenery */}
        {!isPenthouse && (
          <>
            <mesh position={[-width / 2 - 0.12, 0, depth / 2 + 0.08]} castShadow>
              <boxGeometry args={[0.16, fh, 0.26]} />
              <meshStandardMaterial color="#b9b5ad" roughness={0.6} />
            </mesh>
            <mesh position={[width / 2 + 0.12, 0, depth / 2 + 0.08]} castShadow>
              <boxGeometry args={[0.16, fh, 0.26]} />
              <meshStandardMaterial color="#b9b5ad" roughness={0.6} />
            </mesh>
            {/* Balcony greenery shrubs */}
            <mesh position={[-width / 2 + 0.16, -fh / 2 + 0.18, depth / 2 + 0.12]}>
              <dodecahedronGeometry args={[0.11, 0]} />
              <meshStandardMaterial color="#2c5e42" roughness={0.9} />
            </mesh>
            <mesh position={[width / 2 - 0.14, -fh / 2 + 0.18, depth / 2 + 0.12]}>
              <dodecahedronGeometry args={[0.1, 0]} />
              <meshStandardMaterial color="#2c5e42" roughness={0.9} />
            </mesh>
          </>
        )}

        {(isHovered || isSelected) && (
          <mesh position={[0, -fh / 2 + 0.04, 0.1]}>
            <boxGeometry args={[width + 0.56, 0.05, depth + 0.7]} />
            <meshStandardMaterial
              color={hoverRingColor}
              emissive={hoverRingColor}
              emissiveIntensity={2.5}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>
    );
  }

  // =========================================================================
  // 3. NUTSUBIDZE IV (nucubidze4.png)
  //    Wide 8F Concrete Waffle Grid with Warm Timber-Lined Recessed Loggias
  // =========================================================================
  if (slug === "nucubidze4") {
    const fh = floorHeight;
    const bays = 8;
    const bayW = width / bays;

    return (
      <group ref={groupRef} position={[0, yPos, 0]} {...pointerHandlers}>
        {/* Deep Recessed Glass Core */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width - 0.1, fh - 0.06, depth - 0.25]} />
          <meshPhysicalMaterial
            color={glassColor}
            roughness={0.14}
            metalness={0.68}
            emissive={glassEmissive}
            emissiveIntensity={glassEmissiveIntensity}
            transparent={xrayMode && !hasAvailable}
            opacity={xrayMode && !hasAvailable ? 0.3 : 1}
          />
        </mesh>

        {/* Crisp Exposed Concrete Horizontal Waffle Slab */}
        <mesh position={[0, -fh / 2 + 0.045, 0]} castShadow>
          <boxGeometry args={[width + 0.14, 0.095, depth + 0.28]} />
          <meshStandardMaterial color="#cbc7be" roughness={0.68} />
        </mesh>
        <mesh position={[0, fh / 2 - 0.04, 0]} castShadow>
          <boxGeometry args={[width + 0.14, 0.08, depth + 0.28]} />
          <meshStandardMaterial color="#cbc7be" roughness={0.68} />
        </mesh>

        {/* Concrete Vertical Waffle Piers + Warm Golden Timber Side Loggia Liners */}
        {Array.from({ length: bays + 1 }, (_, i) => {
          const x = -width / 2 + i * bayW;
          return (
            <group key={i} position={[x, 0, depth / 2 + 0.04]}>
              <mesh castShadow>
                <boxGeometry args={[0.1, fh, 0.26]} />
                <meshStandardMaterial color="#d2cec6" roughness={0.65} />
              </mesh>
              {i < bays && (
                <mesh position={[bayW * 0.14, 0, -0.06]}>
                  <boxGeometry args={[0.05, fh - 0.08, 0.22]} />
                  <meshStandardMaterial color="#a67542" roughness={0.65} />
                </mesh>
              )}
            </group>
          );
        })}

        {(isHovered || isSelected) && (
          <mesh position={[0, -fh / 2 + 0.04, 0]}>
            <boxGeometry args={[width + 0.32, 0.05, depth + 0.45]} />
            <meshStandardMaterial
              color={hoverRingColor}
              emissive={hoverRingColor}
              emissiveIntensity={2.5}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>
    );
  }

  // =========================================================================
  // 4. NEW GROUP VAZISUBANI (vazisubani.png)
  //    10F Warm-White Architectural Frame + Twin Full-Height Vertical Wood Louver Ribbons
  // =========================================================================
  if (slug === "vazisubani") {
    const fh = floorHeight;
    return (
      <group ref={groupRef} position={[0, yPos, 0]} {...pointerHandlers}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width - 0.15, fh - 0.06, depth - 0.22]} />
          <meshPhysicalMaterial
            color={glassColor}
            roughness={0.14}
            metalness={0.65}
            emissive={glassEmissive}
            emissiveIntensity={glassEmissiveIntensity}
            transparent={xrayMode && !hasAvailable}
            opacity={xrayMode && !hasAvailable ? 0.3 : 1}
          />
        </mesh>

        {/* Crisp white/sage balcony slab & outer walls */}
        <mesh position={[0, -fh / 2 + 0.045, 0]} castShadow>
          <boxGeometry args={[width + 0.22, 0.09, depth + 0.32]} />
          <meshStandardMaterial color="#e0e4dc" roughness={0.48} />
        </mesh>
        <mesh position={[-width / 2 - 0.08, 0, 0]} castShadow>
          <boxGeometry args={[0.14, fh, depth + 0.32]} />
          <meshStandardMaterial color="#d8ddd5" roughness={0.55} />
        </mesh>
        <mesh position={[width / 2 + 0.08, 0, 0]} castShadow>
          <boxGeometry args={[0.14, fh, depth + 0.32]} />
          <meshStandardMaterial color="#d8ddd5" roughness={0.55} />
        </mesh>

        {/* Dark slim iron front balcony railing */}
        <mesh position={[0, -fh / 2 + 0.2, depth / 2 + 0.14]}>
          <boxGeometry args={[width + 0.04, 0.22, 0.025]} />
          <meshStandardMaterial color="#1f252d" roughness={0.4} metalness={0.7} transparent opacity={0.55} />
        </mesh>

        {/* Signature Twin Vertical Warm Wood Louver Ribbons */}
        {[-0.42, 0.56].map((lx, idx) => (
          <group key={idx} position={[lx, 0, depth / 2 + 0.17]}>
            {[-0.14, -0.07, 0, 0.07, 0.14].map((slat, sIdx) => (
              <mesh key={sIdx} position={[slat, 0, 0]} castShadow>
                <boxGeometry args={[0.032, fh, 0.07]} />
                <meshStandardMaterial color="#c98c57" roughness={0.55} />
              </mesh>
            ))}
          </group>
        ))}

        {(isHovered || isSelected) && (
          <mesh position={[0, -fh / 2 + 0.04, 0]}>
            <boxGeometry args={[width + 0.42, 0.05, depth + 0.52]} />
            <meshStandardMaterial
              color={hoverRingColor}
              emissive={hoverRingColor}
              emissiveIntensity={2.5}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>
    );
  }

  // =========================================================================
  // 5. NEW GROUP QAVTARADZE 58 (kavtaradze58.png)
  //    White Concrete Outer Portal + Dark Balconies + Rhythmic Honey-Oak Vertical Fins
  // =========================================================================
  if (slug === "kavtaradze-58") {
    const fh = floorHeight;
    return (
      <group ref={groupRef} position={[0, yPos, 0]} {...pointerHandlers}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width - 0.12, fh - 0.05, depth - 0.22]} />
          <meshPhysicalMaterial
            color={glassColor}
            roughness={0.14}
            metalness={0.68}
            emissive={glassEmissive}
            emissiveIntensity={glassEmissiveIntensity}
            transparent={xrayMode && !hasAvailable}
            opacity={xrayMode && !hasAvailable ? 0.3 : 1}
          />
        </mesh>

        {/* Dark bronze slab + off-white side walls */}
        <mesh position={[0, -fh / 2 + 0.04, 0]} castShadow>
          <boxGeometry args={[width + 0.18, 0.08, depth + 0.24]} />
          <meshStandardMaterial color="#35312d" roughness={0.48} metalness={0.4} />
        </mesh>
        <mesh position={[-width / 2 - 0.09, 0, 0]} castShadow>
          <boxGeometry args={[0.18, fh, depth + 0.3]} />
          <meshStandardMaterial color="#dfdcd4" roughness={0.58} />
        </mesh>
        <mesh position={[width / 2 + 0.09, 0, 0]} castShadow>
          <boxGeometry args={[0.18, fh, depth + 0.3]} />
          <meshStandardMaterial color="#dfdcd4" roughness={0.58} />
        </mesh>

        {/* Signature Rhythmic Honey-Oak Vertical Fin Panels */}
        {[-1.18, -0.68, -0.18, 0.32, 0.82, 1.32].map((fx, i) => (
          <mesh key={i} position={[fx, 0, depth / 2 + 0.12]} castShadow>
            <boxGeometry args={[0.16, fh, 0.1]} />
            <meshStandardMaterial color="#d9b062" roughness={0.52} metalness={0.15} />
          </mesh>
        ))}

        {(isHovered || isSelected) && (
          <mesh position={[0, -fh / 2 + 0.04, 0]}>
            <boxGeometry args={[width + 0.45, 0.05, depth + 0.5]} />
            <meshStandardMaterial
              color={hoverRingColor}
              emissive={hoverRingColor}
              emissiveIntensity={2.5}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>
    );
  }

  // =========================================================================
  // 6. NEW GROUP DIGHOMI 2027 (digomi2025.png)
  //    6F Warm Sandstone Travertine Monolith with 3 Deep Wide Carved Loggias
  // =========================================================================
  if (slug === "digomi2025") {
    const fh = floorHeight;
    return (
      <group ref={groupRef} position={[0, yPos, 0]} {...pointerHandlers}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width - 0.12, fh - 0.06, depth - 0.36]} />
          <meshPhysicalMaterial
            color={glassColor}
            roughness={0.15}
            metalness={0.62}
            emissive={glassEmissive}
            emissiveIntensity={glassEmissiveIntensity}
            transparent={xrayMode && !hasAvailable}
            opacity={xrayMode && !hasAvailable ? 0.3 : 1}
          />
        </mesh>

        {/* Thick Warm Sandstone / Beige Travertine Horizontal Bands */}
        <mesh position={[0, -fh / 2 + 0.06, 0]} castShadow>
          <boxGeometry args={[width + 0.2, 0.12, depth + 0.24]} />
          <meshStandardMaterial color="#cbb796" roughness={0.65} />
        </mesh>

        {/* 4 Thick Sandstone Vertical Piers dividing 3 Wide Loggia Bays */}
        {[-width / 2 - 0.02, -width / 6, width / 6, width / 2 + 0.02].map((px, i) => (
          <group key={i} position={[px, 0, depth / 2 + 0.02]}>
            <mesh castShadow>
              <boxGeometry args={[0.24, fh, 0.34]} />
              <meshStandardMaterial color="#d2bfa0" roughness={0.62} />
            </mesh>
            {/* Subtle warm exterior architectural sconce glow on center piers */}
            {(i === 1 || i === 2) && (
              <mesh position={[0, 0.04, 0.18]}>
                <boxGeometry args={[0.04, 0.08, 0.03]} />
                <meshStandardMaterial
                  color="#ffdf9e"
                  emissive="#ffcf75"
                  emissiveIntensity={0.8 + timeOfDay * 1.8}
                  toneMapped={false}
                />
              </mesh>
            )}
          </group>
        ))}

        {(isHovered || isSelected) && (
          <mesh position={[0, -fh / 2 + 0.05, 0]}>
            <boxGeometry args={[width + 0.4, 0.05, depth + 0.5]} />
            <meshStandardMaterial
              color={hoverRingColor}
              emissive={hoverRingColor}
              emissiveIntensity={2.5}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>
    );
  }

  // =========================================================================
  // 7. NEW GROUP QAVTARADZE 19 (kavtaradze19.png)
  //    8F Dark Slate Classical Arched Left Wing + Steel Fins & Teal Glass Right Wing
  // =========================================================================
  if (slug === "kavtaradze19") {
    const fh = floorHeight;
    return (
      <group ref={groupRef} position={[0, yPos, 0]} {...pointerHandlers}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width - 0.1, fh - 0.05, depth - 0.18]} />
          <meshPhysicalMaterial
            color={glassColor}
            roughness={0.14}
            metalness={0.68}
            emissive={glassEmissive}
            emissiveIntensity={glassEmissiveIntensity}
            transparent={xrayMode && !hasAvailable}
            opacity={xrayMode && !hasAvailable ? 0.3 : 1}
          />
        </mesh>

        <mesh position={[0, -fh / 2 + 0.045, 0]} castShadow>
          <boxGeometry args={[width + 0.24, 0.09, depth + 0.26]} />
          <meshStandardMaterial color="#3a3d45" roughness={0.55} metalness={0.35} />
        </mesh>

        {/* Left Stone Classical Arch Columns */}
        <group position={[-width * 0.3, 0, depth / 2 + 0.09]}>
          {[-0.45, 0, 0.45].map((ax, i) => (
            <mesh key={i} position={[ax, 0, 0]} castShadow>
              <boxGeometry args={[0.14, fh, 0.18]} />
              <meshStandardMaterial color="#676b73" roughness={0.65} />
            </mesh>
          ))}
          {/* Arch crown lintels */}
          <mesh position={[0, fh / 2 - 0.06, 0]}>
            <boxGeometry args={[1.05, 0.12, 0.18]} />
            <meshStandardMaterial color="#737882" roughness={0.6} />
          </mesh>
        </group>

        {/* Right Wing: Tall Anthracite Steel Structural Fins + Teal Glass Balustrades */}
        <group position={[width * 0.18, 0, depth / 2 + 0.12]}>
          {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((fx, i) => (
            <mesh key={i} position={[fx, 0, 0]} castShadow>
              <boxGeometry args={[0.075, fh, 0.2]} />
              <meshStandardMaterial color="#34373e" roughness={0.42} metalness={0.55} />
            </mesh>
          ))}
          <mesh position={[0, -fh / 2 + 0.2, 0.06]}>
            <boxGeometry args={[1.55, 0.22, 0.03]} />
            <meshPhysicalMaterial
              color="#3b9a9c"
              transparent
              opacity={0.42}
              roughness={0.12}
            />
          </mesh>
        </group>

        {(isHovered || isSelected) && (
          <mesh position={[0, -fh / 2 + 0.04, 0]}>
            <boxGeometry args={[width + 0.45, 0.05, depth + 0.52]} />
            <meshStandardMaterial
              color={hoverRingColor}
              emissive={hoverRingColor}
              emissiveIntensity={2.5}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>
    );
  }

  // =========================================================================
  // 8. NEW GROUP ALEKSIDZE (aleksidze.png) & COMPLETED LANDMARKS
  //    Raw Architectural Concrete 4-Bay Grid + Central Warm Copper/Terracotta Accent Spine
  // =========================================================================
  const fh = floorHeight;
  const isAleksidze = slug === "aleksidze";
  return (
    <group ref={groupRef} position={[0, yPos, 0]} {...pointerHandlers}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width - 0.1, fh - 0.06, depth - 0.2]} />
        <meshPhysicalMaterial
          color={glassColor}
          roughness={0.15}
          metalness={0.68}
          emissive={glassEmissive}
          emissiveIntensity={glassEmissiveIntensity}
          transparent={xrayMode && !hasAvailable}
          opacity={xrayMode && !hasAvailable ? 0.3 : 1}
        />
      </mesh>

      {/* Architectural Concrete Frame Slab */}
      <mesh position={[0, -fh / 2 + 0.045, 0]} castShadow>
        <boxGeometry args={[width + 0.24, 0.095, depth + 0.28]} />
        <meshStandardMaterial
          color={isAleksidze ? "#c8c4bc" : "#253142"}
          roughness={0.55}
          metalness={isAleksidze ? 0.12 : 0.38}
        />
      </mesh>

      {/* 4-Bay Vertical Concrete Piers */}
      {[-0.5, -0.25, 0.25, 0.5].map((ratio, i) => (
        <mesh key={i} position={[width * ratio, 0, depth / 2 + 0.1]} castShadow>
          <boxGeometry args={[0.12, fh, 0.22]} />
          <meshStandardMaterial
            color={isAleksidze ? "#cec9c0" : "#2a374a"}
            roughness={0.55}
          />
        </mesh>
      ))}

      {/* Central Warm Terracotta/Copper Spine on Aleksidze */}
      {isAleksidze && (
        <mesh position={[0, 0, depth / 2 + 0.11]} castShadow>
          <boxGeometry args={[0.26, fh, 0.18]} />
          <meshStandardMaterial color="#b3684a" roughness={0.52} metalness={0.28} />
        </mesh>
      )}

      {/* Balcony Glass Railing */}
      <mesh position={[0, -fh / 2 + 0.2, depth / 2 + 0.12]}>
        <boxGeometry args={[width + 0.12, 0.22, 0.03]} />
        <meshPhysicalMaterial
          color={isHovered ? "#D9B682" : "#7cb4e8"}
          transparent
          opacity={0.3}
          roughness={0.12}
        />
      </mesh>

      {(isHovered || isSelected) && (
        <mesh position={[0, -fh / 2 + 0.04, 0]}>
          <boxGeometry args={[width + 0.42, 0.05, depth + 0.48]} />
          <meshStandardMaterial
            color={hoverRingColor}
            emissive={hoverRingColor}
            emissiveIntensity={2.5}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}

export function ProceduralTower({
  project,
  inventory = [],
  timeOfDay,
  xrayMode = false,
  interactiveFloors = false,
  hoveredFloor = null,
  selectedFloor = null,
  onHoverFloor,
  onSelectFloor,
  autoRotateSpeed = 0,
  compact = false,
  kineticReveal = true,
}: ProceduralTowerProps) {
  const rootRef = useRef<THREE.Group>(null);
  const [internalHover, setInternalHover] = useState<number | null>(null);

  const activeHover = hoveredFloor ?? internalHover;
  const handleHover = (f: number | null) => {
    setInternalHover(f);
    onHoverFloor?.(f);
  };
  const handleSelect = (f: number) => {
    onSelectFloor?.(f);
  };

  useFrame((_, delta) => {
    if (rootRef.current && autoRotateSpeed !== 0) {
      rootRef.current.rotation.y += delta * autoRotateSpeed;
    }
  });

  const floorHeight = compact
    ? project.floors > 14
      ? 0.42
      : 0.54
    : project.floors > 14
      ? 0.46
      : 0.56;

  const podiumHeight = project.architecture.hasPodium ? 0.94 : 0.72;

  const floorStats = useMemo(() => {
    const map = new Map<number, { available: number; total: number }>();
    for (const u of inventory) {
      const cur = map.get(u.floor) ?? { available: 0, total: 0 };
      cur.total += 1;
      if (u.status === "AVAILABLE") cur.available += 1;
      map.set(u.floor, cur);
    }
    return map;
  }, [inventory]);

  const floors = useMemo(() => {
    const arr: number[] = [];
    for (let f = 2; f <= project.floors; f++) {
      arr.push(f);
    }
    return arr;
  }, [project.floors]);

  const totalHeight = podiumHeight + floors.length * floorHeight;
  const { width, depth, accentColor, facadeTone } = project.architecture;
  const lobbyGlow = Math.max(0.4, timeOfDay * 1.9);

  return (
    <group ref={rootRef} position={[0, -totalHeight / 2 + 0.4, 0]}>
      {/* Architectural Ground Plaza Base */}
      <mesh position={[0, -0.14, 0]} receiveShadow>
        <boxGeometry args={[width + 3.4, 0.28, depth + 3.4]} />
        <meshStandardMaterial color="#0e1623" roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.01, 0]}>
        <boxGeometry args={[width + 3.44, 0.025, depth + 3.44]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={0.65 + timeOfDay * 0.95}
          toneMapped={false}
        />
      </mesh>

      {/* Landscaped Courtyard & Hillside Trees */}
      {[
        [-width / 2 - 1.25, depth / 2 + 0.95],
        [width / 2 + 1.25, depth / 2 + 0.95],
        [-width / 2 - 1.25, -depth / 2 - 0.95],
        [width / 2 + 1.25, -depth / 2 - 0.95],
      ].map(([tx, tz], i) => (
        <group key={i} position={[tx, 0, tz]}>
          <mesh position={[0, 0.26, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.06, 0.52, 8]} />
            <meshStandardMaterial color="#3b2f26" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.68, 0]} castShadow>
            <dodecahedronGeometry args={[0.35, 1]} />
            <meshStandardMaterial color="#1f4e3d" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Floor 1: Double-Height Lobby & Retail Podium */}
      <group position={[0, podiumHeight / 2, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry
            args={[
              project.slug === "universiteti" ? 3.9 : width + 0.16,
              podiumHeight,
              depth + 0.12,
            ]}
          />
          <meshPhysicalMaterial
            color="#1c2736"
            roughness={0.12}
            metalness={0.55}
            emissive="#FFCE85"
            emissiveIntensity={lobbyGlow}
          />
        </mesh>

        {/* Sculpted White Entrance Portal on University Right Wing */}
        {project.slug === "universiteti" && (
          <mesh position={[1.34, 0.05, 0.12]} castShadow>
            <boxGeometry args={[1.55, podiumHeight + 0.12, depth + 0.34]} />
            <meshStandardMaterial color="#dde2e8" roughness={0.45} />
          </mesh>
        )}

        {/* Podium Colonnade Pillars */}
        {[-1, -0.35, 0.35, 1].map((px, i) => (
          <mesh
            key={i}
            position={[(width / 2 + 0.18) * px, 0, depth / 2 + 0.2]}
            castShadow
          >
            <boxGeometry args={[0.14, podiumHeight, 0.14]} />
            <meshStandardMaterial color="#2a3646" roughness={0.35} metalness={0.6} />
          </mesh>
        ))}
      </group>

      {/* Bespoke Residential Floors (2..N) */}
      {floors.map((floor, idx) => {
        const yPos = podiumHeight + idx * floorHeight + floorHeight / 2;
        const stats = floorStats.get(floor) ?? {
          available:
            project.status === "ACTIVE" && project.soldPercentage < 100 ? 2 : 0,
          total: 6,
        };

        return (
          <BespokeFloorSlice
            key={floor}
            slug={project.slug}
            floor={floor}
            floorIndex={idx}
            totalFloors={project.floors}
            yPos={yPos}
            floorHeight={floorHeight}
            width={width}
            depth={depth}
            timeOfDay={timeOfDay}
            xrayMode={xrayMode}
            interactive={interactiveFloors}
            isHovered={activeHover === floor}
            isSelected={selectedFloor === floor}
            isAboveSelected={selectedFloor !== null && floor > selectedFloor}
            availableCount={stats.available}
            totalCount={stats.total}
            kineticReveal={kineticReveal}
            onHover={handleHover}
            onSelect={handleSelect}
          />
        );
      })}

      {/* Rooftop Architectural Crown */}
      {selectedFloor === null && (
        <group position={[0, totalHeight, 0]}>
          <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
            <boxGeometry
              args={[
                project.slug === "universiteti" ? 4.15 : width + 0.2,
                0.16,
                depth + 0.22,
              ]}
            />
            <meshStandardMaterial
              color={project.slug === "universiteti" ? "#2f363f" : facadeTone}
              roughness={0.42}
              metalness={0.45}
            />
          </mesh>
          <mesh position={[0, 0.34, 0]} castShadow>
            <boxGeometry args={[width * 0.56, 0.38, depth * 0.56]} />
            <meshStandardMaterial color="#18202c" roughness={0.45} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[width * 0.6, 0.045, depth * 0.6]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={1.5 + timeOfDay * 1.5}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}

      {/* Custom GLSL Architectural Holographic Scan-Wave */}
      <ArchitecturalScanWave
        width={project.slug === "universiteti" ? 4.2 : width}
        depth={depth}
        totalHeight={totalHeight}
        active={xrayMode}
        colorHex={xrayMode ? "#22C58B" : "#D9B682"}
      />
    </group>
  );
}
