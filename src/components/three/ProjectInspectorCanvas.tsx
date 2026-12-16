"use client";

import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, MeshReflectorMaterial, Sparkles } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { ArchitecturalLighting } from "./ArchitecturalLighting";
import { ProceduralTower } from "./ProceduralTower";
import { FloorPlate3D } from "./FloorPlate3D";
import {
  ApartmentCutaway3D,
  type FinishMode,
  type ApartmentCameraMode,
} from "./ApartmentCutaway3D";
import type { ProjectData, ApartmentUnit } from "@/data/projects";
import {
  useCanvasVisibility,
  useIsMobileOrTouch,
} from "@/hooks/useMobileAndVisibility";

export type InspectorStage = "tower" | "floor" | "unit";
export type TowerCameraPreset = "facade" | "aerial" | "courtyard";

interface ProjectInspectorCanvasProps {
  project: ProjectData;
  inventory: ApartmentUnit[];
  stage: InspectorStage;
  timeOfDay: number;
  xrayMode: boolean;
  cameraPreset: TowerCameraPreset;
  hoveredFloor: number | null;
  selectedFloor: number | null;
  selectedUnit: ApartmentUnit | null;
  hoveredUnit: ApartmentUnit | null;
  finishMode: FinishMode;
  apartmentCameraMode: ApartmentCameraMode;
  onHoverFloor: (f: number | null) => void;
  onSelectFloor: (f: number) => void;
  onHoverUnit: (u: ApartmentUnit | null) => void;
  onSelectUnit: (u: ApartmentUnit) => void;
}

function StageCameraRig({
  stage,
  cameraPreset,
  floors,
}: {
  stage: InspectorStage;
  cameraPreset: TowerCameraPreset;
  floors: number;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const animating = useRef(true);

  useEffect(() => {
    animating.current = true;
  }, [stage, cameraPreset]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    const scale = floors > 14 ? 1.25 : 0.95;

    let targetCam = new THREE.Vector3(8.8 * scale, 4.2 * scale, 10.2 * scale);
    let targetLook = new THREE.Vector3(0, 0.4, 0);

    if (stage === "tower") {
      if (cameraPreset === "aerial") {
        targetCam = new THREE.Vector3(7.5 * scale, 11.2 * scale, 8.2 * scale);
        targetLook = new THREE.Vector3(0, 0.2, 0);
      } else if (cameraPreset === "courtyard") {
        targetCam = new THREE.Vector3(-7.4 * scale, 1.8, 8.8 * scale);
        targetLook = new THREE.Vector3(0, 1.0, 0);
      } else {
        targetCam = new THREE.Vector3(8.5 * scale, 3.6 * scale, 9.8 * scale);
        targetLook = new THREE.Vector3(0, 0.4, 0);
      }
    } else if (stage === "floor") {
      targetCam = new THREE.Vector3(0.4, 9.2, 6.2);
      targetLook = new THREE.Vector3(0, -0.3, 0);
    } else if (stage === "unit") {
      targetCam = new THREE.Vector3(7.2, 6.4, 7.4);
      targetLook = new THREE.Vector3(0, -0.2, 0);
    }

    camera.position.lerp(targetCam, Math.min(1, delta * 4.5));
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLook, Math.min(1, delta * 5));
      controlsRef.current.update();
    }

    if (camera.position.distanceTo(targetCam) < 0.08) {
      animating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      minDistance={3.5}
      maxDistance={26}
      minPolarAngle={0.14}
      maxPolarAngle={Math.PI * 0.49}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
}

export function ProjectInspectorCanvas({
  project,
  inventory,
  stage,
  timeOfDay,
  xrayMode,
  cameraPreset,
  hoveredFloor,
  selectedFloor,
  selectedUnit,
  hoveredUnit,
  finishMode,
  apartmentCameraMode,
  onHoverFloor,
  onSelectFloor,
  onHoverUnit,
  onSelectUnit,
}: ProjectInspectorCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobileOrTouch();
  const { inView } = useCanvasVisibility(containerRef, "200px 0px");

  const floorUnits = selectedFloor
    ? inventory.filter((u) => u.floor === selectedFloor)
    : [];

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full isolate overflow-hidden z-0"
    >
      <Canvas
        frameloop={inView ? "always" : "never"}
        shadows={!isMobile}
        dpr={isMobile ? [1, 1.25] : [1, 1.75]}
        camera={{ position: [9.5, 4.2, 11], fov: 38, near: 0.1, far: 140 }}
        gl={{ antialias: !isMobile, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <ArchitecturalLighting
            timeOfDay={stage === "unit" ? Math.min(timeOfDay, 0.45) : timeOfDay}
            enableBloom={!isMobile}
            isMobile={isMobile}
          />

          {stage === "tower" && (
            <>
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -4.44, 0]}
                receiveShadow={!isMobile}
              >
                <planeGeometry args={[70, 70]} />
                {isMobile ? (
                  <meshStandardMaterial
                    color="#0b121e"
                    metalness={0.78}
                    roughness={0.25}
                  />
                ) : (
                  <MeshReflectorMaterial
                    blur={[260, 80]}
                    resolution={512}
                    mixBlur={0.9}
                    mixStrength={timeOfDay > 0.45 ? 1.7 : 0.95}
                    roughness={0.38}
                    depthScale={0.85}
                    color="#0a1019"
                    metalness={0.65}
                    mirror={0.6}
                  />
                )}
              </mesh>
              <gridHelper
                args={[46, isMobile ? 28 : 40, "#1d2f47", "#0f1826"]}
                position={[0, -4.4, 0]}
              />
              <ProceduralTower
                project={project}
                inventory={inventory}
                timeOfDay={timeOfDay}
                xrayMode={xrayMode}
                interactiveFloors
                hoveredFloor={hoveredFloor}
                selectedFloor={null}
                onHoverFloor={onHoverFloor}
                onSelectFloor={onSelectFloor}
                compact
                kineticReveal
              />
              <Sparkles
                count={isMobile ? 16 : 42}
                scale={[16, 12, 16]}
                size={1.6}
                speed={0.28}
                opacity={0.45}
                color={xrayMode ? "#22C58B" : "#D9B682"}
              />
            </>
          )}

          {stage === "floor" && selectedFloor !== null && (
            <FloorPlate3D
              floor={selectedFloor}
              units={floorUnits}
              selectedUnitId={selectedUnit?.id ?? null}
              hoveredUnitId={hoveredUnit?.id ?? null}
              onHoverUnit={onHoverUnit}
              onSelectUnit={onSelectUnit}
            />
          )}

          {stage === "unit" && selectedUnit && (
            <ApartmentCutaway3D
              key={selectedUnit.id}
              unit={selectedUnit}
              finish={finishMode}
              cameraMode={apartmentCameraMode}
              timeOfDay={timeOfDay}
            />
          )}

          <StageCameraRig
            stage={stage}
            cameraPreset={cameraPreset}
            floors={project.floors}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
