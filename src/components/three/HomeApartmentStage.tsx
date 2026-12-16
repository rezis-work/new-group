"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, MeshReflectorMaterial, Sparkles } from "@react-three/drei";
import { ArchitecturalLighting } from "./ArchitecturalLighting";
import {
  ApartmentCutaway3D,
  type FinishMode,
  type ApartmentCameraMode,
} from "./ApartmentCutaway3D";
import { FloorPlate3D } from "./FloorPlate3D";
import type { ApartmentUnit } from "@/data/projects";

interface HomeApartmentStageProps {
  mode: "cutaway" | "floorplate";
  unit: ApartmentUnit;
  floorUnits: ApartmentUnit[];
  finish: FinishMode;
  cameraMode: ApartmentCameraMode;
  timeOfDay: number;
  onSelectFloorUnit: (u: ApartmentUnit) => void;
}

export function HomeApartmentStage({
  mode,
  unit,
  floorUnits,
  finish,
  cameraMode,
  timeOfDay,
  onSelectFloorUnit,
}: HomeApartmentStageProps) {
  return (
    <div className="relative w-full h-full isolate overflow-hidden z-0">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{
          position: mode === "floorplate" ? [0.4, 9.2, 6.2] : [7.6, 6.4, 7.8],
          fov: 38,
          near: 0.1,
          far: 120,
        }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <ArchitecturalLighting
            timeOfDay={Math.min(timeOfDay, 0.52)}
            enableBloom
          />

          {/* Mirror-reflective studio floor catching apartment warm interior glow */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.25, 0]} receiveShadow>
            <planeGeometry args={[55, 55]} />
            <MeshReflectorMaterial
              blur={[280, 90]}
              resolution={512}
              mixBlur={0.92}
              mixStrength={1.25}
              roughness={0.4}
              depthScale={0.8}
              color="#090f18"
              metalness={0.62}
              mirror={0.55}
            />
          </mesh>

          {mode === "cutaway" ? (
            <ApartmentCutaway3D
              key={unit.id}
              unit={unit}
              finish={finish}
              cameraMode={cameraMode}
              timeOfDay={timeOfDay}
              autoRotateSpeed={0.07}
            />
          ) : (
            <FloorPlate3D
              floor={unit.floor}
              units={floorUnits}
              selectedUnitId={unit.id}
              hoveredUnitId={null}
              onHoverUnit={() => {}}
              onSelectUnit={onSelectFloorUnit}
            />
          )}

          <Sparkles
            count={32}
            scale={[12, 6, 12]}
            size={1.4}
            speed={0.22}
            opacity={0.42}
            color="#D9B682"
          />

          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.055}
            enablePan={false}
            minDistance={4.2}
            maxDistance={18}
            minPolarAngle={0.18}
            maxPolarAngle={Math.PI * 0.47}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
