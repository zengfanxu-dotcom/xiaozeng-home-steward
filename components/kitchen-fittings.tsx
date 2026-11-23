'use client';

import { RoundedBox } from '@react-three/drei';
import { KitchenSceneConfig, segmentStartCm } from '@/lib/kitchen-scene';

// Public demo dimensions in cm; they do not describe a real residence.
export const KITCHEN_FITTINGS = {
  entranceGap: 10,
  refrigeratorWidth: 55,
  refrigeratorHeight: 160,
  refrigeratorDepth: 60,
  refrigeratorGap: 8,
  drawerWidth: 50,
  microwaveHeight: 24,
  microwaveWidth: 48,
  microwaveDepth: 38,
  wallCabinetHeight: 52,
  wallCabinetDepth: 35,
  ceilingGap: 17,
  refrigeratorCabinetWidth: 70,
  wallCabinetWidth: 45,
  wallCabinetCount: 3,
  pillarWidth: 25,
  pillarDepth: 25,
};

function Solid({
  x,
  y,
  z,
  depth,
  height,
  width,
  color = '#829187',
}: {
  x: number;
  y: number;
  z: number;
  depth: number;
  height: number;
  width: number;
  color?: string;
}) {
  return (
    <RoundedBox
      args={[depth, height, width]}
      position={[x, y, z]}
      radius={0.009}
      smoothness={3}
    >
      <meshStandardMaterial color={color} roughness={0.72} metalness={0.02} />
    </RoundedBox>
  );
}

function Handle({ depth, y, z }: { depth: number; y: number; z: number }) {
  return (
    <mesh position={[depth + 0.022, y, z]}>
      <boxGeometry args={[0.018, 0.018, 0.075]} />
      <meshStandardMaterial color="#3e4841" metalness={0.5} />
    </mesh>
  );
}

function WallCabinet({
  start,
  width,
  bottom,
  height,
  depth,
  double = false,
}: {
  start: number;
  width: number;
  bottom: number;
  height: number;
  depth: number;
  double?: boolean;
}) {
  const doors = double ? 2 : 1;
  return (
    <group>
      <Solid
        x={depth / 2}
        y={bottom + height / 2}
        z={start + width / 2}
        depth={depth - 0.025}
        height={height}
        width={width - 0.015}
      />
      {Array.from({ length: doors }, (_, i) => {
        const z = start + (width / doors) * (i + 0.5);
        return (
          <group key={i}>
            <Solid
              x={depth + 0.004}
              y={bottom + height / 2}
              z={z}
              depth={0.022}
              height={height - 0.035}
              width={width / doors - 0.018}
            />
            <Handle depth={depth} y={bottom + 0.08} z={z} />
          </group>
        );
      })}
    </group>
  );
}

export function KitchenFittings({ config }: { config: KitchenSceneConfig }) {
  const f = KITCHEN_FITTINGS;
  const depth = config.cabinetRun.depthCm / 100;
  const counter = config.cabinetRun.countertopHeightCm / 100;
  const plinth = config.cabinetRun.plinthHeightCm / 100;
  const body = config.cabinetRun.cabinetBodyHeightCm / 100;
  const drawerStart =
    (segmentStartCm(config, 'sink-cabinet') - f.drawerWidth) / 100;
  const fridgeStart = f.entranceGap / 100;
  const fridgeZ = fridgeStart + f.refrigeratorWidth / 200;
  const fridgeDepth = f.refrigeratorDepth / 100;
  const fridgeHeight = f.refrigeratorHeight / 100;
  const wallTop = (config.room.heightCm - f.ceilingGap) / 100;
  const wallBottom = wallTop - f.wallCabinetHeight / 100;
  const pillarStart =
    (segmentStartCm(config, 'base-cabinet-45') - f.pillarWidth) / 100;
  const cabinetsStart =
    pillarStart - (f.wallCabinetCount * f.wallCabinetWidth) / 100;

  return (
    <group>
      <Solid
        x={depth / 2}
        y={plinth + body / 2}
        z={drawerStart + 0.25}
        depth={depth - 0.025}
        height={body}
        width={0.485}
      />
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Solid
            x={depth + 0.004}
            y={plinth + (body / 3) * (i + 0.5)}
            z={drawerStart + 0.25}
            depth={0.022}
            height={body / 3 - 0.018}
            width={0.465}
          />
          <Handle
            depth={depth}
            y={plinth + (body / 3) * (i + 0.5)}
            z={drawerStart + 0.25}
          />
        </group>
      ))}
      <Solid
        x={depth / 2}
        y={counter - config.cabinetRun.countertopThicknessCm / 200}
        z={drawerStart + 0.25}
        depth={depth + 0.06}
        height={config.cabinetRun.countertopThicknessCm / 100}
        width={0.5}
        color="#c5c3bb"
      />

      <Solid
        x={fridgeDepth / 2}
        y={fridgeHeight / 2}
        z={fridgeZ}
        depth={fridgeDepth}
        height={fridgeHeight}
        width={0.55}
        color="#b6bdc0"
      />
      {[
        { bottom: 0.015, height: 0.43 },
        { bottom: 0.46, height: 0.975 },
      ].map((door, i) => (
        <group key={i}>
          <Solid
            x={fridgeDepth + 0.008}
            y={door.bottom + door.height / 2}
            z={fridgeZ}
            depth={0.025}
            height={door.height}
            width={0.525}
            color="#d3d8d8"
          />
          <Handle
            depth={fridgeDepth + 0.015}
            y={door.bottom + door.height - 0.06}
            z={fridgeZ + 0.16}
          />
        </group>
      ))}
      <group position={[0.07, fridgeHeight, fridgeZ]}>
        <Solid
          x={0.19}
          y={0.12}
          z={0}
          depth={0.38}
          height={0.24}
          width={0.48}
          color="#dadbd7"
        />
        <Solid
          x={0.386}
          y={0.12}
          z={-0.04}
          depth={0.012}
          height={0.17}
          width={0.32}
          color="#233339"
        />
        {[0.075, 0.16].map((y) => (
          <mesh
            key={y}
            position={[0.398, y, 0.18]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.024, 0.024, 0.016, 20]} />
            <meshStandardMaterial color="#616d70" />
          </mesh>
        ))}
      </group>

      <WallCabinet
        start={cabinetsStart - 0.7}
        width={0.7}
        bottom={wallBottom}
        height={0.52}
        depth={0.35}
        double
      />
      {Array.from({ length: f.wallCabinetCount }, (_, i) => (
        <WallCabinet
          key={i}
          start={cabinetsStart + i * 0.45}
          width={0.45}
          bottom={wallBottom}
          height={0.52}
          depth={0.35}
        />
      ))}
      <Solid
        x={0.125}
        y={(counter + config.room.heightCm / 100) / 2}
        z={pillarStart + 0.125}
        depth={0.25}
        height={config.room.heightCm / 100 - counter}
        width={0.25}
        color="#dedbd2"
      />
    </group>
  );
}
