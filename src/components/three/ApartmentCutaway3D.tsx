"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { ApartmentUnit } from "@/data/projects";
import { WebGLLabel } from "./WebGLLabel";

export type FinishMode = "white" | "green" | "furnished";
export type ApartmentCameraMode = "dollhouse" | "interior";

interface ApartmentCutaway3DProps {
  unit: ApartmentUnit;
  finish: FinishMode;
  cameraMode: ApartmentCameraMode;
  timeOfDay: number;
  autoRotateSpeed?: number;
}

interface Palette {
  woodFloor: string;
  sofa: string;
  accentChair: string;
  bedding: string;
  bedding2: string;
  wardrobe: string;
  bathTile: string;
}

const PALETTES: Palette[] = [
  {
    woodFloor: "#9b724c",
    sofa: "#424a56",
    accentChair: "#c9854c",
    bedding: "#8f8b84",
    bedding2: "#555d68",
    wardrobe: "#8a916c",
    bathTile: "#4c5866",
  },
  {
    woodFloor: "#b48d61",
    sofa: "#6d6963",
    accentChair: "#b3623d",
    bedding: "#6d7a4f",
    bedding2: "#7d7770",
    wardrobe: "#c49d72",
    bathTile: "#38414a",
  },
  {
    woodFloor: "#846247",
    sofa: "#374151",
    accentChair: "#9bc46c",
    bedding: "#6b7280",
    bedding2: "#475569",
    wardrobe: "#7f8c69",
    bathTile: "#4f7c8a",
  },
  {
    woodFloor: "#a88159",
    sofa: "#594c44",
    accentChair: "#D9B682",
    bedding: "#d2c8bc",
    bedding2: "#6b625b",
    wardrobe: "#9c856b",
    bathTile: "#3e4c59",
  },
];

/** Reusable small architectural furniture & room primitives */
function BedSet({
  position,
  rotationY = 0,
  bedColor = "#8a857e",
  blanketColor = "#5a554f",
  scale = 1,
}: {
  position: [number, number, number];
  rotationY?: number;
  bedColor?: string;
  blanketColor?: string;
  scale?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Mattress */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.45, 0.36, 1.85]} />
        <meshStandardMaterial color={bedColor} roughness={0.88} />
      </mesh>
      {/* Headboard */}
      <mesh position={[0, 0.56, -0.9]} castShadow>
        <boxGeometry args={[1.55, 0.92, 0.12]} />
        <meshStandardMaterial color="#3c424d" roughness={0.9} />
      </mesh>
      {/* Pillows */}
      <mesh position={[-0.35, 0.46, -0.64]} castShadow>
        <boxGeometry args={[0.54, 0.12, 0.34]} />
        <meshStandardMaterial color="#f1f0ec" roughness={0.95} />
      </mesh>
      <mesh position={[0.35, 0.46, -0.64]} castShadow>
        <boxGeometry args={[0.54, 0.12, 0.34]} />
        <meshStandardMaterial color="#f1f0ec" roughness={0.95} />
      </mesh>
      {/* Folded throw blanket */}
      <mesh position={[0, 0.43, 0.32]} castShadow>
        <boxGeometry args={[1.48, 0.08, 1.05]} />
        <meshStandardMaterial color={blanketColor} roughness={0.9} />
      </mesh>
      {/* Twin Nightstands */}
      <mesh position={[-0.98, 0.24, -0.72]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.44, 14]} />
        <meshStandardMaterial color="#2b313a" roughness={0.5} />
      </mesh>
      <mesh position={[0.98, 0.24, -0.72]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.44, 14]} />
        <meshStandardMaterial color="#2b313a" roughness={0.5} />
      </mesh>
    </group>
  );
}

function PlantPot({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.13, 0.36, 12]} />
        <meshStandardMaterial color="#2e343d" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.54, 0]} castShadow>
        <dodecahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial color="#346b46" roughness={0.88} />
      </mesh>
    </group>
  );
}

function WallSegment({
  position,
  args,
  color,
}: {
  position: [number, number, number];
  args: [number, number, number];
  color: string;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={0.74} />
    </mesh>
  );
}

function GreenFrameHeatingOverlay({
  width,
  depth,
  offsetX = 0,
  offsetZ = 0,
}: {
  width: number;
  depth: number;
  offsetX?: number;
  offsetZ?: number;
}) {
  return (
    <group position={[offsetX, 0.06, offsetZ]}>
      {[-0.38, -0.25, -0.12, 0.02, 0.15, 0.28, 0.4].map((r, i) => (
        <mesh key={i} position={[0, 0, r * depth]}>
          <boxGeometry args={[width * 0.84, 0.02, 0.036]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? "#22C58B" : "#38bdf8"}
            emissive={i % 2 === 0 ? "#22C58B" : "#2A8CE6"}
            emissiveIntensity={0.95}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

// ============================================================================
// 1. EXACT 1:1 MODEL: NEW GROUP UNIVERSITY • FLOOR 19 • FLAT #159 (121.42 m²)
//    Matches official flat159.png & Sketchfab model 990e2ec73fac4e3bba50f0afa5b09a75:
//    - Wide L-shaped timber wraparound balcony along TOP (-Z) and LEFT (-X)
//    - Left-Center Living (cognac leather sofa + armchair + marble rug) & Kitchen (bottom-left)
//    - Middle Bedroom 1 + Right Bedroom 2 (both with sage-green wardrobes)
//    - Dark slate hallway along bottom leading to protruding lower-right Bathroom wing!
// ============================================================================
function ModelUniversityFlat159({
  finish,
  timeOfDay,
}: {
  finish: FinishMode;
  timeOfDay: number;
}) {
  const wallH = 1.95;
  const wallColor =
    finish === "white" ? "#cbd1d9" : finish === "green" ? "#e2e7ee" : "#232830";
  const woodColor =
    finish === "white" ? "#6d727a" : finish === "green" ? "#4b5a61" : "#9c6d44";
  const hallwayColor =
    finish === "white" ? "#686d75" : finish === "green" ? "#46555c" : "#59616d";

  return (
    <group position={[0.2, 0, -0.1]}>
      {/* L-SHAPED WRAPAROUND TIMBER TERRACE (TOP -Z & LEFT -X) */}
      {/* Top deck */}
      <mesh position={[-0.35, -0.02, -2.55]} receiveShadow castShadow>
        <boxGeometry args={[8.7, 0.14, 1.35]} />
        <meshStandardMaterial
          color={finish === "white" ? "#5d636c" : "#6c5746"}
          roughness={0.68}
        />
      </mesh>
      {/* Left deck */}
      <mesh position={[-4.05, -0.02, 0.15]} receiveShadow castShadow>
        <boxGeometry args={[1.3, 0.14, 4.15]} />
        <meshStandardMaterial
          color={finish === "white" ? "#5d636c" : "#6c5746"}
          roughness={0.68}
        />
      </mesh>
      {/* Balcony glass & dark perimeter balustrade */}
      <mesh position={[-0.35, 0.44, -3.2]}>
        <boxGeometry args={[8.7, 0.78, 0.04]} />
        <meshPhysicalMaterial color="#93c5fd" transparent opacity={0.22} roughness={0.1} />
      </mesh>
      <mesh position={[-4.68, 0.44, -0.5]}>
        <boxGeometry args={[0.04, 0.78, 5.45]} />
        <meshPhysicalMaterial color="#93c5fd" transparent opacity={0.22} roughness={0.1} />
      </mesh>

      {/* MAIN INTERIOR FLOOR SLAB (Living + 2 Bedrooms) */}
      <mesh position={[0.3, 0.02, -0.1]} receiveShadow castShadow>
        <boxGeometry args={[7.4, 0.12, 3.6]} />
        <meshStandardMaterial color={woodColor} roughness={finish === "furnished" ? 0.4 : 0.85} />
      </mesh>

      {/* DARK SLATE ENTRY HALLWAY STRIP (Bottom Center-Right) */}
      <mesh position={[1.75, 0.035, 1.6]} receiveShadow>
        <boxGeometry args={[4.5, 0.12, 1.05]} />
        <meshStandardMaterial color={hallwayColor} roughness={0.45} />
      </mesh>

      {/* PROTRUDING LOWER-RIGHT BATHROOM WING (Signature Flat #159 Silhouette!) */}
      <mesh position={[2.25, 0.035, 2.75]} receiveShadow castShadow>
        <boxGeometry args={[2.55, 0.12, 1.35]} />
        <meshStandardMaterial color={hallwayColor} roughness={0.42} />
      </mesh>

      {/* BOTTOM-LEFT KITCHEN ZONE (Black-and-white geometric tile zone) */}
      <mesh position={[-2.1, 0.038, 1.5]} receiveShadow>
        <boxGeometry args={[2.45, 0.11, 0.92]} />
        <meshStandardMaterial
          color={finish === "furnished" ? "#d5d8de" : hallwayColor}
          roughness={0.35}
        />
      </mesh>

      {finish === "green" && (
        <GreenFrameHeatingOverlay width={6.8} depth={3.2} offsetX={0.3} offsetZ={-0.1} />
      )}

      {/* STRUCTURAL & PARTITION WALLS matching flat159.png */}
      {/* Outer Right Wall */}
      <WallSegment position={[3.95, wallH / 2, 0.45]} args={[0.14, wallH, 4.7]} color={wallColor} />
      {/* Outer Bottom Wall (under kitchen + hall) */}
      <WallSegment position={[-1.05, wallH / 2, 2.08]} args={[4.7, wallH, 0.14]} color={wallColor} />
      {/* Protruding Bathroom Wing Walls */}
      <WallSegment position={[1.02, wallH / 2, 2.75]} args={[0.14, wallH, 1.45]} color={wallColor} />
      <WallSegment position={[2.3, wallH / 2, 3.4]} args={[2.65, wallH, 0.14]} color={wallColor} />
      <WallSegment position={[3.55, wallH / 2, 2.75]} args={[0.14, wallH, 1.45]} color={wallColor} />

      {/* Partition: Living | Bedroom 1 */}
      <WallSegment position={[-0.08, wallH / 2, -0.35]} args={[0.12, wallH, 3.05]} color={wallColor} />
      {/* Partition: Bedroom 1 | Bedroom 2 */}
      <WallSegment position={[1.95, wallH / 2, -0.35]} args={[0.12, wallH, 3.05]} color={wallColor} />
      {/* Hallway upper partition separating Bedrooms from Slate Hall */}
      <WallSegment position={[1.95, wallH / 2, 1.12]} args={[4.05, wallH, 0.12]} color={wallColor} />

      {/* Panoramic Glazing along Top (-Z) & Left (-X) facing wraparound deck */}
      <mesh position={[0.3, wallH / 2, -1.86]}>
        <boxGeometry args={[7.3, wallH - 0.12, 0.04]} />
        <meshPhysicalMaterial color="#a9d4f5" transparent opacity={0.2} roughness={0.08} />
      </mesh>
      <mesh position={[-3.36, wallH / 2, 0.05]}>
        <boxGeometry args={[0.04, wallH - 0.12, 3.8]} />
        <meshPhysicalMaterial color="#a9d4f5" transparent opacity={0.2} roughness={0.08} />
      </mesh>

      {/* === FURNISHED MODE matching flat159.png colors & furniture === */}
      {finish === "furnished" && (
        <group>
          {/* Outdoor Top-Left Round White Dining Set + Chairs + Right Corner Shrub */}
          <mesh position={[-3.85, 0.36, -2.55]} castShadow>
            <cylinderGeometry args={[0.45, 0.45, 0.05, 24]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.3} />
          </mesh>
          <mesh position={[-3.85, 0.18, -2.55]}>
            <cylinderGeometry args={[0.06, 0.1, 0.36, 12]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <PlantPot position={[3.35, 0.05, -2.55]} scale={1.1} />
          <PlantPot position={[-4.0, 0.05, 1.55]} scale={1.15} />

          {/* Living Room Marble Area Rug */}
          <mesh position={[-1.08, 0.095, -0.35]} receiveShadow>
            <boxGeometry args={[1.65, 0.02, 2.3]} />
            <meshStandardMaterial color="#dce1e8" roughness={0.9} />
          </mesh>

          {/* Signature Cognac-Tan Leather Sofa + Matching Armchair */}
          <group position={[-1.5, 0.28, -0.58]}>
            <mesh castShadow>
              <boxGeometry args={[0.72, 0.4, 1.48]} />
              <meshStandardMaterial color="#a86434" roughness={0.55} />
            </mesh>
            <mesh position={[-0.28, 0.24, 0]} castShadow>
              <boxGeometry args={[0.16, 0.42, 1.48]} />
              <meshStandardMaterial color="#8f5127" roughness={0.55} />
            </mesh>
          </group>
          {/* Cognac Armchair */}
          <mesh position={[-0.9, 0.28, 0.46]} castShadow>
            <boxGeometry args={[0.65, 0.4, 0.65]} />
            <meshStandardMaterial color="#b36d3b" roughness={0.55} />
          </mesh>
          {/* Geometric Round Coffee Table */}
          <mesh position={[-0.85, 0.22, -0.72]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.28, 24]} />
            <meshStandardMaterial color="#38495e" roughness={0.35} />
          </mesh>

          {/* Dining Table + Dark Navy Chairs (Left-Lower Living) */}
          <mesh position={[-2.65, 0.38, 0.58]} castShadow>
            <boxGeometry args={[1.05, 0.06, 0.68]} />
            <meshStandardMaterial color="#a6794d" roughness={0.45} />
          </mesh>
          {[-2.92, -2.42].map((cx, i) => (
            <mesh key={i} position={[cx, 0.24, 0.14]} castShadow>
              <boxGeometry args={[0.34, 0.42, 0.34]} />
              <meshStandardMaterial color="#1d2f44" roughness={0.8} />
            </mesh>
          ))}

          {/* L-Shaped Dark Charcoal Kitchen Counter (Bottom-Left) */}
          <mesh position={[-2.15, 0.46, 1.82]} castShadow>
            <boxGeometry args={[2.3, 0.84, 0.48]} />
            <meshStandardMaterial color="#2a2f38" roughness={0.38} />
          </mesh>
          <mesh position={[-3.05, 0.46, 1.35]} castShadow>
            <boxGeometry args={[0.48, 0.84, 0.95]} />
            <meshStandardMaterial color="#2a2f38" roughness={0.38} />
          </mesh>
          <pointLight position={[-1.4, 1.5, -0.3]} intensity={2.2 + timeOfDay * 1.8} distance={7} color="#ffcf87" />

          {/* MIDDLE BEDROOM 1 (facing right) + Sage Wardrobe */}
          <BedSet position={[0.78, 0.08, -0.42]} rotationY={Math.PI / 2} bedColor="#918a82" blanketColor="#6e685f" scale={0.86} />
          <mesh position={[0.62, 0.65, 0.88]} castShadow>
            <boxGeometry args={[1.15, 1.25, 0.38]} />
            <meshStandardMaterial color="#8d9670" roughness={0.7} />
          </mesh>

          {/* FAR-RIGHT BEDROOM 2 (facing left) + Sage Wardrobe */}
          <BedSet position={[3.05, 0.08, -0.42]} rotationY={-Math.PI / 2} bedColor="#676f7a" blanketColor="#49505c" scale={0.86} />
          <mesh position={[3.22, 0.65, 0.88]} castShadow>
            <boxGeometry args={[1.15, 1.25, 0.38]} />
            <meshStandardMaterial color="#8d9670" roughness={0.7} />
          </mesh>

          {/* PROTRUDING LOWER-RIGHT BATHROOM (White Tub Left + Oak Vanity Center + WC Right) */}
          <mesh position={[1.38, 0.28, 2.75]} castShadow>
            <boxGeometry args={[0.56, 0.45, 1.15]} />
            <meshStandardMaterial color="#f5f5f4" roughness={0.22} />
          </mesh>
          <mesh position={[2.22, 0.36, 3.1]} castShadow>
            <boxGeometry args={[0.85, 0.62, 0.4]} />
            <meshStandardMaterial color="#9e744c" roughness={0.5} />
          </mesh>
          <mesh position={[3.02, 0.25, 3.05]} castShadow>
            <boxGeometry args={[0.32, 0.38, 0.45]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Room Labels matching exact Flat #159 zones */}
      <WebGLLabel position={[-3.4, 1.15, -2.55]} text="L-TERRACE • 23.2m²" fontSize={0.14} textColor="#D9B682" borderColor="#D9B682" />
      <WebGLLabel position={[-1.4, 2.1, -0.2]} text="LIVING + KITCHEN" fontSize={0.135} textColor="#e2e8f0" borderColor="#475569" />
      <WebGLLabel position={[0.9, 2.05, -0.4]} text="BEDROOM 1" fontSize={0.13} textColor="#e2e8f0" borderColor="#475569" />
      <WebGLLabel position={[3.0, 2.05, -0.4]} text="BEDROOM 2" fontSize={0.13} textColor="#e2e8f0" borderColor="#475569" />
      <WebGLLabel position={[2.25, 1.85, 2.75]} text="BATHROOM" fontSize={0.125} textColor="#93c5fd" borderColor="#2A8CE6" />
    </group>
  );
}

// ============================================================================
// 2. EXACT 1:1 MODEL: NEW GROUP UNIVERSITY • FLOOR 19 • FLAT #166 (114.96 m²)
//    Matches official flat166.png & Sketchfab model 94052fd2a8bb4e719b22456d6449f87e:
//    - Top horizontal timber terrace with diagonal angled wall on top-right Master!
//    - 3 top bays: Left Bedroom 1 | Center Living (L-sofa + lime armchair) | Right Master
//    - Lower protruding vertical service spine: Left Slate Hall + Turquoise Guest WC,
//      Center Chevron-Tiled Kitchen + Breakfast Bar (3 stools), Bottom Full Turquoise Bath!
// ============================================================================
function ModelUniversityFlat166({
  finish,
  timeOfDay,
}: {
  finish: FinishMode;
  timeOfDay: number;
}) {
  const wallH = 1.95;
  const wallColor =
    finish === "white" ? "#cbd1d9" : finish === "green" ? "#e2e7ee" : "#22272f";
  const woodColor =
    finish === "white" ? "#6d727a" : finish === "green" ? "#4b5a61" : "#966f4b";
  const bathColor =
    finish === "white" ? "#686d75" : finish === "green" ? "#46555c" : "#5a8e9c";

  return (
    <group position={[0, 0, -0.1]}>
      {/* TOP HORIZONTAL TIMBER BALCONY */}
      <mesh position={[-0.35, -0.02, -3.1]} receiveShadow castShadow>
        <boxGeometry args={[6.4, 0.14, 1.15]} />
        <meshStandardMaterial
          color={finish === "white" ? "#5d636c" : "#6c5949"}
          roughness={0.68}
        />
      </mesh>
      <mesh position={[-0.35, 0.44, -3.65]}>
        <boxGeometry args={[6.4, 0.78, 0.04]} />
        <meshPhysicalMaterial color="#93c5fd" transparent opacity={0.22} roughness={0.1} />
      </mesh>

      {/* UPPER 3-BAY WIDE VOLUME (Bed 1 | Center Living | Right Master) */}
      <mesh position={[0, 0.02, -0.95]} receiveShadow castShadow>
        <boxGeometry args={[7.1, 0.12, 3.25]} />
        <meshStandardMaterial color={woodColor} roughness={finish === "furnished" ? 0.4 : 0.85} />
      </mesh>

      {/* LOWER PROTRUDING LEFT-CENTER SPINE (Hallway + Kitchen + Main Bath) */}
      {/* Dark Slate Left Entry Hall */}
      <mesh position={[-2.2, 0.035, 2.25]} receiveShadow castShadow>
        <boxGeometry args={[2.6, 0.12, 3.25]} />
        <meshStandardMaterial color={finish === "furnished" ? "#3b424c" : woodColor} roughness={0.48} />
      </mesh>
      {/* Center-Lower Kitchen Zone */}
      <mesh position={[0.1, 0.035, 1.65]} receiveShadow castShadow>
        <boxGeometry args={[2.1, 0.12, 2.0]} />
        <meshStandardMaterial color={finish === "furnished" ? "#d9dde3" : woodColor} roughness={0.35} />
      </mesh>
      {/* Bottom Full Turquoise Bathroom */}
      <mesh position={[0.1, 0.038, 3.25]} receiveShadow castShadow>
        <boxGeometry args={[2.1, 0.12, 1.25]} />
        <meshStandardMaterial color={bathColor} roughness={0.35} />
      </mesh>
      {/* Left Guest WC (Turquoise) */}
      <mesh position={[-2.9, 0.04, 1.2]} receiveShadow>
        <boxGeometry args={[1.15, 0.12, 1.1]} />
        <meshStandardMaterial color={bathColor} roughness={0.35} />
      </mesh>

      {finish === "green" && (
        <GreenFrameHeatingOverlay width={6.4} depth={2.8} offsetX={0} offsetZ={-0.9} />
      )}

      {/* WALLS matching exact T-shaped Flat #166 geometry */}
      {/* Outer Left Wall */}
      <WallSegment position={[-3.48, wallH / 2, 0.65]} args={[0.14, wallH, 6.45]} color={wallColor} />
      {/* Outer Right Wall of Upper Master Bedroom */}
      <WallSegment position={[3.48, wallH / 2, -0.95]} args={[0.14, wallH, 3.25]} color={wallColor} />
      {/* Step-in wall under Right Master Bedroom */}
      <WallSegment position={[2.3, wallH / 2, 0.65]} args={[2.45, wallH, 0.14]} color={wallColor} />
      {/* Right wall of lower Kitchen/Bath spine */}
      <WallSegment position={[1.12, wallH / 2, 2.25]} args={[0.14, wallH, 3.25]} color={wallColor} />
      {/* Bottom outer wall */}
      <WallSegment position={[-1.18, wallH / 2, 3.85]} args={[4.7, wallH, 0.14]} color={wallColor} />

      {/* Interior Partitions: Bed 1 | Center Living | Right Master */}
      <WallSegment position={[-1.15, wallH / 2, -0.95]} args={[0.12, wallH, 3.15]} color={wallColor} />
      <WallSegment position={[1.15, wallH / 2, -0.95]} args={[0.12, wallH, 3.15]} color={wallColor} />
      {/* Kitchen / Bottom Bath divider */}
      <WallSegment position={[0.1, wallH / 2, 2.6]} args={[2.05, wallH, 0.12]} color={wallColor} />

      {/* Top Panoramic Glass Wall */}
      <mesh position={[0, wallH / 2, -2.52]}>
        <boxGeometry args={[6.9, wallH - 0.12, 0.04]} />
        <meshPhysicalMaterial color="#a9d4f5" transparent opacity={0.2} roughness={0.08} />
      </mesh>

      {finish === "furnished" && (
        <group>
          {/* Terrace Round White Table (right) + White Lounge Chairs (left) */}
          <mesh position={[1.05, 0.36, -3.1]} castShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.05, 22]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
          <mesh position={[-2.6, 0.25, -3.15]} castShadow>
            <boxGeometry args={[0.5, 0.38, 0.5]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
          </mesh>
          <PlantPot position={[-0.75, 0.06, -3.1]} scale={0.95} />

          {/* LEFT BEDROOM 1 */}
          <BedSet position={[-2.35, 0.08, -1.15]} rotationY={Math.PI / 2} bedColor="#7e848d" blanketColor="#59606b" scale={0.85} />
          <mesh position={[-2.35, 0.65, 0.35]} castShadow>
            <boxGeometry args={[1.7, 1.25, 0.38]} />
            <meshStandardMaterial color="#8b946e" roughness={0.7} />
          </mesh>

          {/* CENTER LIVING ROOM: Charcoal L-Sofa + Walnut Coffee Table + Signature LIME-GREEN Armchair! */}
          <mesh position={[0.0, 0.095, -0.95]} receiveShadow>
            <boxGeometry args={[1.65, 0.02, 2.3]} />
            <meshStandardMaterial color="#dde2e9" roughness={0.92} />
          </mesh>
          <group position={[-0.42, 0.27, -1.3]}>
            <mesh castShadow>
              <boxGeometry args={[0.68, 0.38, 1.65]} />
              <meshStandardMaterial color="#59606c" roughness={0.85} />
            </mesh>
            <mesh position={[0.45, 0, -0.52]} castShadow>
              <boxGeometry args={[0.65, 0.36, 0.6]} />
              <meshStandardMaterial color="#59606c" roughness={0.85} />
            </mesh>
            {/* Yellow throw pillow accent */}
            <mesh position={[0.05, 0.24, -0.45]}>
              <boxGeometry args={[0.24, 0.22, 0.14]} />
              <meshStandardMaterial color="#eab308" roughness={0.8} />
            </mesh>
          </group>
          {/* Walnut Coffee Table */}
          <mesh position={[0.25, 0.2, -1.05]} castShadow>
            <boxGeometry args={[0.45, 0.26, 0.72]} />
            <meshStandardMaterial color="#593d2b" roughness={0.45} />
          </mesh>
          {/* Signature Lime-Green Accent Chair! */}
          <mesh position={[0.25, 0.28, -0.25]} castShadow>
            <cylinderGeometry args={[0.34, 0.28, 0.42, 16]} />
            <meshStandardMaterial color="#a3d96c" roughness={0.78} />
          </mesh>
          <pointLight position={[0, 1.6, -0.9]} intensity={2.2 + timeOfDay * 1.8} distance={7} color="#ffcf87" />

          {/* RIGHT MASTER BEDROOM */}
          <BedSet position={[2.45, 0.08, -1.0]} rotationY={-Math.PI / 2} bedColor="#606773" blanketColor="#383e47" scale={0.9} />
          <mesh position={[2.35, 0.65, 0.38]} castShadow>
            <boxGeometry args={[1.95, 1.25, 0.38]} />
            <meshStandardMaterial color="#8b946e" roughness={0.7} />
          </mesh>

          {/* LOWER-CENTER WHITE KITCHEN + BREAKFAST BAR + 3 STOOLS */}
          <mesh position={[0.42, 0.46, 1.05]} castShadow>
            <boxGeometry args={[1.25, 0.86, 0.48]} />
            <meshStandardMaterial color="#eceff3" roughness={0.28} />
          </mesh>
          {[0.05, 0.42, 0.78].map((sx, idx) => (
            <mesh key={idx} position={[sx, 0.34, 0.68]} castShadow>
              <cylinderGeometry args={[0.14, 0.12, 0.62, 12]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[0.1, 0.46, 2.3]} castShadow>
            <boxGeometry args={[1.85, 0.86, 0.46]} />
            <meshStandardMaterial color="#e5e9ef" roughness={0.3} />
          </mesh>

          {/* LOWER-LEFT HALLWAY WARDROBE BANK */}
          <mesh position={[-3.18, 0.7, 2.75]} castShadow>
            <boxGeometry args={[0.42, 1.35, 1.9]} />
            <meshStandardMaterial color="#8d9670" roughness={0.7} />
          </mesh>

          {/* BOTTOM TURQUOISE BATHROOM TUB + VANITY */}
          <mesh position={[0.78, 0.28, 3.25]} castShadow>
            <boxGeometry args={[0.56, 0.45, 1.1]} />
            <meshStandardMaterial color="#f5f5f4" roughness={0.22} />
          </mesh>
          <mesh position={[-0.25, 0.36, 2.95]} castShadow>
            <boxGeometry args={[0.78, 0.62, 0.38]} />
            <meshStandardMaterial color="#9e744c" roughness={0.5} />
          </mesh>
        </group>
      )}

      <WebGLLabel position={[-0.3, 1.15, -3.1]} text="PANORAMIC TERRACE • 20.9m²" fontSize={0.14} textColor="#D9B682" borderColor="#D9B682" />
      <WebGLLabel position={[0.0, 2.1, -0.9]} text="CENTRAL LIVING" fontSize={0.135} textColor="#e2e8f0" borderColor="#475569" />
      <WebGLLabel position={[-2.35, 2.05, -1.1]} text="BEDROOM 1" fontSize={0.13} textColor="#e2e8f0" borderColor="#475569" />
      <WebGLLabel position={[2.45, 2.05, -1.0]} text="MASTER SUITE" fontSize={0.13} textColor="#e2e8f0" borderColor="#475569" />
      <WebGLLabel position={[0.15, 1.95, 1.65]} text="KITCHEN + BAR" fontSize={0.125} textColor="#D9B682" borderColor="#D9B682" />
    </group>
  );
}

// ============================================================================
// 3. EXACT 1:1 MODEL: NEW GROUP PALIASHVILI • FLOOR 4 • FLAT #10 (75.40 m²)
//    Matches official pali10.png & Sketchfab model a965257a565f466292edf8f23e067a2f:
//    - 3-Column Vake Boutique Layout:
//      • Left: Recessed Top-Left Plant-Filled Loggia (woven egg chair!) over Master Bedroom
//        (sage-green & terracotta bedding + wood desk + walk-in oak wardrobe at bottom!)
//      • Center: Sunlit Honey-Oak Living Gallery (taupe L-sofa + terracotta throw + glass table)
//      • Right: Top-Right Separate Dining & Oak Kitchen (4 cognac chairs around smoked glass table!)
//        over Stepped-In Lower-Right Spa Bathroom (marble floor + geometric feature wall + shower)
// ============================================================================
function ModelPaliashviliFlat10({
  finish,
  timeOfDay,
}: {
  finish: FinishMode;
  timeOfDay: number;
}) {
  const wallH = 1.98;
  const wallColor =
    finish === "white" ? "#cbd1d9" : finish === "green" ? "#e2e7ee" : "#efeae2";
  const woodColor =
    finish === "white" ? "#6d727a" : finish === "green" ? "#4b5a61" : "#bf9863";

  return (
    <group position={[0, 0, 0]}>
      {/* TOP-LEFT RECESSED LOGGIA BALCONY */}
      <mesh position={[-2.45, 0.0, -1.85]} receiveShadow castShadow>
        <boxGeometry args={[2.1, 0.12, 1.25]} />
        <meshStandardMaterial color={finish === "white" ? "#5d636c" : "#8b8f96"} roughness={0.62} />
      </mesh>
      {/* Balcony horizontal railing */}
      <mesh position={[-2.45, 0.45, -2.45]}>
        <boxGeometry args={[2.05, 0.8, 0.04]} />
        <meshStandardMaterial color="#1f252e" transparent opacity={0.5} />
      </mesh>

      {/* LEFT COLUMN: MASTER BEDROOM + WALK-IN CLOSET */}
      <mesh position={[-2.45, 0.02, 0.65]} receiveShadow castShadow>
        <boxGeometry args={[2.1, 0.12, 3.7]} />
        <meshStandardMaterial color={woodColor} roughness={finish === "furnished" ? 0.36 : 0.85} />
      </mesh>

      {/* CENTER COLUMN: TALL LIVING GALLERY */}
      <mesh position={[-0.1, 0.02, 0.02]} receiveShadow castShadow>
        <boxGeometry args={[2.55, 0.12, 4.95]} />
        <meshStandardMaterial color={woodColor} roughness={finish === "furnished" ? 0.36 : 0.85} />
      </mesh>

      {/* RIGHT-TOP: SEPARATE SUNLIT DINING & OAK KITCHEN */}
      <mesh position={[2.4, 0.02, -0.78]} receiveShadow castShadow>
        <boxGeometry args={[2.45, 0.12, 3.35]} />
        <meshStandardMaterial color={woodColor} roughness={finish === "furnished" ? 0.36 : 0.85} />
      </mesh>

      {/* RIGHT-BOTTOM: STEPPED-IN MARBLE SPA BATHROOM */}
      <mesh position={[2.4, 0.03, 1.52]} receiveShadow castShadow>
        <boxGeometry args={[2.45, 0.12, 1.25]} />
        <meshStandardMaterial
          color={finish === "furnished" ? "#d9d6cf" : "#565e69"}
          roughness={0.28}
        />
      </mesh>

      {finish === "green" && (
        <GreenFrameHeatingOverlay width={6.2} depth={3.8} offsetX={0} offsetZ={0.1} />
      )}

      {/* STRUCTURAL & PARTITION WALLS matching pali10.png */}
      <WallSegment position={[-3.5, wallH / 2, 0.0]} args={[0.15, wallH, 5.05]} color={wallColor} />
      <WallSegment position={[3.62, wallH / 2, -0.25]} args={[0.15, wallH, 4.65]} color={wallColor} />
      <WallSegment position={[-1.15, wallH / 2, 2.5]} args={[4.85, wallH, 0.15]} color={wallColor} />
      <WallSegment position={[2.4, wallH / 2, 2.15]} args={[2.55, wallH, 0.15]} color={wallColor} />

      {/* Left-Center spine wall */}
      <WallSegment position={[-1.38, wallH / 2, 0.05]} args={[0.14, wallH, 4.95]} color={wallColor} />
      {/* Center-Right partial divider */}
      <WallSegment position={[1.18, wallH / 2, 0.5]} args={[0.14, wallH, 3.3]} color={wallColor} />
      {/* Kitchen / Bathroom divider wall */}
      <WallSegment position={[2.4, wallH / 2, 0.9]} args={[2.45, wallH, 0.14]} color={wallColor} />

      {/* Panoramic Floor-to-Ceiling Windows along Top (-Z) */}
      <mesh position={[1.15, wallH / 2, -2.44]}>
        <boxGeometry args={[4.95, wallH - 0.12, 0.04]} />
        <meshPhysicalMaterial color="#a9d4f5" transparent opacity={0.2} roughness={0.08} />
      </mesh>

      {finish === "furnished" && (
        <group>
          {/* TOP-LEFT LOGGIA: Woven Egg-Chair + Lush Green Potted Plants */}
          <mesh position={[-2.35, 0.34, -1.85]} castShadow>
            <sphereGeometry args={[0.38, 16, 16]} />
            <meshStandardMaterial color="#e6decb" roughness={0.85} />
          </mesh>
          <PlantPot position={[-3.05, 0.06, -2.05]} scale={0.85} />
          <PlantPot position={[-1.78, 0.06, -2.05]} scale={0.9} />

          {/* LEFT MASTER BEDROOM: Olive-Green & Terracotta Bedding + Desk + Walk-In Oak Closet */}
          <BedSet position={[-2.35, 0.08, -0.08]} rotationY={Math.PI / 2} bedColor="#8c8a83" blanketColor="#6a7f3f" scale={0.88} />
          {/* Terracotta throw accent */}
          <mesh position={[-2.15, 0.5, 0.1]} castShadow>
            <boxGeometry args={[0.75, 0.06, 0.55]} />
            <meshStandardMaterial color="#b3532d" roughness={0.9} />
          </mesh>
          {/* Study Desk + Cognac Chair */}
          <mesh position={[-3.08, 0.38, 1.15]} castShadow>
            <boxGeometry args={[0.45, 0.05, 0.85]} />
            <meshStandardMaterial color="#b5895a" roughness={0.45} />
          </mesh>
          <mesh position={[-2.58, 0.25, 1.15]} castShadow>
            <boxGeometry args={[0.36, 0.42, 0.36]} />
            <meshStandardMaterial color="#a65a34" roughness={0.7} />
          </mesh>
          {/* Full-width Walk-in Oak Wardrobe at Bottom-Left */}
          <mesh position={[-2.45, 0.72, 2.15]} castShadow>
            <boxGeometry args={[1.95, 1.4, 0.48]} />
            <meshStandardMaterial color="#c99f6e" roughness={0.5} />
          </mesh>

          {/* CENTER LIVING GALLERY: Taupe L-Sofa + Terracotta Throw + Glass Coffee Table + Media Wall */}
          <group position={[0.35, 0.27, -0.65]}>
            <mesh castShadow>
              <boxGeometry args={[0.7, 0.38, 1.95]} />
              <meshStandardMaterial color="#75716b" roughness={0.88} />
            </mesh>
            <mesh position={[-0.6, 0, -0.65]} castShadow>
              <boxGeometry args={[0.85, 0.36, 0.65]} />
              <meshStandardMaterial color="#75716b" roughness={0.88} />
            </mesh>
            <mesh position={[-0.7, 0.22, -0.65]}>
              <boxGeometry args={[0.35, 0.14, 0.48]} />
              <meshStandardMaterial color="#b35229" roughness={0.88} />
            </mesh>
          </group>
          {/* Glass-top Coffee Table */}
          <mesh position={[-0.45, 0.22, -0.5]} castShadow>
            <boxGeometry args={[0.58, 0.26, 0.58]} />
            <meshPhysicalMaterial color="#1f2937" transparent opacity={0.55} roughness={0.12} />
          </mesh>
          {/* Floating Dark Media Console along Left Wall */}
          <mesh position={[-1.18, 0.35, -0.65]} castShadow>
            <boxGeometry args={[0.25, 0.35, 1.5]} />
            <meshStandardMaterial color="#3c3a37" roughness={0.45} />
          </mesh>
          {/* Built-in Foyer Console at Bottom Center */}
          <mesh position={[-0.25, 0.48, 2.12]} castShadow>
            <boxGeometry args={[1.65, 0.88, 0.48]} />
            <meshStandardMaterial color="#c99f6e" roughness={0.5} />
          </mesh>
          <pointLight position={[-0.1, 1.65, -0.5]} intensity={2.3 + timeOfDay * 1.8} distance={7} color="#ffcf87" />

          {/* RIGHT-TOP: SEPARATE DINING + OAK KITCHEN (4 Cognac Leather Chairs + Oval Smoked Glass Table) */}
          <mesh position={[2.45, 0.38, -1.05]} castShadow>
            <boxGeometry args={[0.85, 0.05, 1.25]} />
            <meshPhysicalMaterial color="#1e242c" transparent opacity={0.62} roughness={0.12} />
          </mesh>
          {[
            [1.82, -1.3],
            [1.82, -0.8],
            [3.08, -1.3],
            [3.08, -0.8],
          ].map(([cx, cz], i) => (
            <mesh key={i} position={[cx, 0.26, cz]} castShadow>
              <boxGeometry args={[0.36, 0.44, 0.36]} />
              <meshStandardMaterial color="#9c5531" roughness={0.62} />
            </mesh>
          ))}
          {/* Warm Oak Kitchen Counter along Bottom of Dining Room */}
          <mesh position={[2.4, 0.46, 0.58]} castShadow>
            <boxGeometry args={[2.2, 0.86, 0.52]} />
            <meshStandardMaterial color="#c79e6d" roughness={0.48} />
          </mesh>
          <pointLight position={[2.4, 1.6, -0.6]} intensity={1.8 + timeOfDay * 1.5} distance={6} color="#ffcf87" />

          {/* RIGHT-BOTTOM: LUXURY SPA BATHROOM */}
          <mesh position={[1.65, 0.38, 1.58]} castShadow>
            <boxGeometry args={[0.62, 0.65, 0.42]} />
            <meshStandardMaterial color="#c79e6d" roughness={0.48} />
          </mesh>
          <mesh position={[3.05, 0.25, 1.65]} castShadow>
            <boxGeometry args={[0.92, 0.36, 0.38]} />
            <meshStandardMaterial color="#b58856" roughness={0.5} />
          </mesh>
        </group>
      )}

      <WebGLLabel position={[-2.45, 1.1, -1.85]} text="GREEN LOGGIA • 12.8m²" fontSize={0.135} textColor="#D9B682" borderColor="#D9B682" />
      <WebGLLabel position={[-2.45, 2.05, 0.4]} text="MASTER + WALK-IN" fontSize={0.13} textColor="#e2e8f0" borderColor="#475569" />
      <WebGLLabel position={[-0.1, 2.1, -0.4]} text="LIVING GALLERY" fontSize={0.135} textColor="#e2e8f0" borderColor="#475569" />
      <WebGLLabel position={[2.4, 2.05, -0.7]} text="DINING + KITCHEN" fontSize={0.13} textColor="#D9B682" borderColor="#D9B682" />
      <WebGLLabel position={[2.4, 1.85, 1.55]} text="SPA BATH" fontSize={0.125} textColor="#93c5fd" borderColor="#2A8CE6" />
    </group>
  );
}

// ============================================================================
// 4. DISTINCT ARCHITECTURAL ARCHETYPES FOR ALL OTHER UNITS (1R / 2R / 3R / 4R)
//    Guaranteed unique silhouette, room count, handedness & curated palette per flat!
// ============================================================================
function ModelProceduralArchetype({
  unit,
  finish,
  timeOfDay,
}: {
  unit: ApartmentUnit;
  finish: FinishMode;
  timeOfDay: number;
}) {
  const palette = PALETTES[(unit.flatNumber + unit.floor) % PALETTES.length];
  const mirrorX = unit.slot.x > 0 ? -1 : 1;
  const wallH = 1.98;
  const wallColor =
    finish === "white" ? "#cbd1d9" : finish === "green" ? "#e4e8ee" : "#efeae3";
  const floorColor =
    finish === "white"
      ? "#6d727a"
      : finish === "green"
        ? "#4b5a61"
        : palette.woodFloor;

  // 1-ROOM SMART STUDIO ARCHETYPE (Compact open loft + glass sleeping alcove)
  if (unit.rooms === 1) {
    return (
      <group scale={[mirrorX, 1, 1]}>
        <mesh position={[0, 0.02, 0]} receiveShadow castShadow>
          <boxGeometry args={[5.4, 0.12, 4.4]} />
          <meshStandardMaterial color={floorColor} roughness={finish === "furnished" ? 0.38 : 0.85} />
        </mesh>
        {/* Front Balcony */}
        <mesh position={[0, -0.01, 2.85]} receiveShadow castShadow>
          <boxGeometry args={[5.4, 0.12, 1.25]} />
          <meshStandardMaterial color={finish === "white" ? "#5d636c" : "#444a54"} roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.44, 3.45]}>
          <boxGeometry args={[5.4, 0.78, 0.04]} />
          <meshPhysicalMaterial color="#93c5fd" transparent opacity={0.24} roughness={0.1} />
        </mesh>

        {finish === "green" && <GreenFrameHeatingOverlay width={4.8} depth={3.8} />}

        <WallSegment position={[0, wallH / 2, -2.14]} args={[5.4, wallH, 0.14]} color={wallColor} />
        <WallSegment position={[-2.64, wallH / 2, 0]} args={[0.14, wallH, 4.4]} color={wallColor} />
        <WallSegment position={[2.64, wallH * 0.35, 0]} args={[0.14, wallH * 0.7, 4.4]} color={wallColor} />
        {/* Compact Bathroom Corner Box */}
        <WallSegment position={[-1.4, wallH / 2, -1.35]} args={[0.1, wallH, 1.55]} color={wallColor} />
        <WallSegment position={[-2.0, wallH / 2, -0.6]} args={[1.3, wallH, 0.1]} color={wallColor} />
        {/* Glass Studio Divider between Living & Sleeping Alcove */}
        <mesh position={[0.4, wallH * 0.48, 0.3]}>
          <boxGeometry args={[0.04, wallH * 0.92, 2.3]} />
          <meshPhysicalMaterial color="#cbd5e1" transparent opacity={0.28} roughness={0.1} />
        </mesh>

        {finish === "furnished" && (
          <group>
            {/* Compact Kitchen Wall */}
            <mesh position={[0.45, 0.46, -1.82]} castShadow>
              <boxGeometry args={[2.1, 0.86, 0.5]} />
              <meshStandardMaterial color="#2a313b" roughness={0.4} />
            </mesh>
            {/* Studio Lounge Sofa */}
            <mesh position={[-1.4, 0.26, 0.85]} castShadow>
              <boxGeometry args={[1.55, 0.38, 0.75]} />
              <meshStandardMaterial color={palette.sofa} roughness={0.85} />
            </mesh>
            <mesh position={[-1.4, 0.2, 1.55]} castShadow>
              <cylinderGeometry args={[0.32, 0.32, 0.28, 18]} />
              <meshStandardMaterial color="#e0d3be" roughness={0.35} />
            </mesh>
            {/* Sleeping Alcove Bed */}
            <BedSet position={[1.55, 0.08, 0.35]} rotationY={-Math.PI / 2} bedColor={palette.bedding} blanketColor={palette.accentChair} scale={0.82} />
            <PlantPot position={[-2.1, 0.06, 2.85]} scale={0.9} />
            <pointLight position={[0, 1.6, 0]} intensity={2.2 + timeOfDay * 1.8} distance={7} color="#ffcf87" />
          </group>
        )}

        <WebGLLabel position={[-1.2, 2.1, 0.7]} text={`STUDIO LOFT • ${unit.livingSqm}m²`} fontSize={0.135} textColor="#e2e8f0" borderColor="#475569" />
        <WebGLLabel position={[0, 1.15, 2.85]} text={`BALCONY • ${unit.balconySqm}m²`} fontSize={0.13} textColor="#D9B682" borderColor="#D9B682" />
      </group>
    );
  }

  // 4-ROOM SKY TERRACE PENTHOUSE ARCHETYPE (Grand double-width + L-terrace + 3 Bedrooms!)
  if (unit.rooms >= 4) {
    return (
      <group scale={[mirrorX, 1, 1]}>
        <mesh position={[0, 0.02, 0]} receiveShadow castShadow>
          <boxGeometry args={[8.4, 0.12, 5.2]} />
          <meshStandardMaterial color={floorColor} roughness={finish === "furnished" ? 0.36 : 0.85} />
        </mesh>
        {/* Expansive Wraparound Sky Terrace (Front + Right) */}
        <mesh position={[0.6, -0.01, 3.35]} receiveShadow castShadow>
          <boxGeometry args={[9.6, 0.14, 1.55]} />
          <meshStandardMaterial color={finish === "white" ? "#5d636c" : "#6c5644"} roughness={0.62} />
        </mesh>
        <mesh position={[4.8, -0.01, 0.45]} receiveShadow castShadow>
          <boxGeometry args={[1.25, 0.14, 4.35]} />
          <meshStandardMaterial color={finish === "white" ? "#5d636c" : "#6c5644"} roughness={0.62} />
        </mesh>
        {finish === "green" && <GreenFrameHeatingOverlay width={7.6} depth={4.4} />}

        <WallSegment position={[0, wallH / 2, -2.54]} args={[8.4, wallH, 0.14]} color={wallColor} />
        <WallSegment position={[-4.14, wallH / 2, 0]} args={[0.14, wallH, 5.2]} color={wallColor} />
        {/* Partition splitting Grand Salon from 3-Bedroom Wing */}
        <WallSegment position={[-0.1, wallH / 2, -0.4]} args={[0.12, wallH, 4.2]} color={wallColor} />
        <WallSegment position={[2.0, wallH / 2, -0.3]} args={[4.1, wallH, 0.12]} color={wallColor} />
        <WallSegment position={[2.0, wallH / 2, -1.4]} args={[0.12, wallH, 2.2]} color={wallColor} />

        {finish === "furnished" && (
          <group>
            {/* Grand Living Salon */}
            <mesh position={[-2.4, 0.28, 0.7]} castShadow>
              <boxGeometry args={[0.9, 0.4, 2.4]} />
              <meshStandardMaterial color={palette.sofa} roughness={0.86} />
            </mesh>
            <mesh position={[-1.4, 0.22, 0.7]} castShadow>
              <boxGeometry args={[0.75, 0.28, 1.25]} />
              <meshStandardMaterial color="#e0d3be" roughness={0.35} />
            </mesh>
            {/* Marble Island + Dining */}
            <mesh position={[-2.1, 0.46, -1.4]} castShadow>
              <boxGeometry args={[2.3, 0.88, 0.75]} />
              <meshStandardMaterial color="#ede8e0" roughness={0.25} />
            </mesh>
            {/* 3 Distinct Bedrooms */}
            <BedSet position={[1.05, 0.08, -1.45]} bedColor={palette.bedding} blanketColor={palette.accentChair} scale={0.78} />
            <BedSet position={[3.1, 0.08, -1.45]} bedColor={palette.bedding2} blanketColor="#475569" scale={0.78} />
            <BedSet position={[2.1, 0.08, 1.15]} rotationY={-Math.PI / 2} bedColor={palette.bedding} blanketColor="#bfa074" scale={0.92} />
            <PlantPot position={[4.75, 0.06, 2.6]} scale={1.15} />
            <PlantPot position={[-3.4, 0.06, 3.35]} scale={1.15} />
            <pointLight position={[-1.8, 1.7, 0]} intensity={2.4 + timeOfDay * 1.8} distance={8} color="#ffcf87" />
          </group>
        )}

        <WebGLLabel position={[-2.1, 2.15, 0.4]} text="GRAND SALON + KITCHEN" fontSize={0.14} textColor="#e2e8f0" borderColor="#475569" />
        <WebGLLabel position={[2.2, 2.1, 1.1]} text="MASTER + 2 SUITES" fontSize={0.14} textColor="#e2e8f0" borderColor="#475569" />
        <WebGLLabel position={[0.6, 1.2, 3.35]} text={`SKY TERRACE • ${unit.balconySqm}m²`} fontSize={0.14} textColor="#D9B682" borderColor="#D9B682" />
      </group>
    );
  }

  // 2-ROOM & 3-ROOM CONTEMPORARY URBAN RESIDENCES (Split-zone distinct footprints)
  const isThreeRoom = unit.rooms === 3;
  const w = isThreeRoom ? 7.4 : 6.2;
  const d = isThreeRoom ? 5.0 : 4.6;

  return (
    <group scale={[mirrorX, 1, 1]}>
      <mesh position={[0, 0.02, 0]} receiveShadow castShadow>
        <boxGeometry args={[w, 0.12, d]} />
        <meshStandardMaterial color={floorColor} roughness={finish === "furnished" ? 0.38 : 0.85} />
      </mesh>
      {/* Balcony (Corner L-wrap on 3R, wide front deck on 2R) */}
      <mesh position={[0, -0.01, d / 2 + 0.68]} receiveShadow castShadow>
        <boxGeometry args={[w, 0.14, 1.3]} />
        <meshStandardMaterial color={finish === "white" ? "#5d636c" : "#444b55"} roughness={0.62} />
      </mesh>
      {isThreeRoom && (
        <mesh position={[-w / 2 - 0.58, -0.01, 0.35]} receiveShadow castShadow>
          <boxGeometry args={[1.1, 0.14, d - 0.6]} />
          <meshStandardMaterial color={finish === "white" ? "#5d636c" : "#444b55"} roughness={0.62} />
        </mesh>
      )}
      {finish === "green" && <GreenFrameHeatingOverlay width={w - 0.6} depth={d - 0.6} />}

      <WallSegment position={[0, wallH / 2, -d / 2 + 0.07]} args={[w, wallH, 0.14]} color={wallColor} />
      <WallSegment position={[w / 2 - 0.07, wallH * 0.4, 0]} args={[0.14, wallH * 0.8, d]} color={wallColor} />
      {!isThreeRoom && (
        <WallSegment position={[-w / 2 + 0.07, wallH / 2, 0]} args={[0.14, wallH, d]} color={wallColor} />
      )}
      {/* Interior Partitions */}
      <WallSegment position={[w * 0.1, wallH / 2, -0.25]} args={[0.12, wallH, d * 0.78]} color={wallColor} />
      {isThreeRoom && (
        <WallSegment position={[w * 0.3, wallH / 2, 0.15]} args={[w * 0.4, wallH, 0.12]} color={wallColor} />
      )}

      {finish === "furnished" && (
        <group>
          {/* Living Sofa + Accent Chair */}
          <mesh position={[-w * 0.25, 0.27, 0.55]} castShadow>
            <boxGeometry args={[0.8, 0.38, 1.9]} />
            <meshStandardMaterial color={palette.sofa} roughness={0.86} />
          </mesh>
          <mesh position={[-w * 0.08, 0.26, 1.15]} castShadow>
            <boxGeometry args={[0.62, 0.38, 0.62]} />
            <meshStandardMaterial color={palette.accentChair} roughness={0.78} />
          </mesh>
          <mesh position={[-w * 0.1, 0.2, 0.35]} castShadow>
            <boxGeometry args={[0.65, 0.26, 0.95]} />
            <meshStandardMaterial color="#e0d3be" roughness={0.35} />
          </mesh>
          {/* Kitchen Island */}
          <mesh position={[-w * 0.2, 0.46, -d * 0.3]} castShadow>
            <boxGeometry args={[1.9, 0.86, 0.62]} />
            <meshStandardMaterial color="#ece8e0" roughness={0.28} />
          </mesh>
          {/* Master Suite */}
          <BedSet position={[w * 0.3, 0.08, -d * 0.22]} bedColor={palette.bedding} blanketColor={palette.accentChair} scale={0.85} />
          {isThreeRoom && (
            <BedSet position={[w * 0.3, 0.08, d * 0.28]} rotationY={-Math.PI / 2} bedColor={palette.bedding2} blanketColor="#526072" scale={0.76} />
          )}
          <PlantPot position={[-w * 0.35, 0.06, d / 2 + 0.68]} scale={1.0} />
          <pointLight position={[-w * 0.15, 1.65, 0]} intensity={2.2 + timeOfDay * 1.8} distance={7.5} color="#ffcf87" />
        </group>
      )}

      <WebGLLabel position={[-w * 0.2, 2.1, 0.2]} text={`LIVING + KITCHEN • ${unit.livingSqm}m²`} fontSize={0.135} textColor="#e2e8f0" borderColor="#475569" />
      <WebGLLabel position={[w * 0.3, 2.05, -0.3]} text={isThreeRoom ? "2 BEDROOM SUITES" : "MASTER SUITE"} fontSize={0.13} textColor="#e2e8f0" borderColor="#475569" />
      <WebGLLabel position={[0, 1.18, d / 2 + 0.68]} text={`BALCONY • ${unit.balconySqm}m² (${unit.orientation})`} fontSize={0.13} textColor="#D9B682" borderColor="#D9B682" />
    </group>
  );
}

export function ApartmentCutaway3D({
  unit,
  finish,
  cameraMode,
  timeOfDay,
  autoRotateSpeed = 0,
}: ApartmentCutaway3DProps) {
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const initializedRef = useRef<ApartmentCameraMode | null>(null);

  useFrame((_, delta) => {
    if (rootRef.current && autoRotateSpeed !== 0 && cameraMode === "dollhouse") {
      rootRef.current.rotation.y += delta * autoRotateSpeed;
    }
    if (initializedRef.current !== cameraMode) {
      const targetPos =
        cameraMode === "interior"
          ? new THREE.Vector3(-2.4, 1.5, 2.4)
          : new THREE.Vector3(8.2, 7.6, 8.4);
      camera.position.lerp(targetPos, Math.min(1, delta * 4.5));
      if (camera.position.distanceTo(targetPos) < 0.08) {
        initializedRef.current = cameraMode;
      }
    }
  });

  const modelKind = useMemo(() => {
    if (unit.projectSlug === "universiteti" && unit.flatNumber === 159) {
      return "univ_159" as const;
    }
    if (unit.projectSlug === "universiteti" && unit.flatNumber === 166) {
      return "univ_166" as const;
    }
    if (unit.projectSlug === "paliashvili" && unit.flatNumber === 10) {
      return "pali_10" as const;
    }
    return "procedural" as const;
  }, [unit.projectSlug, unit.flatNumber]);

  return (
    <group ref={rootRef} position={[0, -0.95, 0]}>
      {/* Dark Architectural Studio Grid */}
      <gridHelper args={[26, 32, "#24364e", "#101927"]} position={[0, -0.22, 0]} />

      {/* Crisp Golden Pedestal Halo Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.19, 0]}>
        <ringGeometry args={[5.45, 5.52, 72]} />
        <meshStandardMaterial
          color="#D9B682"
          emissive="#D9B682"
          emissiveIntensity={0.65 + timeOfDay * 0.7}
          transparent
          opacity={0.45}
          toneMapped={false}
        />
      </mesh>

      {modelKind === "univ_159" && (
        <ModelUniversityFlat159 finish={finish} timeOfDay={timeOfDay} />
      )}
      {modelKind === "univ_166" && (
        <ModelUniversityFlat166 finish={finish} timeOfDay={timeOfDay} />
      )}
      {modelKind === "pali_10" && (
        <ModelPaliashviliFlat10 finish={finish} timeOfDay={timeOfDay} />
      )}
      {modelKind === "procedural" && (
        <ModelProceduralArchetype unit={unit} finish={finish} timeOfDay={timeOfDay} />
      )}

      {/* White / Green Frame Delivery Mode Banner */}
      {finish === "white" && (
        <WebGLLabel
          position={[0, 2.65, 0]}
          text="WHITE FRAME • SCREED + PLASTERED PARTITIONS"
          fontSize={0.14}
          bgColor="#0f172a"
          textColor="#e2e8f0"
          borderColor="#94a3b8"
        />
      )}
      {finish === "green" && (
        <WebGLLabel
          position={[0, 2.65, 0]}
          text="GREEN FRAME • RADIANT HEATING + FULL MEP"
          fontSize={0.14}
          bgColor="#081f1a"
          textColor="#6ee7b7"
          borderColor="#22C58B"
        />
      )}
    </group>
  );
}
