export type KitchenSegmentKind = 'cabinet' | 'partition';

export type KitchenSegment = {
  id: string;
  label: string;
  kind: KitchenSegmentKind;
  widthCm: number;
  locationIds: string[];
  photo?: string;
  note?: string;
};

export type KitchenSceneConfig = {
  schemaVersion: 1;
  unit: 'cm';
  room: {
    lengthCm: number;
    widthCm: number;
    heightCm: number;
  };
  entrance: {
    wall: 'north';
    widthCm: number;
    heightCm: number;
    leftOffsetCm: number;
  };
  cabinetRun: {
    wall: 'left';
    startCm: number;
    depthCm: number;
    cabinetBodyHeightCm: number;
    plinthHeightCm: number;
    countertopThicknessCm: number;
    countertopHeightCm: number;
    segments: KitchenSegment[];
  };
  updatedAt: string;
};

export const DEFAULT_KITCHEN_SCENE: KitchenSceneConfig = {
  schemaVersion: 1,
  unit: 'cm',
  room: {
    lengthCm: 420,
    widthCm: 180,
    heightCm: 260,
  },
  entrance: {
    wall: 'north',
    widthCm: 80,
    heightCm: 205,
    leftOffsetCm: 60,
  },
  cabinetRun: {
    wall: 'left',
    startCm: 80,
    depthCm: 55,
    cabinetBodyHeightCm: 70,
    plinthHeightCm: 12,
    countertopThicknessCm: 3,
    countertopHeightCm: 85,
    segments: [
      {
        id: 'sink-cabinet',
        label: '水槽下柜',
        kind: 'cabinet',
        widthCm: 75,
        locationIds: ['sink-a-medicine-box', 'sink-b-hooks', 'sink-c-left'],
        photo: '/cabinets/demo-sink-cabinet.svg',
        note: '公开演示柜体尺寸，不对应真实住宅布局。',
      },
      {
        id: 'base-cabinet-30',
        label: '30厘米柜',
        kind: 'cabinet',
        widthCm: 30,
        locationIds: [],
        note: '演示用空柜体。',
      },
      {
        id: 'base-cabinet-45',
        label: '45厘米柜',
        kind: 'cabinet',
        widthCm: 45,
        locationIds: [],
        note: '演示用高柜体。',
      },
      {
        id: 'partition-25',
        label: '25厘米隔断',
        kind: 'partition',
        widthCm: 25,
        locationIds: [],
        note: '演示用隔断结构。',
      },
      {
        id: 'stove-cabinet',
        label: '烹饪下柜',
        kind: 'cabinet',
        widthCm: 75,
        locationIds: ['stove-lower-cabinet'],
        photo: '/cabinets/demo-cooking-cabinet.svg',
        note: '公开演示柜体尺寸，不对应真实住宅布局。',
      },
    ],
  },
  updatedAt: '2026-01-01T00:00:00.000Z',
};

export function sceneMeters(valueCm: number) {
  return valueCm / 100;
}

export function segmentStartCm(config: KitchenSceneConfig, segmentId: string) {
  let start = config.cabinetRun.startCm;
  for (const segment of config.cabinetRun.segments) {
    if (segment.id === segmentId) return start;
    start += segment.widthCm;
  }
  return start;
}

export function cabinetRunEndCm(config: KitchenSceneConfig) {
  return (
    config.cabinetRun.startCm +
    config.cabinetRun.segments.reduce(
      (total, segment) => total + segment.widthCm,
      0,
    )
  );
}
