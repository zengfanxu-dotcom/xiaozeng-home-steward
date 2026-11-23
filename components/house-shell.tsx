'use client';

import { RoundedBox } from '@react-three/drei';
import { KitchenSceneConfig } from '@/lib/kitchen-scene';
import { RoomWall } from '@/components/room-walls';

export const HOUSE_LAYOUT = {
  passageCm: 90,
  bathroomLengthCm: 175,
  westExtensionCm: 300,
};

function Block({
  position,
  size,
  color,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
}) {
  return (
    <mesh position={position} receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  );
}

export function HouseShell({ config }: { config: KitchenSceneConfig }) {
  // Same mirrored coordinate frame as the kitchen: north is negative Z; west is positive local X.
  const w = config.room.widthCm / 100;
  const l = config.room.lengthCm / 100;
  const h = config.room.heightCm / 100;
  const north = -(HOUSE_LAYOUT.passageCm + HOUSE_LAYOUT.bathroomLengthCm) / 100;
  const passage = HOUSE_LAYOUT.passageCm / 100;
  const bathroom = HOUSE_LAYOUT.bathroomLengthCm / 100;
  const west = HOUSE_LAYOUT.westExtensionCm / 100;
  const total = l - north;
  const doorStart = config.entrance.leftOffsetCm / 100;
  const doorWidth = config.entrance.widthCm / 100;
  const doorHeight = config.entrance.heightCm / 100;
  const doorEnd = Math.min(w, doorStart + doorWidth);
  return (
    <group position={[w, 0, 0]} scale={[-1, 1, 1]}>
      <Block
        position={[w + west / 2, -0.035, (l + north) / 2]}
        size={[west, 0.07, total]}
        color="#dfd2bd"
      />
      <Block
        position={[w / 2, -0.035, north + bathroom / 2]}
        size={[w, 0.07, bathroom]}
        color="#c2d4d6"
      />
      <Block
        position={[w / 2, -0.035, -passage / 2]}
        size={[w, 0.07, passage]}
        color="#e6dfd0"
      />
      <RoomWall
        position={[(w + 1.75) / 2, h / 2, north - 0.035]}
        size={[w + 1.75, h, 0.07]}
        color="#edece6"
      />
      <RoomWall
        position={[w + 2.875, h / 2, north - 0.035]}
        size={[0.25, h, 0.07]}
        color="#edece6"
      />
      <RoomWall
        position={[w + 2.25, (h + 2.02) / 2, north - 0.035]}
        size={[1, h - 2.02, 0.07]}
      />
      {[1.75, 2.75].map((x) => (
        <Block
          key={x}
          position={[w + x, 1.01, north]}
          size={[0.04, 2.02, 0.07]}
          color="#8a7965"
        />
      ))}
      <Block
        position={[w + 2.25, 2.02, north]}
        size={[1.04, 0.04, 0.07]}
        color="#8a7965"
      />
      <Block
        position={[w + 2.25, 0.01, north]}
        size={[1, 0.02, 0.12]}
        color="#8a7965"
      />
      {/* West exterior wall omitted for an unobstructed interior view. */}
      <RoomWall
        position={[w + west / 2, h / 2, l + 0.035]}
        size={[west, h, 0.07]}
        color="#edece6"
      />
      <RoomWall
        position={[-0.035, h / 2, north / 2]}
        size={[0.07, h, -north]}
        color="#edece6"
      />
      <RoomWall
        position={[w + 0.035, h / 2, north + bathroom / 2]}
        size={[0.07, h, bathroom]}
        color="#f0eee8"
      />
      <RoomWall
        position={[doorStart / 2, h / 2, -passage]}
        size={[doorStart, h, 0.07]}
        color="#f0eee8"
      />
      {w > doorEnd && (
        <RoomWall
          position={[(w + doorEnd) / 2, h / 2, -passage]}
          size={[w - doorEnd, h, 0.07]}
          color="#f0eee8"
        />
      )}
      <RoomWall
        position={[(doorStart + doorEnd) / 2, (h + doorHeight) / 2, -passage]}
        size={[doorEnd - doorStart, h - doorHeight, 0.07]}
      />
      {[doorStart, doorEnd].map((x) => (
        <Block
          key={x}
          position={[x, doorHeight / 2, -passage]}
          size={[0.03, doorHeight, 0.04]}
          color="#8a9894"
        />
      ))}
      <Block
        position={[(doorStart + doorEnd) / 2, doorHeight, -passage]}
        size={[doorEnd - doorStart, 0.035, 0.04]}
        color="#8a9894"
      />
      {/* Long axis runs north-south; the 60cm depth occupies the westward dimension chain. */}
      <RoundedBox
        args={[0.6, Math.min(2, h), 1.2]}
        position={[w + 0.3, Math.min(2, h) / 2, -passage - 0.6]}
        radius={0.015}
        smoothness={3}
      >
        <meshStandardMaterial color="#ae9576" roughness={0.8} />
      </RoundedBox>
      {[0, 1].map((i) => (
        <group key={i}>
          <Block
            position={[w + 0.606, Math.min(2, h) / 2, -passage - 0.3 - i * 0.6]}
            size={[0.024, Math.min(2, h) - 0.035, 0.58]}
            color="#bba68a"
          />
          <Block
            position={[w + 0.63, 1, -passage - 0.56 - i * 0.08]}
            size={[0.022, 0.16, 0.016]}
            color="#514c43"
          />
        </group>
      ))}
    </group>
  );
}
