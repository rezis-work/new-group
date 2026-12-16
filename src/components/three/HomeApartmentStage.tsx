"use client";

import { Suspense, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, MeshReflectorMaterial, Sparkles } from "@react-three/drei";
import { Move3d, Lock } from "lucide-react";
import { ArchitecturalLighting } from "./ArchitecturalLighting";
import {
  ApartmentCutaway3D,
  type FinishMode,
  type ApartmentCameraMode,
} from "./ApartmentCutaway3D";
import { FloorPlate3D } from "./FloorPlate3D";
import type { ApartmentUnit } from "@/data/projects";
import {
  useCanvasVisibility,
  useIsMobileOrTouch,
} from "@/hooks/useMobileAndVisibility";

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
  const containerRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobileOrTouch();
  const { inView, hasEntered } = useCanvasVisibility(containerRef, "350px 0px");
  const [mobileOrbitUnlocked, setMobileOrbitUnlocked] = useState(false);

  const allowOrbit = !isMobile || mobileOrbitUnlocked;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-[440px] isolate overflow-hidden z-0"
    >
      {/* Mobile Touch-Scroll Guard Toggle */}
      {isMobile && (
        <button
          type="button"
          onClick={() => setMobileOrbitUnlocked((v) => !v)}
          className={`absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono-tech border backdrop-blur-md transition-colors cursor-pointer ${
            mobileOrbitUnlocked
              ? "bg-[#D9B682] text-[#080C12] border-[#D9B682] font-bold shadow-lg"
              : "bg-[#080C12]/80 text-slate-200 border-white/20"
          }`}
        >
          {mobileOrbitUnlocked ? (
            <>
              <Lock className="w-3.5 h-3.5" />
              <span>Done Orbiting</span>
            </>
          ) : (
            <>
              <Move3d className="w-3.5 h-3.5 text-[#D9B682]" />
              <span>Orbit 3D</span>
            </>
          )}
        </button>
      )}

      <div
        className={`w-full h-full min-h-[440px] ${
          allowOrbit ? "" : "pointer-events-none touch-pan-y"
        }`}
      >
        {hasEntered ? (
          <Canvas
            frameloop={inView ? "always" : "never"}
            shadows={!isMobile}
            dpr={isMobile ? [1, 1.25] : [1, 1.75]}
            style={{
              pointerEvents: allowOrbit ? "auto" : "none",
              touchAction: allowOrbit ? "none" : "pan-y",
            }}
            camera={{
              position: mode === "floorplate" ? [0.4, 9.2, 6.2] : [7.6, 6.4, 7.8],
              fov: 38,
              near: 0.1,
              far: 120,
            }}
            gl={{
              antialias: !isMobile,
              powerPreference: "high-performance",
            }}
          >
            <Suspense fallback={null}>
              <ArchitecturalLighting
                timeOfDay={Math.min(timeOfDay, 0.52)}
                enableBloom={!isMobile}
                isMobile={isMobile}
              />

              {/* Studio floor: full reflector on desktop, crisp metallic satin on mobile */}
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -1.25, 0]}
                receiveShadow={!isMobile}
              >
                <planeGeometry args={[55, 55]} />
                {isMobile ? (
                  <meshStandardMaterial
                    color="#0b121e"
                    metalness={0.78}
                    roughness={0.26}
                  />
                ) : (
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
                )}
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
                count={isMobile ? 12 : 32}
                scale={[12, 6, 12]}
                size={1.4}
                speed={0.22}
                opacity={0.42}
                color="#D9B682"
              />

              <OrbitControls
                makeDefault
                enabled={allowOrbit}
                enableDamping
                dampingFactor={0.055}
                enablePan={false}
                enableZoom={false}
                minDistance={4.2}
                maxDistance={18}
                minPolarAngle={0.18}
                maxPolarAngle={Math.PI * 0.47}
              />
            </Suspense>
          </Canvas>
        ) : (
          <div className="w-full h-full min-h-[440px] bg-[#070b12] flex items-center justify-center text-xs font-mono-tech text-slate-400">
            Preparing 3D Apartment Studio...
          </div>
        )}
      </div>
    </div>
  );
}
