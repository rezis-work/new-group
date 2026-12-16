"use client";

import { Billboard, RoundedBox, Text } from "@react-three/drei";

interface WebGLLabelProps {
  position: [number, number, number];
  text: string;
  bgColor?: string;
  textColor?: string;
  borderColor?: string;
  fontSize?: number;
  width?: number;
  height?: number;
}

/**
 * Pure WebGL 3D architectural label (Billboard + SDF Text).
 * Zero DOM portals -> eliminates React 19 removeChild errors and z-index bleed completely.
 */
export function WebGLLabel({
  position,
  text,
  bgColor = "#09101a",
  textColor = "#f1f5f9",
  borderColor = "#D9B682",
  fontSize = 0.16,
  width,
  height,
}: WebGLLabelProps) {
  const computedW = width ?? Math.max(0.95, text.length * fontSize * 0.62 + 0.34);
  const computedH = height ?? fontSize * 2.1;

  return (
    <Billboard position={position} follow lockX={false} lockY={false} lockZ={false}>
      {/* Subtle Border Backing */}
      <RoundedBox
        args={[computedW + 0.04, computedH + 0.04, 0.015]}
        radius={0.05}
        smoothness={2}
        position={[0, 0, -0.012]}
      >
        <meshBasicMaterial color={borderColor} transparent opacity={0.65} />
      </RoundedBox>

      {/* Dark Obsidian Pill Background */}
      <RoundedBox
        args={[computedW, computedH, 0.018]}
        radius={0.045}
        smoothness={2}
        position={[0, 0, 0]}
      >
        <meshBasicMaterial color={bgColor} transparent opacity={0.92} />
      </RoundedBox>

      {/* Crisp SDF Typography */}
      <Text
        position={[0, 0, 0.015]}
        fontSize={fontSize}
        color={textColor}
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.05}
      >
        {text}
      </Text>
    </Billboard>
  );
}
