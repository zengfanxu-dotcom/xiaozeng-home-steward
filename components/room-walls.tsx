'use client';

import { createContext, useContext } from 'react';

export const WallViewContext = createContext(false);

export function RoomWall({
  position,
  size,
  color = '#eeeae1',
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
}) {
  const transparent = useContext(WallViewContext);
  if (size.some((value) => value <= 0)) return null;
  return (
    <mesh position={position} receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={0.92}
        transparent={transparent}
        opacity={transparent ? 0.16 : 1}
        depthWrite={!transparent}
      />
    </mesh>
  );
}

export function KitchenWindow({
  width,
  height,
  length,
}: {
  width: number;
  height: number;
  length: number;
}) {
  // Estimated from the supplied photo: near-floor glazing with a solid perimeter.
  const sill = 0.18;
  const top = height - 0.18;
  const side = 0.08;
  const glassHeight = top - sill;
  const frame = '#eef1eb';
  return (
    <group>
      <RoomWall
        position={[width / 2, sill / 2, length + 0.035]}
        size={[width, sill, 0.07]}
      />
      <RoomWall
        position={[width / 2, (top + height) / 2, length + 0.035]}
        size={[width, height - top, 0.07]}
      />
      {[side / 2, width - side / 2].map((x) => (
        <RoomWall
          key={x}
          position={[x, (sill + top) / 2, length + 0.035]}
          size={[side, glassHeight, 0.07]}
        />
      ))}
      <mesh position={[width / 2, (top + sill) / 2, length + 0.035]}>
        <boxGeometry args={[width - 2 * side, glassHeight, 0.012]} />
        <meshStandardMaterial
          color="#9bcbd7"
          transparent
          opacity={0.24}
          roughness={0.18}
          metalness={0.1}
          depthWrite={false}
        />
      </mesh>
      {[side, width / 2, width - side].map((x) => (
        <mesh key={x} position={[x, (top + sill) / 2, length + 0.035]}>
          <boxGeometry args={[0.045, glassHeight, 0.07]} />
          <meshStandardMaterial color={frame} roughness={0.5} />
        </mesh>
      ))}
      {[sill, sill + glassHeight * 0.38, top].map((y) => (
        <mesh key={y} position={[width / 2, y, length + 0.035]}>
          <boxGeometry args={[width - 2 * side + 0.045, 0.045, 0.07]} />
          <meshStandardMaterial color={frame} roughness={0.5} />
        </mesh>
      ))}
      <mesh
        position={[
          width / 2 - 0.065,
          sill + glassHeight * 0.65,
          length - 0.015,
        ]}
      >
        <boxGeometry args={[0.02, 0.12, 0.025]} />
        <meshStandardMaterial color="#64736f" />
      </mesh>
    </group>
  );
}
