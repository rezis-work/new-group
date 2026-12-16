"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Line, Billboard, Text } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { PROJECTS, type ProjectData, type ProjectStatus } from "@/data/projects";
import type { Lang } from "@/data/translations";
import { Move3d, Lock } from "lucide-react";
import { WebGLLabel } from "./WebGLLabel";
import {
  useCanvasVisibility,
  useIsMobileOrTouch,
} from "@/hooks/useMobileAndVisibility";

interface TbilisiMap3DProps {
  lang: Lang;
  filter: "ALL" | ProjectStatus;
  selectedSlug: string;
  onSelectProject: (project: ProjectData) => void;
}

/**
 * Real Tbilisi GPS -> 3D [X, Z] projection centered on Heroes Square / Tech Univ (41.722°N, 44.782°E)
 * X = (lng - 44.782) * 85  (West = -X, East = +X)
 * Z = -(lat - 41.722) * 110 (North = -Z, South = +Z)
 */
function gpsToXZ(lat: number, lng: number): [number, number] {
  return [(lng - 44.782) * 85, -(lat - 41.722) * 110];
}

// Accurate GPS control points for the Mtkvari (Kura) River through Tbilisi
const MTKVARI_GPS: [number, number][] = [
  [41.792, 44.787], // Zahesi / North Dighomi
  [41.775, 44.784], // Dighomi
  [41.758, 44.781], // Digmis Masivi
  [41.742, 44.779], // Didube Bridge
  [41.726, 44.781], // Vakhushti Bridge
  [41.717, 44.786], // Tamar Mepe / Heroes Sq
  [41.709, 44.793], // Galaktion / Marjanishvili
  [41.701, 44.801], // Dry Bridge / Baratashvili
  [41.693, 44.808], // Peace Bridge
  [41.689, 44.812], // Metekhi Cliff
  [41.678, 44.825], // Ortachala
  [41.668, 44.841], // South Exit
];

// Distance from point (x, z) to the true Mtkvari river spline (approximate)
const MTKVARI_XZ = MTKVARI_GPS.map(([lat, lng]) => gpsToXZ(lat, lng));

function distToRiver(x: number, z: number): number {
  let minD = 999;
  for (let i = 0; i < MTKVARI_XZ.length - 1; i++) {
    const [ax, az] = MTKVARI_XZ[i];
    const [bx, bz] = MTKVARI_XZ[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lenSq));
    const px = ax + t * dx;
    const pz = az + t * dz;
    const d = Math.hypot(x - px, z - pz);
    if (d < minD) minD = d;
  }
  return minD;
}

/** Realistic Tbilisi Topographic Elevation (Mtatsminda Ridge, Lisi/Nutsubidze Plateau, Makhata/Vazisubani Hills) */
function getTbilisiElevation(x: number, z: number): number {
  const dRiver = distToRiver(x, z);
  let h = 0.08;

  // Mtatsminda & Sololaki Mountain Ridge (SW / South of Vake & Rustaveli)
  h += Math.exp(-((x + 0.4) ** 2 / 7.5 + (z - 3.35) ** 2 / 2.6)) * 1.65;
  // Turtle Lake / Kus Tba ridge south of Vake Park
  h += Math.exp(-((x + 2.8) ** 2 / 6.0 + (z - 3.2) ** 2 / 2.8)) * 1.4;
  // Lisi / Nutsubidze Western Plateau Hills
  h += Math.exp(-((x + 5.2) ** 2 / 6.5 + (z + 1.5) ** 2 / 5.5)) * 1.05;
  // Makhata & Vazisubani Eastern Hills (south of Tbilisi Sea)
  h += Math.exp(-((x - 4.4) ** 2 / 7.0 + (z - 1.4) ** 2 / 5.5)) * 0.88;
  // Tbilisi Sea elevated rim
  h += Math.exp(-((x - 4.8) ** 2 / 8.0 + (z + 2.2) ** 2 / 4.5)) * 0.55;

  // Carve flat Mtkvari river valley floor
  const valleyMask = Math.min(1, Math.max(0, (dRiver - 0.55) / 1.4));
  h *= 0.22 + 0.78 * valleyMask;

  if (dRiver < 0.55) {
    h -= (0.55 - dRiver) * 0.22;
  }
  return h;
}

/** Iconic 3D Illuminated Tbilisi TV Tower on Mtatsminda Ridge */
function TbilisiTvTower() {
  const beaconRef = useRef<THREE.Mesh>(null);
  const [x, z] = gpsToXZ(41.6959, 44.7845); // Real Mtatsminda TV Tower GPS
  const y = getTbilisiElevation(x, z);

  useFrame(({ clock }) => {
    if (beaconRef.current) {
      const mat = beaconRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.6 + Math.sin(clock.elapsedTime * 4.2) * 1.4;
    }
  });

  return (
    <group position={[x, y, z]}>
      {/* Slanted tripod base */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <coneGeometry args={[0.18, 0.7, 3]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.65} wireframe />
      </mesh>
      {/* Main tall spire */}
      <mesh position={[0, 1.05, 0]}>
        <cylinderGeometry args={[0.015, 0.06, 2.05, 8]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive="#D9B682"
          emissiveIntensity={1.1}
          toneMapped={false}
        />
      </mesh>
      {/* Iconic illuminated observation deck pod */}
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.11, 0.08, 0.14, 12]} />
        <meshStandardMaterial
          color="#D9B682"
          emissive="#D9B682"
          emissiveIntensity={2.0}
          toneMapped={false}
        />
      </mesh>
      {/* Blinking crimson aviation top beacon */}
      <mesh ref={beaconRef} position={[0, 2.1, 0]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial
          color="#ff4757"
          emissive="#ff4757"
          emissiveIntensity={2.5}
          toneMapped={false}
        />
      </mesh>
      <WebGLLabel
        position={[0, 2.48, 0]}
        text="MTATSMINDA TV TOWER"
        fontSize={0.14}
        textColor="#D9B682"
        borderColor="#D9B682"
      />
    </group>
  );
}

/** Iconic Curved Illuminated Peace Bridge spanning the Mtkvari River in Old Tbilisi */
function PeaceBridgeLandmark() {
  const [x, z] = gpsToXZ(41.6931, 44.8083);
  return (
    <group position={[x, 0.14, z]} rotation={[0, 0.72, 0]}>
      <mesh>
        <boxGeometry args={[0.72, 0.06, 0.18]} />
        <meshStandardMaterial
          color="#93c5fd"
          emissive="#60a5fa"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>
      <Billboard position={[0, 0.42, 0]}>
        <Text fontSize={0.15} color="#7dd3fc" anchorX="center" anchorY="middle">
          OLD TBILISI • PEACE BRIDGE
        </Text>
      </Billboard>
    </group>
  );
}

/** Luminous Real Water Bodies: Lisi Lake (NW) + Tbilisi Sea (NE) */
function TbilisiLakes() {
  const [lisiX, lisiZ] = gpsToXZ(41.743, 44.736);
  const lisiY = getTbilisiElevation(lisiX, lisiZ) + 0.05;

  const [seaX, seaZ] = gpsToXZ(41.744, 44.842);
  const seaY = getTbilisiElevation(seaX, seaZ) + 0.04;

  return (
    <group>
      {/* Lisi Lake (NW Plateau) */}
      <group position={[lisiX, lisiY, lisiZ]}>
        <mesh rotation={[-Math.PI / 2, 0, 0.35]} scale={[1.35, 0.85, 1]}>
          <circleGeometry args={[0.58, 32]} />
          <meshStandardMaterial
            color="#1c6ab5"
            emissive="#2A8CE6"
            emissiveIntensity={0.95}
            roughness={0.15}
            metalness={0.65}
            toneMapped={false}
          />
        </mesh>
        <Billboard position={[0, 0.32, 0]}>
          <Text fontSize={0.15} color="#93c5fd" anchorX="center" anchorY="middle">
            LISI LAKE
          </Text>
        </Billboard>
      </group>

      {/* Tbilisi Sea (Tbilisis Zghva — NE Reservoir) */}
      <group position={[seaX, seaY, seaZ]}>
        <mesh rotation={[-Math.PI / 2, 0, -0.62]} scale={[2.3, 0.82, 1]}>
          <circleGeometry args={[1.05, 40]} />
          <meshStandardMaterial
            color="#195c9e"
            emissive="#2A8CE6"
            emissiveIntensity={0.8}
            roughness={0.18}
            metalness={0.6}
            toneMapped={false}
          />
        </mesh>
        <Billboard position={[0, 0.34, 0]}>
          <Text fontSize={0.17} color="#93c5fd" anchorX="center" anchorY="middle">
            TBILISI SEA
          </Text>
        </Billboard>
      </group>
    </group>
  );
}

/** Real Major Tbilisi Avenues & Metro Stations plotted on the 3D Terrain */
function TbilisiRoadsAndMetro() {
  const avenues = useMemo(() => {
    const routes: [number, number][][] = [
      // Vazha-Pshavela Ave (State Univ -> Delisi -> Pekini)
      [
        [41.720, 44.716],
        [41.723, 44.736],
        [41.725, 44.756],
        [41.724, 44.776],
      ],
      // Chavchavadze Ave (Vake Park -> TSU -> Melikishvili -> Rustaveli)
      [
        [41.711, 44.745],
        [41.709, 44.762],
        [41.708, 44.780],
        [41.701, 44.792],
        [41.694, 44.801],
      ],
      // Agmashenebeli Alley / Marshal Gelovani (North Dighomi -> Heroes Sq)
      [
        [41.785, 44.762],
        [41.762, 44.770],
        [41.741, 44.769],
        [41.722, 44.777],
        [41.714, 44.782],
      ],
      // Kakheti Highway (Isani -> Vazisubani -> Airport Corridor)
      [
        [41.686, 44.818],
        [41.690, 44.842],
        [41.687, 44.868],
      ],
    ];

    return routes.map((r) =>
      r.map(([lat, lng]) => {
        const [x, z] = gpsToXZ(lat, lng);
        const y = getTbilisiElevation(x, z) + 0.06;
        return new THREE.Vector3(x, y, z);
      })
    );
  }, []);

  const metroStations = useMemo(
    () => [
      { name: "M State Univ", gps: [41.7208, 44.7278] as [number, number] },
      { name: "M Delisi", gps: [41.7258, 44.7565] as [number, number] },
      { name: "M Tech Univ", gps: [41.7212, 44.7775] as [number, number] },
      { name: "M Rustaveli", gps: [41.7037, 44.7897] as [number, number] },
      { name: "M Varketili", gps: [41.6820, 44.8445] as [number, number] },
    ],
    []
  );

  return (
    <group>
      {avenues.map((pts, idx) => (
        <Line
          key={idx}
          points={pts}
          color="#D9B682"
          lineWidth={1.25}
          transparent
          opacity={0.38}
        />
      ))}

      {metroStations.map((m) => {
        const [x, z] = gpsToXZ(m.gps[0], m.gps[1]);
        const y = getTbilisiElevation(x, z) + 0.07;
        return (
          <mesh key={m.name} position={[x, y, z]}>
            <cylinderGeometry args={[0.075, 0.075, 0.04, 16]} />
            <meshStandardMaterial
              color="#ef4444"
              emissive="#ef4444"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** Glowing animated 3D parabolic Bezier flight arc connecting New Group HQ (Qavtaradze 60) to selected project */
function AnimatedHqFlightArc({ target }: { target: ProjectData }) {
  const pulseDotRef = useRef<THREE.Mesh>(null);
  const hqCoords: [number, number] = [-3.87, -0.09]; // Real Qavtaradze 60 HQ GPS

  const { curve, tubeGeo } = useMemo(() => {
    const start = new THREE.Vector3(
      hqCoords[0],
      getTbilisiElevation(hqCoords[0], hqCoords[1]) + 0.45,
      hqCoords[1]
    );
    const end = new THREE.Vector3(
      target.mapCoords[0],
      getTbilisiElevation(target.mapCoords[0], target.mapCoords[1]) + 0.65,
      target.mapCoords[1]
    );
    const mid = start.clone().lerp(end, 0.5);
    mid.y += Math.max(1.25, start.distanceTo(end) * 0.36);
    const c = new THREE.QuadraticBezierCurve3(start, mid, end);
    const g = new THREE.TubeGeometry(c, 48, 0.028, 6, false);
    return { curve: c, tubeGeo: g };
  }, [target.mapCoords]);

  useFrame(({ clock }) => {
    if (!pulseDotRef.current) return;
    const t = (clock.elapsedTime * 0.55) % 1;
    pulseDotRef.current.position.copy(curve.getPoint(t));
  });

  if (target.slug === "kavtaradze") return null;

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color="#D9B682"
          emissive="#D9B682"
          emissiveIntensity={1.6}
          transparent
          opacity={0.72}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={pulseDotRef}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#D9B682"
          emissiveIntensity={3.2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Smooth cinematic camera fly-to framing any selected Tbilisi project */
function MapCameraFlyRig({
  selectedProject,
  enabled = true,
}: {
  selectedProject: ProjectData;
  enabled?: boolean;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const flyingRef = useRef(false);

  useEffect(() => {
    flyingRef.current = true;
  }, [selectedProject.slug]);

  useFrame((_, delta) => {
    if (!flyingRef.current || !controlsRef.current) return;
    const [tx, tz] = selectedProject.mapCoords;
    const ty = getTbilisiElevation(tx, tz);
    const targetLook = new THREE.Vector3(tx * 0.68, ty + 0.3, tz * 0.68);
    const targetCam = new THREE.Vector3(tx * 0.68 + 2.2, 7.6, tz * 0.68 + 8.6);

    camera.position.lerp(targetCam, Math.min(1, delta * 3.4));
    controlsRef.current.target.lerp(targetLook, Math.min(1, delta * 4.0));
    controlsRef.current.update();

    if (camera.position.distanceTo(targetCam) < 0.08) {
      flyingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={enabled}
      enablePan={false}
      enableZoom={false}
      minDistance={5.5}
      maxDistance={19}
      minPolarAngle={Math.PI * 0.14}
      maxPolarAngle={Math.PI * 0.44}
      enableDamping
      dampingFactor={0.05}
      onStart={() => {
        flyingRef.current = false;
      }}
    />
  );
}

function TbilisiTerrain() {
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(20, 16, 84, 68);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getTbilisiElevation(x, z));
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // True GPS Mtkvari (Kura) River Tube elevated cleanly above valley floor so it never clips
  const riverGeo = useMemo(() => {
    const points = MTKVARI_XZ.map(([x, z]) => {
      const y = getTbilisiElevation(x, z) + 0.07;
      return new THREE.Vector3(x, y, z);
    });
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 96, 0.25, 8, false);
  }, []);

  const districts = useMemo(
    () => [
      { name: "SABURTALO", gps: [41.724, 44.742] as [number, number] },
      { name: "VAKE", gps: [41.709, 44.756] as [number, number] },
      { name: "DIGHOMI", gps: [41.766, 44.765] as [number, number] },
      { name: "DIDUBE", gps: [41.737, 44.789] as [number, number] },
      { name: "VAZISUBANI", gps: [41.700, 44.844] as [number, number] },
      { name: "MTKVARI RIVER", gps: [41.748, 44.782] as [number, number], river: true },
    ],
    []
  );

  return (
    <group>
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial
          color="#0c1420"
          roughness={0.86}
          metalness={0.18}
          flatShading
        />
      </mesh>
      <mesh geometry={terrainGeo} position={[0, 0.018, 0]}>
        <meshBasicMaterial color="#1d324d" wireframe transparent opacity={0.34} />
      </mesh>
      <mesh geometry={riverGeo} scale={[1, 0.22, 1]}>
        <meshStandardMaterial
          color="#1b6db8"
          emissive="#2A8CE6"
          emissiveIntensity={1.25}
          roughness={0.15}
          metalness={0.6}
          toneMapped={false}
        />
      </mesh>

      <TbilisiLakes />
      <TbilisiRoadsAndMetro />
      <TbilisiTvTower />
      <PeaceBridgeLandmark />

      {districts.map((d) => {
        const [x, z] = gpsToXZ(d.gps[0], d.gps[1]);
        const y = getTbilisiElevation(x, z) + 0.42;
        return (
          <Billboard key={d.name} position={[x, y, z]}>
            <Text
              fontSize={0.16}
              color={d.river ? "#60a5fa" : "#94a3b8"}
              anchorX="center"
              anchorY="middle"
              letterSpacing={0.12}
            >
              {d.name}
            </Text>
          </Billboard>
        );
      })}
    </group>
  );
}

interface MapBeaconProps {
  project: ProjectData;
  lang: Lang;
  isSelected: boolean;
  onSelect: (p: ProjectData) => void;
}

function MapBeacon({ project, lang, isSelected, onSelect }: MapBeaconProps) {
  const [hovered, setHovered] = useState(false);
  const pulseRef = useRef<THREE.Mesh>(null);
  const shockRef = useRef<THREE.Mesh>(null);
  const [x, z] = project.mapCoords;

  const baseY = useMemo(() => getTbilisiElevation(x, z), [x, z]);
  const towerH = 0.42 + (project.floors / 20) * 1.25;
  const isActive = project.status === "ACTIVE";
  const color = isSelected ? "#D9B682" : isActive ? "#2A8CE6" : "#64748b";

  useFrame(({ clock }) => {
    if (pulseRef.current) {
      const s = isSelected
        ? 1.15 + Math.sin(clock.elapsedTime * 3.4) * 0.4
        : isActive
          ? 0.88 + Math.sin(clock.elapsedTime * 2.1 + x) * 0.18
          : 0.7;
      pulseRef.current.scale.set(s, s, 1);
    }
    if (shockRef.current && isSelected) {
      const p = (clock.elapsedTime * 0.7) % 1;
      const sc = 0.45 + p * 2.5;
      shockRef.current.scale.set(sc, sc, 1);
      const mat = shockRef.current.material as THREE.MeshStandardMaterial;
      mat.opacity = (1 - p) * 0.75;
    }
  });

  return (
    <group
      position={[x, baseY, z]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(project);
      }}
    >
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.24, 0.31, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 2.6 : isActive ? 1.5 : 0.4}
          transparent
          opacity={isSelected ? 0.95 : 0.65}
          toneMapped={false}
        />
      </mesh>

      {isSelected && (
        <mesh ref={shockRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <ringGeometry args={[0.45, 0.5, 48]} />
          <meshStandardMaterial
            color="#D9B682"
            emissive="#D9B682"
            emissiveIntensity={2.0}
            transparent
            opacity={0.7}
            toneMapped={false}
          />
        </mesh>
      )}

      <mesh position={[0, towerH / 2, 0]} castShadow>
        <boxGeometry args={[0.25, towerH, 0.21]} />
        <meshStandardMaterial
          color={isSelected ? "#f5d7a3" : isActive ? "#1e4b7a" : "#334155"}
          emissive={color}
          emissiveIntensity={isSelected ? 1.55 : hovered ? 1.35 : isActive ? 0.85 : 0.15}
          roughness={0.25}
          metalness={0.55}
          toneMapped={false}
        />
      </mesh>

      <mesh position={[0, towerH + 0.04, 0]}>
        <boxGeometry args={[0.27, 0.05, 0.23]} />
        <meshStandardMaterial
          color={isActive ? "#D9B682" : "#cbd5e1"}
          emissive={isActive ? "#D9B682" : "#94a3b8"}
          emissiveIntensity={isSelected || hovered ? 2.6 : isActive ? 1.6 : 0.4}
          toneMapped={false}
        />
      </mesh>

      {(isSelected || hovered) && (
        <WebGLLabel
          position={[0, towerH + 0.52, 0]}
          text={`${project.shortName[lang]} • ${project.floors}F`}
          fontSize={0.17}
          bgColor={isSelected ? "#D9B682" : "#09101a"}
          textColor={isSelected ? "#080C12" : "#ffffff"}
          borderColor={isSelected ? "#ffffff" : "#D9B682"}
        />
      )}
    </group>
  );
}

export function TbilisiMap3D({
  lang,
  filter,
  selectedSlug,
  onSelectProject,
}: TbilisiMap3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobileOrTouch();
  const { inView, hasEntered } = useCanvasVisibility(containerRef, "350px 0px");
  const [mobileOrbitUnlocked, setMobileOrbitUnlocked] = useState(false);

  const visibleProjects = useMemo(() => {
    if (filter === "ALL") return PROJECTS;
    return PROJECTS.filter((p) => p.status === filter);
  }, [filter]);

  const selectedProject =
    PROJECTS.find((p) => p.slug === selectedSlug) ?? PROJECTS[0];

  const allowOrbit = !isMobile || mobileOrbitUnlocked;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full isolate overflow-hidden z-0"
    >
      {/* Mobile Touch-Scroll Guard Toggle */}
      {isMobile && (
        <button
          type="button"
          onClick={() => setMobileOrbitUnlocked((v) => !v)}
          className={`absolute top-4 right-4 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono-tech border backdrop-blur-md transition-colors cursor-pointer ${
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
              <span>Orbit Map</span>
            </>
          )}
        </button>
      )}

      <div
        className={`w-full h-full ${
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
            camera={{ position: [0.6, 9.2, 10.6], fov: 38, near: 0.1, far: 120 }}
            gl={{ antialias: !isMobile, powerPreference: "high-performance" }}
          >
            <Suspense fallback={null}>
              <color attach="background" args={["#070b12"]} />
              <fog attach="fog" args={["#070b12", 16, 40]} />

              <ambientLight intensity={0.48} color="#a7c4e8" />
              <directionalLight
                position={[8, 15, 6]}
                intensity={1.65}
                color="#ffe3bd"
                castShadow={!isMobile}
              />
              <directionalLight position={[-12, 7, -8]} intensity={0.95} color="#2A8CE6" />

              <TbilisiTerrain />
              <AnimatedHqFlightArc target={selectedProject} />

              {visibleProjects.map((project) => (
                <MapBeacon
                  key={project.slug}
                  project={project}
                  lang={lang}
                  isSelected={project.slug === selectedSlug}
                  onSelect={onSelectProject}
                />
              ))}

              <MapCameraFlyRig selectedProject={selectedProject} enabled={allowOrbit} />

              {!isMobile && (
                <EffectComposer multisampling={0}>
                  <Bloom
                    mipmapBlur
                    luminanceThreshold={0.9}
                    luminanceSmoothing={0.25}
                    intensity={0.78}
                  />
                </EffectComposer>
              )}
            </Suspense>
          </Canvas>
        ) : (
          <div className="w-full h-full bg-[#070b12] flex items-center justify-center text-xs font-mono-tech text-slate-400">
            Preparing 3D Tbilisi Atlas...
          </div>
        )}
      </div>
    </div>
  );
}
