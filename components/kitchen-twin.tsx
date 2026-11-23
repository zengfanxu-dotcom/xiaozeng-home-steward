'use client';

import Image from 'next/image';
import { HouseShell } from '@/components/house-shell';
import {
  RoomWall,
  KitchenWindow,
  WallViewContext,
} from '@/components/room-walls';
import { KitchenFittings } from '@/components/kitchen-fittings';
import { Canvas, useThree } from '@react-three/fiber';
import {
  CameraControls,
  CameraControlsImpl,
  ContactShadows,
  Edges,
  RoundedBox,
} from '@react-three/drei';
import {
  Box as BoxIcon,
  ChevronRight,
  Maximize2,
  MousePointer2,
  RotateCcw,
  Ruler,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  InventoryItem,
  Location,
  locationFor,
  stockLabel,
} from '@/lib/inventory-data';
import {
  DEFAULT_KITCHEN_SCENE,
  KitchenSceneConfig,
  KitchenSegment,
  cabinetRunEndCm,
  sceneMeters,
  segmentStartCm,
} from '@/lib/kitchen-scene';

type SceneSegment = KitchenSegment & {
  startM: number;
  widthM: number;
};

export function KitchenTwinView({
  items,
  locations,
  config,
  onConfigChange,
  onOpen,
  onShow2d,
}: {
  items: InventoryItem[];
  locations: Location[];
  config: KitchenSceneConfig;
  onConfigChange: (config: KitchenSceneConfig) => void;
  onOpen: (id: string) => void;
  onShow2d: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const [dimensionOpen, setDimensionOpen] = useState(false);
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);
  const [compactMode, setCompactMode] = useState(false);
  const [houseView, setHouseView] = useState(true);
  const [transparentWalls, setTransparentWalls] = useState(true);

  const segments = useMemo<SceneSegment[]>(
    () =>
      config.cabinetRun.segments.map((segment) => ({
        ...segment,
        startM: sceneMeters(segmentStartCm(config, segment.id)),
        widthM: sceneMeters(segment.widthCm),
      })),
    [config],
  );

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const sync = () => setCompactMode(media.matches);
    const timer = window.setTimeout(sync, 0);
    media.addEventListener('change', sync);
    return () => {
      window.clearTimeout(timer);
      media.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const canvas = document.createElement('canvas');
        setWebglSupported(
          Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl')),
        );
      } catch {
        setWebglSupported(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selected =
    segments.find((segment) => segment.id === selectedId) ?? null;
  const selectedItems = selected
    ? items.filter((item) => selected.locationIds.includes(item.locationId))
    : [];
  const mappedSegments = segments.filter(
    (segment) => segment.locationIds.length > 0,
  );

  function selectSegment(id: string | null) {
    setSelectedId(id);
    if (id) setFocusNonce((value) => value + 1);
  }

  function resetView() {
    setSelectedId(null);
    setResetNonce((value) => value + 1);
  }

  return (
    <>
      <header className="flex flex-col justify-between gap-5 border-b border-[var(--hairline)] pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[.18em] text-primary">
            数字空间 / 我的家
          </p>
          <h1 className="mt-2 font-serif text-[clamp(34px,5vw,54px)] font-semibold leading-none tracking-[-.045em]">
            房屋孪生
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            公开演示用的可编辑空间模型。点击厨房柜体查看分区示意和示例库存。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            className="rounded-full"
            aria-pressed={transparentWalls}
            onClick={() => setTransparentWalls(!transparentWalls)}
          >
            {transparentWalls ? '切换实体墙' : '切换透视墙'}
          </Button>
          <span className="rounded-full border border-[#c9d6cc] bg-[#edf3ee] px-3 py-2 text-xs font-semibold text-primary">
            <span className="mr-2 inline-block size-2 rounded-full bg-[#4f8967]" />
            公开演示模型
          </span>
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => setDimensionOpen(true)}
          >
            <Ruler className="size-4" /> 编辑尺寸
          </Button>
        </div>
      </header>

      <section className="mt-7 overflow-hidden rounded-[28px] border border-[#cbc9c0] bg-[#e9e6de] shadow-[0_24px_70px_rgba(45,49,43,.10)]">
        <div className="grid xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="relative min-h-[520px] overflow-hidden border-b border-[#cbc9c0] bg-[#e8e5dc] xl:min-h-[680px] xl:border-b-0 xl:border-r">
            <div className="absolute left-4 top-4 z-10 flex items-center rounded-full border border-white/70 bg-white/78 p-1 shadow-sm backdrop-blur-xl">
              <button
                className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white"
                type="button"
              >
                {houseView ? '全屋3D' : '厨房3D'}
              </button>
              <button
                type="button"
                className="rounded-full px-4 py-2 text-xs font-semibold text-[#657069] hover:bg-white"
                onClick={() => {
                  setHouseView(!houseView);
                  resetView();
                }}
              >
                {houseView ? '聚焦厨房' : '全屋总览'}
              </button>
              <button
                className="rounded-full px-4 py-2 text-xs font-semibold text-[#657069] hover:bg-white"
                type="button"
                onClick={onShow2d}
              >
                2D柜体
              </button>
            </div>

            <div className="absolute right-4 top-4 z-10 flex gap-2">
              <button
                type="button"
                onClick={resetView}
                className="flex size-10 items-center justify-center rounded-full border border-white/70 bg-white/78 text-[#4e5a52] shadow-sm backdrop-blur-xl hover:bg-white"
                aria-label="恢复当前全景"
                title="恢复视角"
              >
                <RotateCcw className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setDimensionOpen(true)}
                className="hidden h-10 items-center gap-2 rounded-full border border-white/70 bg-white/78 px-4 text-xs font-semibold text-[#4e5a52] shadow-sm backdrop-blur-xl hover:bg-white sm:flex"
              >
                <Maximize2 className="size-4" /> 尺寸数据
              </button>
            </div>

            {webglSupported === null ? (
              <SceneLoading />
            ) : webglSupported ? (
              <KitchenCanvas
                transparentWalls={transparentWalls}
                houseView={houseView}
                config={config}
                segments={segments}
                selectedId={selectedId}
                compactMode={compactMode}
                focusNonce={focusNonce}
                resetNonce={resetNonce}
                onSelect={selectSegment}
              />
            ) : (
              <WebglFallback onShow2d={onShow2d} />
            )}

            <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/60 bg-white/76 px-4 py-2 text-[10px] font-medium text-[#626a64] shadow-sm backdrop-blur-xl sm:text-xs">
              <MousePointer2 className="size-3.5" />
              <span>拖动旋转</span>
              <span className="h-3 w-px bg-black/15" />
              <span>滚轮缩放</span>
              <span className="hidden h-3 w-px bg-black/15 sm:block" />
              <span className="hidden sm:inline">点击柜体查看库存</span>
            </div>
          </div>

          <TwinInspector
            config={config}
            segments={mappedSegments}
            selected={selected}
            selectedItems={selectedItems}
            items={items}
            locations={locations}
            onSelect={selectSegment}
            onOpen={onOpen}
            onReset={resetView}
            onShow2d={onShow2d}
          />
        </div>
      </section>

      <p className="mt-4 text-sm leading-6 text-muted-foreground">
        本页面的户型、柜体及尺寸均为虚构示例，仅用于展示数字空间管理流程。
      </p>
      <section className="mt-5 grid gap-3 sm:grid-cols-3">
        <TwinMetric
          label="示例空间长度 × 宽度"
          value={`${config.room.lengthCm} × ${config.room.widthCm} cm`}
        />
        <TwinMetric label="示例空间高度" value={`${config.room.heightCm} cm`} />
        <TwinMetric label="柜体演示分区" value="水槽下柜 · 基础柜 · 烹饪下柜" />
        <TwinMetric
          label="厨房示例尺寸"
          value={`${config.room.lengthCm} × ${config.room.widthCm} × ${config.room.heightCm} cm`}
        />
        <TwinMetric
          label="演示可用通道"
          value={`${config.room.widthCm - config.cabinetRun.depthCm} cm`}
        />
        <TwinMetric
          label="柜体排列范围"
          value={`${config.cabinetRun.startCm}–${cabinetRunEndCm(config)} cm`}
        />
      </section>

      {dimensionOpen ? (
        <DimensionDialog
          open
          onOpenChange={setDimensionOpen}
          config={config}
          onSave={onConfigChange}
        />
      ) : null}
    </>
  );
}

function KitchenCanvas({
  transparentWalls,
  houseView,
  config,
  segments,
  selectedId,
  compactMode,
  focusNonce,
  resetNonce,
  onSelect,
}: {
  transparentWalls: boolean;
  houseView: boolean;
  config: KitchenSceneConfig;
  segments: SceneSegment[];
  selectedId: string | null;
  compactMode: boolean;
  focusNonce: number;
  resetNonce: number;
  onSelect: (id: string | null) => void;
}) {
  const roomWidth = sceneMeters(config.room.widthCm);

  return (
    <Canvas
      frameloop="demand"
      dpr={compactMode ? 1 : [1, 1.5]}
      camera={{ position: [roomWidth - 3.25, 2.9, -3.15], fov: 38 }}
      gl={{ antialias: !compactMode, powerPreference: 'high-performance' }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={['#e9e6de']} />
      <ambientLight intensity={1.4} />
      <hemisphereLight args={['#fffaf0', '#aeb8ae', 1.8]} />
      <directionalLight position={[roomWidth - 3, 5, -2]} intensity={2.2} />

      <WallViewContext.Provider value={transparentWalls}>
        <KitchenRoom
          config={config}
          segments={segments}
          selectedId={selectedId}
          onSelect={onSelect}
        />
        {houseView && <HouseShell config={config} />}
      </WallViewContext.Provider>
      {!compactMode ? (
        <ContactShadows
          position={[roomWidth / 2, 0.005, 1.9]}
          opacity={0.32}
          scale={5}
          blur={2.5}
          far={4}
          frames={1}
        />
      ) : null}
      <CameraRig
        houseView={houseView}
        roomLength={sceneMeters(config.room.lengthCm)}
        roomWidth={roomWidth}
        selected={segments.find((segment) => segment.id === selectedId) ?? null}
        focusNonce={focusNonce}
        resetNonce={resetNonce}
      />
    </Canvas>
  );
}

function CameraRig({
  houseView,
  roomLength,
  roomWidth,
  selected,
  focusNonce,
  resetNonce,
}: {
  houseView: boolean;
  roomLength: number;
  roomWidth: number;
  selected: SceneSegment | null;
  focusNonce: number;
  resetNonce: number;
}) {
  const controls = useRef<CameraControlsImpl>(null);
  const viewportSize = useThree((state) => state.size);
  const overviewScale = Math.max(
    1,
    0.95 / (viewportSize.width / viewportSize.height),
  );

  useEffect(() => {
    if (houseView) {
      const centerX = (roomWidth - 3) / 2;
      const centerZ = (roomLength - 2.65) / 2;
      void controls.current?.setLookAt(
        centerX - 7 * overviewScale,
        0.5 + 8 * overviewScale,
        centerZ - 8.5 * overviewScale,
        centerX,
        0.5,
        centerZ,
        false,
      );
      return;
    }
    void controls.current?.setLookAt(
      roomWidth - 3.25,
      2.9,
      -3.15,
      roomWidth - 0.43,
      0.55,
      2.05,
      false,
    );
  }, [resetNonce, roomWidth, roomLength, houseView, overviewScale]);

  useEffect(() => {
    if (!selected || focusNonce === 0) return;
    const centerZ = selected.startM + selected.widthM / 2;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    void controls.current?.setLookAt(
      roomWidth - 2.05,
      1.6,
      Math.max(-0.3, centerZ - 1.15),
      roomWidth - 0.28,
      0.52,
      centerZ,
      !reduceMotion,
    );
  }, [focusNonce, roomWidth, selected]);

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={1.4}
      maxDistance={45}
      minPolarAngle={0.34}
      maxPolarAngle={Math.PI / 2.04}
      smoothTime={0.55}
      dollySpeed={0.7}
      truckSpeed={0.7}
    />
  );
}

function KitchenRoom({
  config,
  segments,
  selectedId,
  onSelect,
}: {
  config: KitchenSceneConfig;
  segments: SceneSegment[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const width = sceneMeters(config.room.widthCm);
  const length = sceneMeters(config.room.lengthCm);
  const height = sceneMeters(config.room.heightCm);
  const depth = sceneMeters(config.cabinetRun.depthCm);
  const bodyHeight = sceneMeters(config.cabinetRun.cabinetBodyHeightCm);
  const plinth = sceneMeters(config.cabinetRun.plinthHeightCm);
  const counterHeight = sceneMeters(config.cabinetRun.countertopHeightCm);
  const counterThickness = sceneMeters(config.cabinetRun.countertopThicknessCm);
  const entranceStart = sceneMeters(config.entrance.leftOffsetCm);
  const entranceWidth = sceneMeters(config.entrance.widthCm);
  const entranceHeight = sceneMeters(config.entrance.heightCm);

  const sink = segments.find((segment) => segment.id === 'sink-cabinet');
  const stove = segments.find((segment) => segment.id === 'stove-cabinet');

  return (
    <group position={[width, 0, 0]} scale={[-1, 1, 1]}>
      <mesh position={[width / 2, -0.035, length / 2]} receiveShadow>
        <boxGeometry args={[width, 0.07, length]} />
        <meshStandardMaterial color="#d8d4ca" roughness={0.88} />
      </mesh>
      <RoomWall
        position={[-0.035, height / 2, length / 2]}
        size={[0.07, height, length]}
      />
      {/* Kitchen west wall omitted for an unobstructed interior view. */}
      <RoomWall
        position={[entranceStart / 2, height / 2, 0]}
        size={[entranceStart, height, 0.07]}
      />
      <RoomWall
        position={[(width + entranceStart + entranceWidth) / 2, height / 2, 0]}
        size={[width - entranceStart - entranceWidth, height, 0.07]}
      />
      <RoomWall
        position={[
          entranceStart + entranceWidth / 2,
          (height + entranceHeight) / 2,
          0,
        ]}
        size={[entranceWidth, height - entranceHeight, 0.07]}
      />
      <KitchenWindow width={width} height={height} length={length} />

      <EntranceFrame
        x={entranceStart}
        width={entranceWidth}
        height={entranceHeight}
      />

      <KitchenFittings config={config} />

      {segments.map((segment, index) =>
        segment.kind === 'partition' ? (
          <FullHeightPartition3D
            key={segment.id}
            segment={segment}
            depth={depth}
            roomHeight={height}
          />
        ) : (
          <CabinetSegment3D
            key={segment.id}
            segment={segment}
            depth={depth}
            bodyHeight={bodyHeight}
            plinth={plinth}
            selected={selectedId === segment.id}
            selectable={segment.locationIds.length > 0}
            index={index}
            onSelect={onSelect}
          />
        ),
      )}

      {segments
        .filter((segment) => segment.kind === 'cabinet')
        .map((segment) => (
          <mesh
            key={`${segment.id}-countertop`}
            position={[
              depth / 2,
              counterHeight - counterThickness / 2,
              segment.startM + segment.widthM / 2,
            ]}
          >
            <boxGeometry
              args={[depth + 0.06, counterThickness, segment.widthM - 0.01]}
            />
            <meshStandardMaterial color="#c5c3bb" roughness={0.55} />
          </mesh>
        ))}

      {segments
        .filter((segment) => segment.id === 'base-cabinet-45')
        .map((segment) => (
          <CeilingCabinetStack3D
            key={`${segment.id}-ceiling-stack`}
            segment={segment}
            depth={depth}
            counterHeight={counterHeight}
            roomHeight={height}
            index={segments.findIndex((item) => item.id === segment.id)}
          />
        ))}

      {sink ? (
        <SinkFixture
          x={depth / 2}
          y={counterHeight + 0.012}
          z={sink.startM + sink.widthM / 2}
        />
      ) : null}
      {stove ? (
        <StoveFixture
          x={depth / 2}
          y={counterHeight + 0.018}
          z={stove.startM + stove.widthM / 2}
        />
      ) : null}
    </group>
  );
}

function EntranceFrame({
  x,
  width,
  height,
}: {
  x: number;
  width: number;
  height: number;
}) {
  return (
    <group>
      <mesh position={[x, height / 2, 0]}>
        <boxGeometry args={[0.035, height, 0.055]} />
        <meshStandardMaterial color="#a7aaa4" />
      </mesh>
      <mesh position={[x + width, height / 2, 0]}>
        <boxGeometry args={[0.035, height, 0.055]} />
        <meshStandardMaterial color="#a7aaa4" />
      </mesh>
      <mesh position={[x + width / 2, height, 0]}>
        <boxGeometry args={[width, 0.035, 0.055]} />
        <meshStandardMaterial color="#a7aaa4" />
      </mesh>
    </group>
  );
}

function CabinetSegment3D({
  segment,
  depth,
  bodyHeight,
  plinth,
  selected,
  selectable,
  index,
  onSelect,
}: {
  segment: SceneSegment;
  depth: number;
  bodyHeight: number;
  plinth: number;
  selected: boolean;
  selectable: boolean;
  index: number;
  onSelect: (id: string | null) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const centerZ = segment.startM + segment.widthM / 2;
  const bodyColor =
    segment.kind === 'partition'
      ? '#b7b4ad'
      : selected
        ? '#bd8a4c'
        : hovered
          ? '#7d9787'
          : index % 2
            ? '#8c968e'
            : '#829187';

  return (
    <group>
      <RoundedBox
        args={[depth - 0.025, bodyHeight, segment.widthM - 0.015]}
        radius={0.018}
        smoothness={3}
        position={[depth / 2, plinth + bodyHeight / 2, centerZ]}
        onPointerOver={(event) => {
          if (!selectable) return;
          event.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = '';
        }}
        onClick={(event) => {
          if (!selectable) return;
          event.stopPropagation();
          onSelect(segment.id);
        }}
      >
        <meshStandardMaterial
          color={bodyColor}
          roughness={0.72}
          metalness={0.02}
        />
        {selected ? <Edges color="#ffc36c" lineWidth={2.6} /> : null}
      </RoundedBox>

      {segment.kind === 'cabinet' ? (
        <>
          <mesh
            position={[
              depth + 0.004,
              plinth + bodyHeight / 2,
              centerZ - segment.widthM / 4,
            ]}
          >
            <boxGeometry
              args={[0.022, bodyHeight - 0.055, segment.widthM / 2 - 0.018]}
            />
            <meshStandardMaterial color={bodyColor} roughness={0.78} />
          </mesh>
          <mesh
            position={[
              depth + 0.004,
              plinth + bodyHeight / 2,
              centerZ + segment.widthM / 4,
            ]}
          >
            <boxGeometry
              args={[0.022, bodyHeight - 0.055, segment.widthM / 2 - 0.018]}
            />
            <meshStandardMaterial color={bodyColor} roughness={0.78} />
          </mesh>
          <mesh position={[depth + 0.022, plinth + bodyHeight / 2, centerZ]}>
            <boxGeometry args={[0.018, 0.018, 0.075]} />
            <meshStandardMaterial color="#3e4841" metalness={0.5} />
          </mesh>
        </>
      ) : null}
    </group>
  );
}

function FullHeightPartition3D({
  segment,
  depth,
  roomHeight,
}: {
  segment: SceneSegment;
  depth: number;
  roomHeight: number;
}) {
  const centerZ = segment.startM + segment.widthM / 2;
  return (
    <group>
      <RoundedBox
        args={[depth - 0.01, roomHeight, segment.widthM - 0.012]}
        radius={0.012}
        smoothness={2}
        position={[depth / 2, roomHeight / 2, centerZ]}
      >
        <meshStandardMaterial color="#dedbd2" roughness={0.92} />
        <Edges color="#bbb7ad" lineWidth={1.1} />
      </RoundedBox>
    </group>
  );
}

function CeilingCabinetStack3D({
  segment,
  depth,
  counterHeight,
  roomHeight,
  index,
}: {
  segment: SceneSegment;
  depth: number;
  counterHeight: number;
  roomHeight: number;
  index: number;
}) {
  const centerZ = segment.startM + segment.widthM / 2;
  const cabinetDepth = depth - 0.025;
  const gapAboveCounter = 0.08;
  const stackBottom = counterHeight + gapAboveCounter;
  const stackTop = roomHeight - 0.035;
  const stackHeight = Math.max(0.2, stackTop - stackBottom);
  const lowerDoorHeight = stackHeight * 0.54;
  const upperDoorHeight = stackHeight - lowerDoorHeight - 0.018;
  const faceX = depth + 0.004;
  const bodyColor = index % 2 ? '#8c968e' : '#829187';

  return (
    <group>
      <RoundedBox
        args={[cabinetDepth, stackHeight, segment.widthM - 0.015]}
        radius={0.018}
        smoothness={3}
        position={[depth / 2, stackBottom + stackHeight / 2, centerZ]}
      >
        <meshStandardMaterial
          color={bodyColor}
          roughness={0.72}
          metalness={0.02}
        />
      </RoundedBox>
      <mesh position={[faceX, stackBottom + lowerDoorHeight / 2, centerZ]}>
        <boxGeometry
          args={[0.022, lowerDoorHeight - 0.025, segment.widthM - 0.035]}
        />
        <meshStandardMaterial color={bodyColor} roughness={0.78} />
      </mesh>
      <mesh
        position={[
          faceX,
          stackBottom + lowerDoorHeight + 0.018 + upperDoorHeight / 2,
          centerZ,
        ]}
      >
        <boxGeometry
          args={[0.022, upperDoorHeight - 0.025, segment.widthM - 0.035]}
        />
        <meshStandardMaterial color={bodyColor} roughness={0.78} />
      </mesh>
      <mesh
        position={[faceX + 0.012, stackBottom + lowerDoorHeight - 0.1, centerZ]}
      >
        <boxGeometry args={[0.018, 0.018, 0.075]} />
        <meshStandardMaterial color="#3e4841" metalness={0.5} />
      </mesh>
      <mesh
        position={[faceX + 0.012, stackBottom + lowerDoorHeight + 0.1, centerZ]}
      >
        <boxGeometry args={[0.018, 0.018, 0.075]} />
        <meshStandardMaterial color="#3e4841" metalness={0.5} />
      </mesh>
    </group>
  );
}

function SinkFixture({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <group>
      <RoundedBox
        args={[0.39, 0.022, 0.44]}
        radius={0.025}
        position={[x, y, z]}
      >
        <meshStandardMaterial
          color="#6f7773"
          metalness={0.55}
          roughness={0.34}
        />
      </RoundedBox>
      <mesh position={[x - 0.13, y + 0.13, z - 0.16]}>
        <cylinderGeometry args={[0.018, 0.018, 0.26, 18]} />
        <meshStandardMaterial
          color="#8a918e"
          metalness={0.7}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

function StoveFixture({ x, y, z }: { x: number; y: number; z: number }) {
  const burners = [
    [-0.12, -0.16],
    [0.12, -0.16],
    [-0.12, 0.16],
    [0.12, 0.16],
  ] as const;
  return (
    <group>
      <RoundedBox
        args={[0.44, 0.025, 0.54]}
        radius={0.022}
        position={[x, y, z]}
      >
        <meshStandardMaterial
          color="#242927"
          metalness={0.35}
          roughness={0.38}
        />
      </RoundedBox>
      {burners.map(([offsetX, offsetZ]) => (
        <mesh
          key={`${offsetX}-${offsetZ}`}
          position={[x + offsetX, y + 0.02, z + offsetZ]}
        >
          <cylinderGeometry args={[0.055, 0.055, 0.018, 24]} />
          <meshStandardMaterial color="#555c58" metalness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function TwinInspector({
  config,
  segments,
  selected,
  selectedItems,
  items,
  locations,
  onSelect,
  onOpen,
  onReset,
  onShow2d,
}: {
  config: KitchenSceneConfig;
  segments: SceneSegment[];
  selected: SceneSegment | null;
  selectedItems: InventoryItem[];
  items: InventoryItem[];
  locations: Location[];
  onSelect: (id: string | null) => void;
  onOpen: (id: string) => void;
  onReset: () => void;
  onShow2d: () => void;
}) {
  if (!selected) {
    return (
      <aside className="flex min-h-[440px] flex-col bg-[#faf9f5] p-5 sm:p-6 xl:min-h-[680px]">
        <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[.14em] text-[#738078]">
          <Sparkles className="size-4 text-primary" /> 空间总览
        </div>
        <h2 className="mt-3 font-serif text-2xl font-semibold">选择一个柜体</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          点击三维模型中的高亮柜体，或从下面的已绑定位置进入。
        </p>

        <div className="mt-6 space-y-3">
          {segments.map((segment) => {
            const count = items.filter((item) =>
              segment.locationIds.includes(item.locationId),
            ).length;
            return (
              <button
                type="button"
                key={segment.id}
                onClick={() => onSelect(segment.id)}
                className="group flex w-full items-center gap-4 rounded-2xl border border-[#ddddd6] bg-white p-3 text-left transition hover:border-[#95aa9b] hover:shadow-sm"
              >
                <div className="grid size-11 place-items-center rounded-xl bg-[#e4ece6] text-primary">
                  <BoxIcon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{segment.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {count} 件物品 · 宽 {segment.widthCm} cm
                  </p>
                </div>
                <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary" />
              </button>
            );
          })}
        </div>

        <div className="mt-auto rounded-2xl bg-[#eef1eb] p-4">
          <p className="text-xs font-semibold text-[#566158]">示例空间坐标</p>
          <p className="mt-2 text-xs leading-5 text-[#717970]">
            入口左偏移 {config.entrance.leftOffsetCm} cm；左侧柜体从{' '}
            {config.cabinetRun.startCm} cm 开始，到 {cabinetRunEndCm(config)} cm
            与南墙闭合。
          </p>
        </div>
      </aside>
    );
  }

  const startCm = segmentStartCm(config, selected.id);
  return (
    <aside className="flex min-h-[520px] flex-col bg-[#faf9f5] xl:min-h-[680px]">
      <div className="border-b border-[#dfddd6] p-5 sm:p-6">
        <button
          type="button"
          onClick={onReset}
          className="text-[11px] font-semibold tracking-[.12em] text-primary"
        >
          ← 返回厨房全景
        </button>
        <div className="mt-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold">
              {selected.label}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {startCm}–{startCm + selected.widthCm} cm · 宽 {selected.widthCm}{' '}
              cm
            </p>
          </div>
          <span className="rounded-full bg-[#e6eee8] px-2.5 py-1 text-[10px] font-semibold text-primary">
            {selectedItems.length} 件
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5 [scrollbar-width:thin] sm:p-6">
        {selected.photo ? (
          <div className="relative h-40 overflow-hidden rounded-2xl border border-[#dfddd6] bg-muted">
            <Image
              src={selected.photo}
              alt={`${selected.label}公开演示示意图`}
              fill
              sizes="370px"
              className="object-cover"
            />
            <span className="absolute left-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md">
              柜体示意
            </span>
          </div>
        ) : null}

        <div className="mt-5 space-y-3">
          {selected.locationIds.map((locationId) => {
            const locationItems = selectedItems.filter(
              (item) => item.locationId === locationId,
            );
            const location = locationFor(locationId, locations);
            return (
              <section
                key={locationId}
                className="rounded-2xl border border-[#dfddd6] bg-white p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">{location.name}</h3>
                  <span className="text-[11px] text-muted-foreground">
                    {locationItems.length} 件
                  </span>
                </div>
                <div className="mt-3 space-y-1">
                  {locationItems.slice(0, 5).map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => onOpen(item.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2 text-left text-xs hover:bg-muted/65"
                    >
                      <span className="min-w-0 truncate font-medium">
                        {item.name}
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        {stockLabel(item)}
                      </span>
                    </button>
                  ))}
                  {locationItems.length > 5 ? (
                    <button
                      type="button"
                      onClick={onShow2d}
                      className="px-2 pt-2 text-xs font-semibold text-primary"
                    >
                      再查看 {locationItems.length - 5} 件 →
                    </button>
                  ) : null}
                </div>
              </section>
            );
          })}
        </div>

        {selectedItems.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-[#c9c9c1] bg-white/60 p-5 text-center">
            <BoxIcon className="mx-auto size-5 text-muted-foreground" />
            <p className="mt-3 text-sm font-semibold">结构已进入模型</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              这个柜体尚未绑定库存位置，后续可在位置管理中补充。
            </p>
          </div>
        ) : null}
      </div>

      <div className="border-t border-[#dfddd6] p-5 sm:p-6">
        <Button onClick={onShow2d} className="w-full rounded-xl">
          查看全部物品 <ChevronRight className="size-4" />
        </Button>
      </div>
    </aside>
  );
}

function SceneLoading() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="text-center">
        <div className="mx-auto size-9 animate-pulse rounded-2xl bg-primary/15" />
        <p className="mt-3 text-xs font-semibold text-muted-foreground">
          正在准备厨房模型…
        </p>
      </div>
    </div>
  );
}

function WebglFallback({ onShow2d }: { onShow2d: () => void }) {
  return (
    <div className="absolute inset-0 grid place-items-center p-8">
      <div className="max-w-sm rounded-3xl border border-white/60 bg-white/75 p-7 text-center shadow-lg backdrop-blur-xl">
        <BoxIcon className="mx-auto size-7 text-primary" />
        <h2 className="mt-4 font-serif text-xl font-semibold">
          当前设备无法显示3D
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          库存数据仍然安全，可以继续使用二维柜体地图。
        </p>
        <Button onClick={onShow2d} className="mt-5 rounded-full">
          打开2D柜体
        </Button>
      </div>
    </div>
  );
}

function TwinMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[var(--hairline)] bg-card px-4 py-3">
      <p className="text-[10px] font-semibold tracking-[.12em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1.5 text-sm font-semibold">{value}</p>
    </div>
  );
}

function DimensionDialog({
  open,
  onOpenChange,
  config,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: KitchenSceneConfig;
  onSave: (config: KitchenSceneConfig) => void;
}) {
  const [draft, setDraft] = useState(config);
  const [error, setError] = useState('');

  function numberField(
    section: 'room' | 'entrance' | 'cabinetRun',
    key: string,
    value: number,
  ) {
    setDraft((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [key]: Math.max(0, Number(value)),
      },
    }));
  }

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      draft.entrance.leftOffsetCm + draft.entrance.widthCm >
      draft.room.widthCm
    ) {
      return setError('入口宽度和左侧偏移超过了厨房宽度。');
    }
    if (cabinetRunEndCm(draft) > draft.room.lengthCm + 1) {
      return setError('左侧柜体总长度超过了厨房长度。');
    }
    onSave({ ...draft, updatedAt: new Date().toISOString() });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-[660px]">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">厨房尺寸</DialogTitle>
            <DialogDescription>
              单位均为厘米。模型会根据这里的数据实时重新生成，并保存在当前浏览器。
            </DialogDescription>
          </DialogHeader>

          <div className="mt-6 space-y-6">
            <DimensionGroup title="厨房整体">
              <DimensionInput
                label="长度"
                value={draft.room.lengthCm}
                onChange={(value) => numberField('room', 'lengthCm', value)}
              />
              <DimensionInput
                label="宽度"
                value={draft.room.widthCm}
                onChange={(value) => numberField('room', 'widthCm', value)}
              />
              <DimensionInput
                label="高度"
                value={draft.room.heightCm}
                onChange={(value) => numberField('room', 'heightCm', value)}
              />
            </DimensionGroup>

            <DimensionGroup title="北侧入口">
              <DimensionInput
                label="入口宽度"
                value={draft.entrance.widthCm}
                onChange={(value) => numberField('entrance', 'widthCm', value)}
              />
              <DimensionInput
                label="入口高度"
                value={draft.entrance.heightCm}
                onChange={(value) => numberField('entrance', 'heightCm', value)}
              />
              <DimensionInput
                label="距左墙"
                value={draft.entrance.leftOffsetCm}
                onChange={(value) =>
                  numberField('entrance', 'leftOffsetCm', value)
                }
              />
            </DimensionGroup>

            <DimensionGroup title="左侧柜体">
              <DimensionInput
                label="起点距入口"
                value={draft.cabinetRun.startCm}
                onChange={(value) =>
                  numberField('cabinetRun', 'startCm', value)
                }
              />
              <DimensionInput
                label="柜体深度"
                value={draft.cabinetRun.depthCm}
                onChange={(value) =>
                  numberField('cabinetRun', 'depthCm', value)
                }
              />
              <DimensionInput
                label="台面离地"
                value={draft.cabinetRun.countertopHeightCm}
                onChange={(value) =>
                  numberField('cabinetRun', 'countertopHeightCm', value)
                }
              />
            </DimensionGroup>

            <div className="rounded-2xl bg-muted/60 p-4">
              <p className="text-xs font-semibold">柜体顺序</p>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                {draft.cabinetRun.segments
                  .map((segment) => `${segment.label} ${segment.widthCm}`)
                  .join(' → ')}{' '}
                cm
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                当前展示的是公开演示用的柜体排列与尺寸。可在此调整参数，体验空间规划流程。
              </p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                示例中包含基础家电、吊柜与隔断模型；所有尺寸和位置均与真实住宅无关。
              </p>
            </div>

            {error ? (
              <p className="rounded-xl bg-[#f4e1dd] px-4 py-3 text-xs font-medium text-[#a14f44]">
                {error}
              </p>
            ) : null}
          </div>

          <DialogFooter className="mt-7 gap-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDraft(DEFAULT_KITCHEN_SCENE)}
            >
              恢复示例参数
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                取消
              </Button>
              <Button type="submit">保存并生成模型</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DimensionGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-3">{children}</div>
    </fieldset>
  );
}

function DimensionInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="text-xs font-medium text-muted-foreground">
      {label}
      <div className="relative mt-2">
        <Input
          type="number"
          min="0"
          step="1"
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="pr-10"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
          cm
        </span>
      </div>
    </label>
  );
}
