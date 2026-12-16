"use client";

import { useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { ApartmentUnit } from "@/data/projects";
import { WebGLLabel } from "./WebGLLabel";

interface FloorPlate3DProps {
  floor: number;
  units: ApartmentUnit[];
  selectedUnitId: string | null;
  hoveredUnitId: string | null;
  onHoverUnit: (unit: ApartmentUnit | null) => void;
  onSelectUnit: (unit: ApartmentUnit) => void;
}

interface UnitExtrusionProps {
  unit: ApartmentUnit;
  isHovered: boolean;
  isSelected: boolean;
  onHover: (u: ApartmentUnit | null) => void;
  onSelect: (u: ApartmentUnit) => void;
}

function UnitExtrusion({
  unit,
  isHovered,
  isSelected,
  onHover,
  onSelect,
}: UnitExtrusionProps) {
  const groupRef = useRef<THREE.Group>(null);
  const scaleX = 6.2;
  const scaleZ = 4.2;

  const px = unit.slot.x * (scaleX / 2);
  const pz = unit.slot.z * (scaleZ / 2);
  const uw = unit.slot.w * (scaleX / 2) - 0.14;
  const ud = unit.slot.d * (scaleZ / 2) - 0.16;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const targetY = isHovered || isSelected ? 0.24 : 0;
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetY,
      Math.min(1, delta * 9)
    );
  });

  const isAvail = unit.status === "AVAILABLE";
  const isRes = unit.status === "RESERVED";

  const floorColor = isSelected
    ? "#D9B682"
    : isHovered
      ? isAvail
        ? "#22C58B"
        : isRes
          ? "#F59E0B"
          : "#475569"
      : isAvail
        ? "#123832"
        : isRes
          ? "#3b2c12"
          : "#161e2a";

  const wallColor = isSelected
    ? "#f0d4a4"
    : isHovered
      ? isAvail
        ? "#34d399"
        : "#64748b"
      : isAvail
        ? "#1f5a50"
        : isRes
          ? "#7a5820"
          : "#253041";

  const emissiveColor = isSelected
    ? "#D9B682"
    : isHovered && isAvail
      ? "#22C58B"
      : isAvail
        ? "#16805c"
        : isRes
          ? "#b45309"
          : "#000000";

  const wallH = 0.56;
  const wallT = 0.055;
  const balconySign = unit.slot.z < 0 ? -1 : 1;

  return (
    <group
      ref={groupRef}
      position={[px, 0, pz]}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(unit);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHover(null);
        document.body.style.cursor = "auto";
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(unit);
      }}
    >
      {/* Unit Floor Pad */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[uw, 0.08, ud]} />
        <meshStandardMaterial
          color={floorColor}
          roughness={0.35}
          metalness={0.25}
          emissive={emissiveColor}
          emissiveIntensity={isHovered || isSelected ? 0.75 : isAvail ? 0.25 : 0.05}
        />
      </mesh>

      {/* Architectural Cutaway Perimeter Walls */}
      <mesh position={[-uw / 2 + wallT / 2, wallH / 2 + 0.04, 0]} castShadow>
        <boxGeometry args={[wallT, wallH, ud]} />
        <meshStandardMaterial color={wallColor} roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[uw / 2 - wallT / 2, wallH / 2 + 0.04, 0]} castShadow>
        <boxGeometry args={[wallT, wallH, ud]} />
        <meshStandardMaterial color={wallColor} roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, wallH / 2 + 0.04, -balconySign * (ud / 2 - wallT / 2)]} castShadow>
        <boxGeometry args={[uw, wallH, wallT]} />
        <meshStandardMaterial color={wallColor} roughness={0.45} metalness={0.3} />
      </mesh>

      {/* Interior Partition Wall Hint */}
      <mesh position={[uw * 0.08, wallH * 0.42 + 0.04, -balconySign * ud * 0.08]}>
        <boxGeometry args={[wallT * 0.7, wallH * 0.84, ud * 0.56]} />
        <meshStandardMaterial color={wallColor} roughness={0.5} opacity={0.85} transparent />
      </mesh>
      {unit.rooms >= 3 && (
        <mesh position={[-uw * 0.18, wallH * 0.42 + 0.04, balconySign * ud * 0.06]}>
          <boxGeometry args={[uw * 0.44, wallH * 0.84, wallT * 0.7]} />
          <meshStandardMaterial color={wallColor} roughness={0.5} opacity={0.85} transparent />
        </mesh>
      )}

      {/* Cantilevered Balcony */}
      <mesh position={[0, 0.03, balconySign * (ud / 2 + 0.28)]} receiveShadow>
        <boxGeometry args={[uw * 0.92, 0.06, 0.52]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.22, balconySign * (ud / 2 + 0.52)]}>
        <boxGeometry args={[uw * 0.92, 0.32, 0.03]} />
        <meshPhysicalMaterial
          color={isAvail ? "#22C58B" : "#64748b"}
          transparent
          opacity={0.35}
          roughness={0.1}
        />
      </mesh>

      {/* Luminous Border Outline */}
      {(isAvail || isHovered || isSelected) && (
        <mesh position={[0, wallH + 0.05, 0]}>
          <boxGeometry args={[uw + 0.02, 0.025, ud + 0.02]} />
          <meshStandardMaterial
            color={isSelected ? "#D9B682" : isAvail ? "#22C58B" : "#F59E0B"}
            emissive={isSelected ? "#D9B682" : isAvail ? "#22C58B" : "#F59E0B"}
            emissiveIntensity={isHovered || isSelected ? 2.2 : 0.9}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Pure WebGL SDF Floating Badge (zero DOM portals) */}
      <WebGLLabel
        position={[0, wallH + 0.38, 0]}
        text={`#${unit.flatNumber} • ${unit.areaSqm}m²`}
        fontSize={0.145}
        bgColor={
          isSelected
            ? "#D9B682"
            : isAvail
              ? "#081f1a"
              : isRes
                ? "#261b08"
                : "#0f172a"
        }
        textColor={
          isSelected
            ? "#080C12"
            : isAvail
              ? "#6ee7b7"
              : isRes
                ? "#fcd34d"
                : "#94a3b8"
        }
        borderColor={
          isSelected || isHovered
            ? "#D9B682"
            : isAvail
              ? "#22C58B"
              : "#334155"
        }
      />
    </group>
  );
}

export function FloorPlate3D({
  floor,
  units,
  selectedUnitId,
  hoveredUnitId,
  onHoverUnit,
  onSelectUnit,
}: FloorPlate3DProps) {
  const [localHover, setLocalHover] = useState<string | null>(null);
  const activeHover = hoveredUnitId ?? localHover;

  return (
    <group position={[0, -0.3, 0]}>
      <gridHelper args={[24, 32, "#24364d", "#111b2a"]} position={[0, -0.35, 0]} />

      {/* Cardinal Sun & Tbilisi Orientation Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
        <ringGeometry args={[5.45, 5.52, 72]} />
        <meshStandardMaterial
          color="#D9B682"
          emissive="#D9B682"
          emissiveIntensity={0.6}
          transparent
          opacity={0.45}
        />
      </mesh>
      {[
        { label: "N • LISI HILLS", pos: [0, -0.05, -6.15] as [number, number, number] },
        { label: "S • MTATSMINDA", pos: [0, -0.05, 6.15] as [number, number, number] },
        { label: "E • MTKVARI", pos: [6.25, -0.05, 0] as [number, number, number] },
        { label: "W • SUNSET", pos: [-6.25, -0.05, 0] as [number, number, number] },
      ].map((dir) => (
        <WebGLLabel
          key={dir.label}
          position={dir.pos}
          text={dir.label}
          fontSize={0.15}
          textColor="#D9B682"
          borderColor="#D9B682"
        />
      ))}

      {/* Main Structural Floor Slab */}
      <mesh position={[0, -0.1, 0]} receiveShadow castShadow>
        <boxGeometry args={[7.2, 0.2, 5.2]} />
        <meshStandardMaterial color="#121b28" roughness={0.5} metalness={0.35} />
      </mesh>

      {/* Central Elevator & Staircase Core */}
      <group position={[0, 0.34, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.64, 0.56]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
        </mesh>
        <WebGLLabel
          position={[0, 0.56, 0]}
          text={`FLOOR ${String(floor).padStart(2, "0")} • CORE`}
          fontSize={0.13}
          textColor="#cbd5e1"
          borderColor="#475569"
        />
      </group>

      {units.map((unit) => (
        <UnitExtrusion
          key={unit.id}
          unit={unit}
          isHovered={activeHover === unit.id}
          isSelected={selectedUnitId === unit.id}
          onHover={(u) => {
            setLocalHover(u?.id ?? null);
            onHoverUnit(u);
          }}
          onSelect={onSelectUnit}
        />
      ))}
    </group>
  );
}
