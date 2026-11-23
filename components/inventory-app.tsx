'use client';

import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bath,
  Bell,
  Boxes,
  CalendarDays,
  Cat,
  ChevronDown,
  ChevronRight,
  CirclePlus,
  ClipboardList,
  Cuboid,
  Home,
  MapPin,
  Minus,
  PackageCheck,
  PackageSearch,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShoppingBasket,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { KitchenTwinView } from '@/components/kitchen-twin';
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
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import {
  CATEGORIES,
  InventoryItem,
  InventoryLevel,
  InventoryMode,
  formatExpiry,
  isExpiring,
  isLow,
  LEVELS,
  LOCATIONS,
  Location,
  SEED_ITEMS,
  ViewId,
  categoryFor,
  daysUntil,
  locationFor,
  stockLabel,
} from '@/lib/inventory-data';
import { DEFAULT_KITCHEN_SCENE, KitchenSceneConfig } from '@/lib/kitchen-scene';

const STORAGE_KEY = 'xiaozeng-home-steward-demo-v1';
const parentLabels: Record<string, string> = {
  kitchen: '厨房',
  bathroom: '卫生间',
  storage: '储物间',
  balcony: '阳台',
  entry: '玄关',
  bedroom: '主卧',
};

const nav: { id: ViewId; label: string; icon: typeof Home }[] = [
  { id: 'twin', label: '房屋孪生', icon: Cuboid },
  { id: 'dashboard', label: '柜体地图', icon: Home },
  { id: 'items', label: '所有物品', icon: ClipboardList },
  { id: 'locations', label: '位置管理', icon: MapPin },
  { id: 'restock', label: '待处理', icon: ShoppingBasket },
];

type ItemDraft = {
  name: string;
  categoryId: string;
  subCategory: string;
  locationId: string;
  mode: InventoryMode;
  quantity: number;
  unit: string;
  level: InventoryLevel;
  threshold: number;
  expiry: string;
  aliases: string;
  notes: string;
};

const emptyDraft: ItemDraft = {
  name: '',
  categoryId: 'kitchen',
  subCategory: '',
  locationId: LOCATIONS[0].id,
  mode: 'count',
  quantity: 1,
  unit: '件',
  level: 'full',
  threshold: 1,
  expiry: '',
  aliases: '',
  notes: '',
};

export function InventoryApp() {
  const [items, setItems] = useState<InventoryItem[]>(SEED_ITEMS);
  const [locations, setLocations] = useState<Location[]>(LOCATIONS);
  const [kitchenScene, setKitchenScene] = useState<KitchenSceneConfig>(
    DEFAULT_KITCHEN_SCENE,
  );
  const [view, setView] = useState<ViewId>('twin');
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [draft, setDraft] = useState<ItemDraft>(emptyDraft);
  const [addOpen, setAddOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [locationOpen, setLocationOpen] = useState(false);
  const [newLocation, setNewLocation] = useState({ room: 'kitchen', name: '' });
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          items?: InventoryItem[];
          locations?: Location[];
          kitchenScene?: KitchenSceneConfig;
        };
        // oxlint-disable-next-line react-compiler/react-compiler
        if (parsed.items?.length) setItems(parsed.items);
        // oxlint-disable-next-line react-compiler/react-compiler
        if (parsed.locations?.length) setLocations(parsed.locations);
        if (parsed.kitchenScene?.schemaVersion === 1)
          setKitchenScene(parsed.kitchenScene);
      }
    } catch {
      /* use seed data when local cache is invalid */
    }
    // oxlint-disable-next-line react-compiler/react-compiler
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated)
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ items, locations, kitchenScene }),
      );
  }, [items, locations, kitchenScene, hydrated]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visibleItems = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return items.filter((item) => {
      const haystack = [
        item.name,
        item.aliases,
        item.subCategory,
        categoryFor(item.categoryId).name,
        locationFor(item.locationId, locations).path,
      ]
        .join(' ')
        .toLowerCase();
      const matchesSearch = !keyword || haystack.includes(keyword);
      const matchesCategory =
        categoryId === 'all' || item.categoryId === categoryId;
      const matchesView = view !== 'restock' || isLow(item) || isExpiring(item);
      return matchesSearch && matchesCategory && matchesView;
    });
  }, [items, locations, query, categoryId, view]);

  const lowCount = items.filter(isLow).length;
  const expiringCount = items.filter(isExpiring).length;
  const alertCount = items.filter(
    (item) => isLow(item) || isExpiring(item),
  ).length;
  const selectedItem = detailId
    ? (items.find((item) => item.id === detailId) ?? null)
    : null;

  function notify(message: string) {
    setToast(message);
  }
  function openView(next: ViewId) {
    setView(next);
    setQuery('');
    setCategoryId('all');
  }
  function updateItem(
    id: string,
    patch: Partial<InventoryItem>,
    message?: string,
  ) {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, ...patch, updatedAt: new Date().toISOString() }
          : item,
      ),
    );
    if (message) notify(message);
  }
  function restock(item: InventoryItem, event?: React.MouseEvent) {
    event?.stopPropagation();
    if (item.mode === 'count')
      updateItem(
        item.id,
        { quantity: item.quantity + 1 },
        `已为${item.name}补货 1 ${item.unit}`,
      );
    else updateItem(item.id, { level: 'full' }, `${item.name}已更新为充足`);
  }
  function consume(item: InventoryItem) {
    if (item.mode === 'count') {
      if (item.quantity <= 0) return notify('库存已经为 0');
      updateItem(
        item.id,
        { quantity: item.quantity - 1 },
        `已消耗 1 ${item.unit}${item.name}`,
      );
    } else {
      const index = LEVELS.findIndex((level) => level.value === item.level);
      updateItem(
        item.id,
        { level: LEVELS[Math.min(index + 1, LEVELS.length - 1)].value },
        `${item.name}余量已更新`,
      );
    }
  }
  function submitItem(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim()) return notify('请填写物品名称');
    const item: InventoryItem = {
      ...draft,
      id: `item-${Date.now()}`,
      name: draft.name.trim(),
      quantity: Math.max(0, Number(draft.quantity)),
      threshold: Math.max(0, Number(draft.threshold)),
      updatedAt: new Date().toISOString(),
    };
    setItems((current) => [item, ...current]);
    setAddOpen(false);
    setDraft(emptyDraft);
    notify(`已记下${item.name}`);
  }
  function addLocation(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newLocation.name.trim()) return notify('请填写位置名称');
    const location: Location = {
      id: `location-${Date.now()}`,
      name: newLocation.name.trim(),
      parentId: newLocation.room,
      path: `${parentLabels[newLocation.room]} / ${newLocation.name.trim()}`,
    };
    setLocations((current) => [...current, location]);
    setNewLocation({ room: 'kitchen', name: '' });
    setLocationOpen(false);
    notify('新位置已添加');
  }
  function resetData() {
    setItems(SEED_ITEMS);
    setLocations(LOCATIONS);
    setKitchenScene(DEFAULT_KITCHEN_SCENE);
    setQuery('');
    setView('twin');
    localStorage.removeItem(STORAGE_KEY);
    notify('示例数据已恢复');
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <Sidebar
        view={view}
        items={items}
        locations={locations}
        alertCount={alertCount}
        onNavigate={openView}
      />
      <section className="min-h-screen lg:ml-[248px]">
        <Topbar
          query={query}
          inputRef={searchRef}
          onSearch={(value) => {
            setQuery(value);
            if (value) setView('items');
          }}
        />
        <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-7 md:px-8 lg:pb-10 xl:px-10">
          {view === 'twin' ? (
            <KitchenTwinView
              items={items}
              locations={locations}
              config={kitchenScene}
              onConfigChange={(next) => {
                setKitchenScene(next);
                notify('厨房模型尺寸已更新');
              }}
              onOpen={setDetailId}
              onShow2d={() => openView('dashboard')}
            />
          ) : view === 'dashboard' ? (
            <CabinetDashboard
              items={items}
              locations={locations}
              lowCount={lowCount}
              expiringCount={expiringCount}
              onAdd={() => setAddOpen(true)}
              onOpen={setDetailId}
              onRestock={restock}
              onNavigate={openView}
              onZone={(locationId) => {
                setQuery(locationFor(locationId, locations).name);
                setView('items');
              }}
            />
          ) : view === 'locations' ? (
            <LocationsView
              items={items}
              locations={locations}
              onAdd={() => setLocationOpen(true)}
              onOpen={setDetailId}
            />
          ) : view === 'settings' ? (
            <SettingsView onReset={resetData} />
          ) : (
            <ItemsView
              title={view === 'restock' ? '待处理物品' : '所有物品'}
              subtitle={
                view === 'restock'
                  ? `${alertCount} 项库存或有效期需要留意`
                  : `${items.length} 种物品，随时知道放在哪里`
              }
              items={visibleItems}
              locations={locations}
              categoryId={categoryId}
              onCategory={setCategoryId}
              onAdd={() => setAddOpen(true)}
              onOpen={setDetailId}
              onRestock={restock}
            />
          )}
        </div>
      </section>

      <MobileNav view={view} alertCount={alertCount} onNavigate={openView} />
      <AddItemDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        draft={draft}
        setDraft={setDraft}
        locations={locations}
        onSubmit={submitItem}
      />
      <LocationDialog
        open={locationOpen}
        onOpenChange={setLocationOpen}
        value={newLocation}
        setValue={setNewLocation}
        onSubmit={addLocation}
      />
      <DetailDialog
        item={selectedItem}
        locations={locations}
        onClose={() => setDetailId(null)}
        onUpdate={updateItem}
        onConsume={consume}
        onRestock={restock}
        onDelete={(id) => {
          setItems((current) => current.filter((item) => item.id !== id));
          setDetailId(null);
          notify('物品已删除');
        }}
      />
      {toast ? (
        <output className="fixed bottom-24 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-[#19271f] px-4 py-2.5 text-sm font-medium text-white shadow-xl lg:bottom-7">
          {toast}
        </output>
      ) : null}
    </main>
  );
}

function Sidebar({
  view,
  items,
  locations,
  alertCount,
  onNavigate,
}: {
  view: ViewId;
  items: InventoryItem[];
  locations: Location[];
  alertCount: number;
  onNavigate: (view: ViewId) => void;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-[var(--hairline)] bg-[var(--sidebar)] px-5 py-6 lg:flex">
      <div className="flex items-center gap-3 px-2">
        <Logo />
        <div>
          <p className="font-serif text-[19px] font-semibold tracking-tight">
            小曾管家
          </p>
          <p className="mt-0.5 text-[11px] tracking-[.14em] text-muted-foreground">
            HOME STEWARD
          </p>
        </div>
      </div>
      <nav className="mt-10 space-y-1" aria-label="主导航">
        {nav.map((entry) => (
          <button
            key={entry.id}
            onClick={() => onNavigate(entry.id)}
            className={`nav-item ${view === entry.id ? 'nav-item-active' : ''}`}
          >
            <entry.icon className="size-[18px]" />
            <span>{entry.label}</span>
            {entry.id === 'restock' && alertCount ? (
              <span className="ml-auto rounded-full bg-[#ead9c4] px-2 py-0.5 text-[11px] text-[#8a5725]">
                {alertCount}
              </span>
            ) : null}
          </button>
        ))}
      </nav>
      <div className="mt-9 px-3 text-[11px] font-semibold tracking-[.12em] text-muted-foreground">
        柜体分区
      </div>
      <div className="mt-3 space-y-1">
        {locations.map((location) => (
          <button
            key={location.id}
            onClick={() => onNavigate('locations')}
            className="nav-item text-muted-foreground hover:bg-muted/70 hover:text-foreground"
          >
            <span className="size-2 rounded-full bg-[#879d8e]" />
            <span className="truncate">{location.name}</span>
            <span className="ml-auto text-xs">
              {items.filter((item) => item.locationId === location.id).length}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-auto rounded-[18px] border border-[var(--hairline)] bg-card p-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Sparkles className="size-4 text-primary" /> 数据保存在本机
        </div>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          当前浏览器已记录 {items.length} 种物品，可随时修改调试。
        </p>
      </div>
      <button
        onClick={() => onNavigate('settings')}
        className={`nav-item mt-3 text-muted-foreground ${view === 'settings' ? 'bg-muted text-foreground' : ''}`}
      >
        <Settings className="size-[18px]" /> 设置与调试
      </button>
    </aside>
  );
}

function Logo() {
  return (
    <div className="relative grid size-10 place-items-center rounded-[14px] bg-primary text-primary-foreground shadow-[0_7px_20px_rgba(39,94,70,.18)]">
      <Home className="size-5" strokeWidth={2.2} />
      <span className="absolute right-1.5 top-1.5 size-2 rounded-full border-2 border-primary bg-[#e0a15b]" />
    </div>
  );
}

function Topbar({
  query,
  onSearch,
  inputRef,
}: {
  query: string;
  onSearch: (value: string) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <header className="sticky top-0 z-10 flex h-[76px] items-center border-b border-[var(--hairline)] bg-background/90 px-5 backdrop-blur-xl md:px-8 xl:px-10">
      <div className="flex items-center gap-3 lg:hidden">
        <Logo />
        <span className="font-serif font-semibold">小曾管家</span>
      </div>
      <div className="relative ml-auto w-full max-w-[440px] lg:ml-0">
        <Search className="absolute left-3 top-1/2 size-[17px] -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="搜索物品、别名或位置…"
          className="h-10 rounded-xl border-transparent bg-muted/75 pl-10 pr-14 shadow-none focus-visible:border-primary/30 focus-visible:ring-primary/10"
          aria-label="搜索家庭物品"
        />
        <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-[var(--hairline)] bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground sm:block">
          ⌘ K
        </kbd>
      </div>
      <button
        aria-label="查看提醒"
        className="relative ml-4 grid size-10 place-items-center rounded-xl border border-[var(--hairline)] bg-card text-muted-foreground"
      >
        <Bell className="size-[18px]" />
        <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#bd6a52]" />
      </button>
    </header>
  );
}

export function LegacyDashboard({
  items,
  locations,
  lowCount,
  expiringCount,
  onAdd,
  onOpen,
  onRestock,
  onNavigate,
}: {
  items: InventoryItem[];
  locations: Location[];
  lowCount: number;
  expiringCount: number;
  onAdd: () => void;
  onOpen: (id: string) => void;
  onRestock: (item: InventoryItem, event?: React.MouseEvent) => void;
  onNavigate: (view: ViewId) => void;
}) {
  const attention = items.filter((item) => isLow(item) || isExpiring(item));
  const date = new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
  return (
    <>
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[.16em] text-primary">
            {date} · 我的家
          </p>
          <h1 className="mt-2 font-serif text-[clamp(30px,4vw,46px)] font-semibold leading-tight tracking-[-.035em]">
            家里一切有数。
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {items.length} 种物品分布在 {locations.length} 个位置，今天有{' '}
            {attention.length} 项需要留意。
          </p>
        </div>
        <Button
          onClick={onAdd}
          className="h-10 rounded-xl px-4 shadow-[0_8px_22px_rgba(39,94,70,.2)]"
        >
          <CirclePlus className="size-4" /> 记下一件物品
        </Button>
      </div>
      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        <SummaryCard
          icon={Boxes}
          label="物品总数"
          value={String(items.length)}
          note={`${new Set(items.map((item) => item.categoryId)).size} 个分类`}
        />
        <SummaryCard
          icon={PackageSearch}
          label="库存不足"
          value={String(lowCount)}
          note="需要补货"
          warning
        />
        <SummaryCard
          icon={CalendarDays}
          label="临期物品"
          value={String(expiringCount)}
          note="及时检查"
        />
      </div>
      <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1fr)_330px]">
        <ItemPanel
          title="常用物品"
          subtitle="最近查看与需要处理的库存"
          items={items.slice(0, 6)}
          locations={locations}
          onOpen={onOpen}
          onRestock={onRestock}
          onAll={() => onNavigate('items')}
        />
        <aside className="space-y-4">
          <section className="rounded-[22px] bg-primary p-5 text-primary-foreground shadow-[0_14px_35px_rgba(39,94,70,.17)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-[.12em] text-white/65">
                今日提醒
              </span>
              <span className="grid size-8 place-items-center rounded-full bg-white/10">
                <Bell className="size-4" />
              </span>
            </div>
            <h2 className="mt-5 font-serif text-2xl font-semibold">
              {attention.length
                ? `${attention.length} 项值得留意`
                : '库存状态良好'}
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/70">
              {attention.length
                ? `${lowCount} 项库存不足，${expiringCount} 项临近或已经超过有效期。`
                : '暂时没有需要补货或处理的物品。'}
            </p>
            <button
              onClick={() => onNavigate('restock')}
              className="mt-5 flex items-center gap-1 text-sm font-semibold"
            >
              逐项处理 <ChevronRight className="size-4" />
            </button>
          </section>
          <LocationShortcuts
            items={items}
            locations={locations}
            onNavigate={onNavigate}
          />
        </aside>
      </div>
    </>
  );
}

function CabinetDashboard({
  items,
  locations,
  lowCount,
  expiringCount,
  onAdd,
  onOpen,
  onNavigate,
  onZone,
}: {
  items: InventoryItem[];
  locations: Location[];
  lowCount: number;
  expiringCount: number;
  onAdd: () => void;
  onOpen: (id: string) => void;
  onRestock: (item: InventoryItem, event?: React.MouseEvent) => void;
  onNavigate: (view: ViewId) => void;
  onZone: (locationId: string) => void;
}) {
  const sinkZones = locations.filter((location) =>
    location.id.startsWith('sink-'),
  );
  const stove = locations.find(
    (location) => location.id === 'stove-lower-cabinet',
  );
  const attentionCount = lowCount + expiringCount;

  return (
    <>
      <header className="flex flex-col justify-between gap-5 border-b border-[var(--hairline)] pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[.18em] text-primary">
            我的家 / 厨房
          </p>
          <h1 className="mt-2 font-serif text-[clamp(34px,5vw,54px)] font-semibold leading-none tracking-[-.045em]">
            柜体地图
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            先按柜子找，再按分区确认。这里展示的是可替换的公开演示数据。
          </p>
        </div>
        <div className="flex items-center gap-3">
          {attentionCount ? (
            <button
              onClick={() => onNavigate('restock')}
              className="flex h-10 items-center gap-2 rounded-full border border-[#d9b38d] bg-[#fff8ef] px-4 text-xs font-semibold text-[#8f5628]"
            >
              <span className="size-2 rounded-full bg-[#bd6a52]" />
              {attentionCount} 项待处理
            </button>
          ) : null}
          <Button onClick={onAdd} className="h-10 rounded-full px-5">
            <Plus className="size-4" /> 添加物品
          </Button>
        </div>
      </header>

      <section className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,.75fr)]">
        <article className="overflow-hidden rounded-[28px] border border-[#cfcac0] bg-[#ece8de] shadow-[0_24px_70px_rgba(45,49,43,.08)]">
          <div className="flex items-center justify-between border-b border-[#cbc5b9] px-6 py-5 md:px-8">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-semibold tracking-[.17em] text-[#756e63]">
                  柜体 01
                </span>
                <span className="rounded-full bg-white/70 px-2.5 py-1 text-[10px] font-semibold text-[#696258]">
                  {
                    items.filter((item) => item.locationId.startsWith('sink-'))
                      .length
                  }{' '}
                  件
                </span>
              </div>
              <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight md:text-[28px]">
                洗菜池下柜
              </h2>
            </div>
            <div className="hidden text-right text-xs leading-5 text-[#777066] sm:block">
              3 个分区
              <br />
              药品与日用储备
            </div>
          </div>

          <CabinetPhoto
            src="/cabinets/demo-sink-cabinet.svg"
            alt="水槽下柜的公开演示收纳分区示意"
            label="水槽下柜示意"
            imagePosition="center 58%"
            hotspots={sinkZones.map((location) => {
              const zoneItems = items.filter(
                (item) => item.locationId === location.id,
              );
              const zoneCode = location.name.split(' · ')[0];
              const positions: Record<string, { x: string; y: string }> = {
                A区: { x: '78%', y: '70%' },
                B区: { x: '17%', y: '34%' },
                C区: { x: '48%', y: '58%' },
              };
              return {
                label: location.name,
                meta: `${zoneItems.length} 件`,
                ...(positions[zoneCode] ?? { x: '50%', y: '50%' }),
                onClick: () => onZone(location.id),
              };
            })}
          />

          <div className="grid gap-px bg-[#c9c3b7] md:grid-cols-[1.35fr_.82fr_.82fr]">
            {sinkZones.map((location, index) => {
              const zoneItems = items.filter(
                (item) => item.locationId === location.id,
              );
              return (
                <CabinetZone
                  key={location.id}
                  location={location}
                  items={zoneItems}
                  variant={
                    index === 0 ? 'blue' : index === 1 ? 'linen' : 'sage'
                  }
                  onOpen={() => onZone(location.id)}
                  onItemOpen={onOpen}
                />
              );
            })}
          </div>
        </article>

        {stove ? (
          <article className="overflow-hidden rounded-[28px] border border-[#d4c4b7] bg-[#eee3d8] shadow-[0_24px_70px_rgba(58,43,33,.07)]">
            <div className="flex items-center justify-between border-b border-[#d5c4b5] px-6 py-5">
              <div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold tracking-[.17em] text-[#806b5d]">
                    柜体 02
                  </span>
                  <span className="rounded-full bg-white/60 px-2.5 py-1 text-[10px] font-semibold text-[#755e4f]">
                    {
                      items.filter((item) => item.locationId === stove.id)
                        .length
                    }{' '}
                    件
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight md:text-[28px]">
                  烹饪下柜
                </h2>
              </div>
            </div>
            <CabinetPhoto
              src="/cabinets/demo-cooking-cabinet.svg"
              alt="烹饪下柜的公开演示收纳分区示意"
              label="烹饪下柜示意"
              imagePosition="center 60%"
              hotspots={[
                {
                  label: '烹饪下柜',
                  meta: `${items.filter((item) => item.locationId === stove.id).length} 件`,
                  x: '54%',
                  y: '66%',
                  onClick: () => onZone(stove.id),
                },
              ]}
            />
            <StoveCabinet
              items={items.filter((item) => item.locationId === stove.id)}
              onOpen={() => onZone(stove.id)}
              onItemOpen={onOpen}
            />
          </article>
        ) : null}
      </section>

      <section className="mt-8 flex flex-col gap-4 border-t border-[var(--hairline)] pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold">查看方式</p>
          <p className="mt-1 text-xs text-muted-foreground">
            柜体地图用于快速定位，完整清单用于搜索、补货和修改数量。
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => onNavigate('items')}
          >
            <ClipboardList className="size-4" /> 完整清单
          </Button>
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => onNavigate('locations')}
          >
            <MapPin className="size-4" /> 位置管理
          </Button>
        </div>
      </section>
    </>
  );
}

function CabinetPhoto({
  src,
  alt,
  label,
  imagePosition,
  hotspots,
}: {
  src: string;
  alt: string;
  label: string;
  imagePosition: string;
  hotspots: {
    label: string;
    meta: string;
    x: string;
    y: string;
    onClick: () => void;
  }[];
}) {
  return (
    <figure className="relative h-[230px] overflow-hidden border-b border-black/10 bg-[#2b2b28] sm:h-[270px]">
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(min-width: 1280px) 62vw, 100vw"
        className="object-cover"
        style={{ objectPosition: imagePosition }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/22 via-transparent to-black/42" />
      <figcaption className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/25 bg-black/45 px-3 py-1.5 text-[10px] font-semibold tracking-[.12em] text-white backdrop-blur-md">
        {label}
      </figcaption>

      {hotspots.map((hotspot) => (
        <button
          type="button"
          key={hotspot.label}
          onClick={hotspot.onClick}
          aria-label={`查看${hotspot.label}的 ${hotspot.meta}物品`}
          className="group absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-white/45 bg-black/58 p-2 text-left text-white shadow-[0_8px_22px_rgba(0,0,0,.24)] backdrop-blur-md transition hover:scale-[1.03] hover:bg-black/72 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:py-2 sm:pl-2 sm:pr-3"
          style={{ left: hotspot.x, top: hotspot.y }}
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-[10px] font-bold text-[#304e61] ring-4 ring-white/20">
            {hotspot.label.slice(0, 1)}
          </span>
          <span className="hidden max-w-[132px] min-w-0 sm:block">
            <span className="block truncate text-[11px] font-semibold leading-4">
              {hotspot.label}
            </span>
            <span className="block text-[9px] leading-3 text-white/70">
              {hotspot.meta} · 点击定位
            </span>
          </span>
        </button>
      ))}
    </figure>
  );
}

function CabinetZone({
  location,
  items,
  variant,
  onOpen,
  onItemOpen,
}: {
  location: Location;
  items: InventoryItem[];
  variant: 'blue' | 'linen' | 'sage';
  onOpen: () => void;
  onItemOpen: (id: string) => void;
}) {
  const zones = Array.from(new Set(items.map((item) => item.subCategory)));
  const [expandedZone, setExpandedZone] = useState<string | null>(null);
  const style =
    variant === 'blue'
      ? 'bg-[#335f7b] text-white'
      : variant === 'sage'
        ? 'bg-[#dfe5d8] text-[#2d3d31]'
        : 'bg-[#f8f5ed] text-[#352f29]';
  const muted = variant === 'blue' ? 'text-white/62' : 'text-black/48';

  return (
    <section className={`flex min-h-[490px] flex-col p-5 md:p-6 ${style}`}>
      <button onClick={onOpen} className="text-left">
        <div className="flex items-start justify-between gap-3">
          <span
            className={`text-[11px] font-semibold tracking-[.16em] ${muted}`}
          >
            {location.name.split(' · ')[0]}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${variant === 'blue' ? 'bg-white/12 text-white' : 'bg-black/6'}`}
          >
            {items.length} 件
          </span>
        </div>
        <h3 className="mt-3 font-serif text-[25px] font-semibold leading-tight">
          {location.name.split(' · ')[1] ?? location.name}
        </h3>
        <p className={`mt-2 text-xs leading-5 ${muted}`}>
          {location.path.replace('厨房 / ', '')}
        </p>
      </button>

      <div
        className={`mt-7 max-h-[296px] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin] ${
          variant === 'blue'
            ? '[scrollbar-color:rgba(255,255,255,.38)_transparent]'
            : '[scrollbar-color:rgba(45,61,49,.28)_transparent]'
        }`}
        aria-label={`${location.name}用途分类`}
      >
        {zones.map((zone) => {
          const count = items.filter(
            (item) => item.subCategory === zone,
          ).length;
          const zoneItems = items.filter((item) => item.subCategory === zone);
          const isExpanded = expandedZone === zone;
          return (
            <div
              key={zone}
              className={`overflow-hidden rounded-xl text-xs transition-colors ${
                variant === 'blue' ? 'bg-white/9' : 'bg-white/55'
              }`}
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setExpandedZone(isExpanded ? null : zone)}
                className={`flex w-full items-center gap-2 px-3 py-2.5 text-left transition-colors ${
                  variant === 'blue' ? 'hover:bg-white/8' : 'hover:bg-white/65'
                }`}
              >
                <span className="min-w-0 flex-1 truncate">
                  {zone || '未分类'}
                </span>
                <span className={muted}>{count}</span>
                <ChevronDown
                  className={`size-3.5 shrink-0 transition-transform duration-200 ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isExpanded ? (
                <div
                  className={`space-y-1 border-t px-2 pb-2 pt-2 ${
                    variant === 'blue'
                      ? 'border-white/10 bg-black/8'
                      : 'border-black/6 bg-white/38'
                  }`}
                >
                  {zoneItems.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => onItemOpen(item.id)}
                      className={`flex w-full items-start justify-between gap-3 rounded-lg px-2 py-2 text-left transition-colors ${
                        variant === 'blue'
                          ? 'hover:bg-white/8'
                          : 'hover:bg-white/80'
                      }`}
                    >
                      <span className="min-w-0 flex-1 font-medium leading-5">
                        {item.name}
                      </span>
                      <span className={`shrink-0 text-right ${muted}`}>
                        <span className="block">{stockLabel(item)}</span>
                        {item.expiry ? (
                          <span className="mt-0.5 block text-[10px]">
                            至 {formatExpiry(item)}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-auto border-t border-current/10 pt-5">
        <div className="mb-3 flex -space-x-1.5">
          {items.slice(0, 5).map((item) => (
            <button
              title={item.name}
              key={item.id}
              onClick={() => onItemOpen(item.id)}
              className={`grid size-8 place-items-center rounded-full border-2 text-[10px] font-bold ${variant === 'blue' ? 'border-[#335f7b] bg-white/90 text-[#335f7b]' : 'border-current/10 bg-white text-[#445248]'}`}
            >
              {item.name.slice(0, 1)}
            </button>
          ))}
        </div>
        <button
          onClick={onOpen}
          className="flex w-full items-center justify-between text-sm font-semibold"
        >
          查看分区物品 <ChevronRight className="size-4" />
        </button>
      </div>
    </section>
  );
}

function StoveCabinet({
  items,
  onOpen,
  onItemOpen,
}: {
  items: InventoryItem[];
  onOpen: () => void;
  onItemOpen: (id: string) => void;
}) {
  const groups = Array.from(new Set(items.map((item) => item.subCategory)));
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  return (
    <div className="flex min-h-[490px] flex-col p-5">
      <div className="grid max-h-[390px] flex-1 gap-3 overflow-y-auto pr-1 [scrollbar-color:rgba(128,96,73,.3)_transparent] [scrollbar-width:thin] sm:grid-cols-2 xl:grid-cols-1">
        {groups.map((group) => {
          const groupItems = items.filter((item) => item.subCategory === group);
          const isExpanded = expandedGroup === group;
          return (
            <section key={group} className="self-start rounded-2xl bg-white/65">
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setExpandedGroup(isExpanded ? null : group)}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
              >
                <h3 className="min-w-0 flex-1 text-sm font-semibold">
                  {group || '未分类'}
                </h3>
                <span className="text-[11px] text-[#816d5f]">
                  {groupItems.length} 件
                </span>
                <ChevronDown
                  className={`size-4 text-[#816d5f] transition-transform duration-200 ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isExpanded ? (
                <div className="flex flex-wrap gap-2 border-t border-[#dfd0c3] px-4 pb-4 pt-3">
                  {groupItems.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => onItemOpen(item.id)}
                      className="rounded-full border border-[#dfd0c3] bg-white px-2.5 py-1.5 text-[11px] font-medium transition-colors hover:border-[#9b7255]"
                    >
                      {item.name} · {stockLabel(item)}
                    </button>
                  ))}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
      <button
        onClick={onOpen}
        className="mt-4 flex w-full items-center justify-between border-t border-[#d5c4b5] pt-4 text-sm font-semibold"
      >
        查看烹饪下柜 <ChevronRight className="size-4" />
      </button>
    </div>
  );
}

function ItemsView({
  title,
  subtitle,
  items,
  locations,
  categoryId,
  onCategory,
  onAdd,
  onOpen,
  onRestock,
}: {
  title: string;
  subtitle: string;
  items: InventoryItem[];
  locations: Location[];
  categoryId: string;
  onCategory: (id: string) => void;
  onAdd: () => void;
  onOpen: (id: string) => void;
  onRestock: (item: InventoryItem, event?: React.MouseEvent) => void;
}) {
  return (
    <>
      <PageHeading
        title={title}
        subtitle={subtitle}
        action={
          <Button onClick={onAdd} className="h-10 rounded-xl">
            <CirclePlus className="size-4" /> 添加物品
          </Button>
        }
      />
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        <FilterChip
          active={categoryId === 'all'}
          onClick={() => onCategory('all')}
        >
          全部
        </FilterChip>
        {CATEGORIES.map((category) => (
          <FilterChip
            key={category.id}
            active={categoryId === category.id}
            onClick={() => onCategory(category.id)}
          >
            <span
              className="size-2 rounded-full"
              style={{ background: category.color }}
            />
            {category.name}
          </FilterChip>
        ))}
      </div>
      <div className="mt-4">
        <ItemPanel
          title={`${items.length} 项结果`}
          subtitle="点击物品查看详情和更新库存"
          items={items}
          locations={locations}
          onOpen={onOpen}
          onRestock={onRestock}
        />
      </div>
    </>
  );
}

function ItemPanel({
  title,
  subtitle,
  items,
  locations,
  onOpen,
  onRestock,
  onAll,
}: {
  title: string;
  subtitle: string;
  items: InventoryItem[];
  locations: Location[];
  onOpen: (id: string) => void;
  onRestock: (item: InventoryItem, event?: React.MouseEvent) => void;
  onAll?: () => void;
}) {
  return (
    <section className="overflow-hidden rounded-[22px] border border-[var(--hairline)] bg-card shadow-[0_14px_40px_rgba(38,52,43,.045)]">
      <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4 md:px-6">
        <div>
          <h2 className="font-serif text-xl font-semibold">{title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        {onAll ? (
          <button
            onClick={onAll}
            className="flex items-center gap-1 text-xs font-semibold text-primary"
          >
            查看全部 <ChevronRight className="size-4" />
          </button>
        ) : null}
      </div>
      <div className="divide-y divide-[var(--hairline)]">
        {items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            locations={locations}
            onOpen={onOpen}
            onRestock={onRestock}
          />
        ))}
        {!items.length ? (
          <div className="px-6 py-20 text-center">
            <PackageSearch className="mx-auto size-9 text-muted-foreground/45" />
            <p className="mt-3 text-sm font-medium">没有找到对应物品</p>
            <p className="mt-1 text-xs text-muted-foreground">
              换个搜索词或添加一件新物品
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ItemRow({
  item,
  locations,
  onOpen,
  onRestock,
}: {
  item: InventoryItem;
  locations: Location[];
  onOpen: (id: string) => void;
  onRestock: (item: InventoryItem, event?: React.MouseEvent) => void;
}) {
  const category = categoryFor(item.categoryId);
  const low = isLow(item);
  const expiring = isExpiring(item);
  const expiryDays = daysUntil(item.expiry);
  return (
    <article className="group flex items-center gap-2 px-3 transition-colors hover:bg-muted/35 md:px-5">
      <button
        type="button"
        onClick={() => onOpen(item.id)}
        className="flex min-w-0 flex-1 items-center gap-3 py-3.5 text-left md:gap-4"
      >
        <CategoryIcon categoryId={item.categoryId} surface={category.surface} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold">{item.name}</h3>
            {low ? (
              <span className="status-chip status-warning">库存不足</span>
            ) : null}
            {item.subCategory ? (
              <span className="status-chip bg-muted text-muted-foreground">
                {item.subCategory}
              </span>
            ) : null}
            {expiring ? (
              <span className="status-chip status-expiry">
                {expiryDays !== null && expiryDays < 0 ? '已过期' : '临期'}
              </span>
            ) : null}
          </div>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {locationFor(item.locationId, locations).path.replace(' / ', ' · ')}
          </p>
        </div>
        <div className="hidden text-right sm:block">
          <p className={`text-sm font-semibold ${low ? 'text-[#a45d27]' : ''}`}>
            {stockLabel(item)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {expiring && expiryDays !== null
              ? expiryDays < 0
                ? `过期 ${Math.abs(expiryDays)} 天`
                : `${expiryDays} 天后到期`
              : '最近已确认'}
          </p>
        </div>
        {!low ? (
          <ChevronRight className="size-4 text-muted-foreground/60" />
        ) : null}
      </button>
      {low ? (
        <Button
          variant="outline"
          size="sm"
          className="ml-1 rounded-lg text-primary"
          onClick={(event) => onRestock(item, event)}
        >
          补货
        </Button>
      ) : null}
    </article>
  );
}

function CategoryIcon({
  categoryId,
  surface,
}: {
  categoryId: string;
  surface: string;
}) {
  const Icon =
    categoryId === 'pet'
      ? Cat
      : categoryId === 'bathroom'
        ? Bath
        : categoryId === 'medicine'
          ? PackageCheck
          : Boxes;
  return (
    <div
      className="grid size-11 shrink-0 place-items-center rounded-[14px] text-[#34463b]"
      style={{ background: surface }}
    >
      <Icon className="size-5" />
    </div>
  );
}

export function LegacyLocationsView({
  items,
  locations,
  onAdd,
  onOpen,
}: {
  items: InventoryItem[];
  locations: Location[];
  onAdd: () => void;
  onOpen: (id: string) => void;
}) {
  const rooms = Object.entries(parentLabels).filter(([roomId]) =>
    locations.some((location) => location.parentId === roomId),
  );
  return (
    <>
      <PageHeading
        title="存放位置"
        subtitle={`${locations.length} 个具体位置，按空间快速反查物品`}
        action={
          <Button onClick={onAdd} className="h-10 rounded-xl">
            <Plus className="size-4" /> 添加位置
          </Button>
        }
      />
      <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rooms.map(([roomId, roomName]) => {
          const children = locations.filter(
            (location) => location.parentId === roomId,
          );
          const roomItems = items.filter((item) =>
            children.some((location) => location.id === item.locationId),
          );
          return (
            <section
              key={roomId}
              className="rounded-[22px] border border-[var(--hairline)] bg-card p-5 shadow-[0_10px_32px_rgba(38,52,43,.04)]"
            >
              <div className="flex items-start justify-between">
                <div className="grid size-11 place-items-center rounded-[14px] bg-primary/10 text-primary">
                  <MapPin className="size-5" />
                </div>
                <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
                  {roomItems.length} 种物品
                </span>
              </div>
              <h2 className="mt-4 font-serif text-xl font-semibold">
                {roomName}
              </h2>
              <div className="mt-4 space-y-2">
                {children.length ? (
                  children.map((location) => (
                    <div
                      key={location.id}
                      className="rounded-xl bg-muted/55 px-3 py-3"
                    >
                      <div className="flex items-center justify-between text-sm font-medium">
                        <span>{location.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {
                            items.filter(
                              (item) => item.locationId === location.id,
                            ).length
                          }{' '}
                          项
                        </span>
                      </div>
                      <div className="mt-2 flex -space-x-1">
                        {items
                          .filter((item) => item.locationId === location.id)
                          .slice(0, 4)
                          .map((item) => (
                            <button
                              title={item.name}
                              onClick={() => onOpen(item.id)}
                              key={item.id}
                              className="grid size-7 place-items-center rounded-full border-2 border-card text-[10px] font-semibold text-[#34463b]"
                              style={{
                                background: categoryFor(item.categoryId)
                                  .surface,
                              }}
                            >
                              {item.name.slice(0, 1)}
                            </button>
                          ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-5 text-center text-xs text-muted-foreground">
                    还没有具体位置
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

function LocationsView({
  items,
  locations,
  onAdd,
  onOpen,
}: {
  items: InventoryItem[];
  locations: Location[];
  onAdd: () => void;
  onOpen: (id: string) => void;
}) {
  const cabinets = [
    {
      name: '洗菜池下柜',
      description: 'A / B / C 三个分区',
      ids: ['sink-a-medicine-box', 'sink-b-hooks', 'sink-c-left'],
    },
    {
      name: '灶台下柜',
      description: '厨具、调料与厨房耗材',
      ids: ['stove-lower-cabinet'],
    },
  ];

  return (
    <>
      <PageHeading
        title="柜体与分区"
        subtitle="2 个柜体、4 个明确位置；点击物品可直接更新库存"
        action={
          <Button onClick={onAdd} className="h-10 rounded-full px-5">
            <Plus className="size-4" /> 添加位置
          </Button>
        }
      />
      <div className="mt-8 space-y-8">
        {cabinets.map((cabinet, cabinetIndex) => {
          const cabinetLocations = locations.filter((location) =>
            cabinet.ids.includes(location.id),
          );
          const cabinetItems = items.filter((item) =>
            cabinet.ids.includes(item.locationId),
          );
          return (
            <section key={cabinet.name}>
              <div className="mb-4 flex items-end justify-between border-b border-[var(--hairline)] pb-3">
                <div>
                  <p className="text-[10px] font-semibold tracking-[.18em] text-muted-foreground">
                    柜体 0{cabinetIndex + 1}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-semibold">
                    {cabinet.name}
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground">
                  {cabinet.description} · {cabinetItems.length} 件
                </p>
              </div>
              <div
                className={`grid gap-4 ${cabinetLocations.length > 1 ? 'md:grid-cols-3' : ''}`}
              >
                {cabinetLocations.map((location, index) => {
                  const zoneItems = items.filter(
                    (item) => item.locationId === location.id,
                  );
                  const subcategories = Array.from(
                    new Set(zoneItems.map((item) => item.subCategory)),
                  );
                  return (
                    <article
                      key={location.id}
                      className={`rounded-[22px] border p-5 ${index === 0 && cabinetIndex === 0 ? 'border-[#7393a8] bg-[#edf4f7]' : 'border-[var(--hairline)] bg-card'}`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-[10px] font-semibold tracking-[.16em] text-muted-foreground">
                            {location.name.split(' · ')[0]}
                          </p>
                          <h3 className="mt-2 font-serif text-xl font-semibold">
                            {location.name.split(' · ')[1] ?? location.name}
                          </h3>
                        </div>
                        <span className="rounded-full bg-background px-2.5 py-1 text-[11px] font-semibold">
                          {zoneItems.length} 件
                        </span>
                      </div>
                      <div className="mt-5 flex flex-wrap gap-2">
                        {subcategories.map((subcategory) => (
                          <span
                            key={subcategory}
                            className="rounded-full border border-[var(--hairline)] bg-background/70 px-2.5 py-1.5 text-[11px] text-muted-foreground"
                          >
                            {subcategory} ·{' '}
                            {
                              zoneItems.filter(
                                (item) => item.subCategory === subcategory,
                              ).length
                            }
                          </span>
                        ))}
                      </div>
                      <div className="mt-5 border-t border-[var(--hairline)] pt-4">
                        <p className="mb-3 text-[10px] font-semibold tracking-[.14em] text-muted-foreground">
                          物品速览
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {zoneItems.slice(0, 8).map((item) => (
                            <button
                              key={item.id}
                              onClick={() => onOpen(item.id)}
                              className="rounded-lg bg-background px-2.5 py-2 text-[11px] font-medium hover:text-primary"
                            >
                              {item.name}
                            </button>
                          ))}
                          {zoneItems.length > 8 ? (
                            <span className="px-2 py-2 text-[11px] text-muted-foreground">
                              +{zoneItems.length - 8}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

function SettingsView({ onReset }: { onReset: () => void }) {
  return (
    <>
      <PageHeading
        title="设置与调试"
        subtitle="用于 MVP 阶段快速恢复环境和检查数据行为"
      />
      <section className="mt-7 max-w-2xl rounded-[22px] border border-[var(--hairline)] bg-card p-6">
        <div className="flex items-start gap-4">
          <div className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-primary/10 text-primary">
            <Settings className="size-5" />
          </div>
          <div>
            <h2 className="font-serif text-xl font-semibold">本地数据模式</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              数据保存在当前浏览器的 localStorage
              中，刷新页面不会消失。更换浏览器或清除站点数据后需要重新录入。
            </p>
          </div>
        </div>
        <div className="mt-6 rounded-xl bg-muted/60 p-4">
          <p className="text-sm font-medium">调试工具</p>
          <p className="mt-1 text-xs text-muted-foreground">
            恢复初始库存、收纳位置和厨房三维模型，便于重复体验产品流程。
          </p>
          <Button
            onClick={onReset}
            variant="outline"
            className="mt-4 rounded-xl"
          >
            <RotateCcw className="size-4" /> 恢复示例数据
          </Button>
        </div>
      </section>
    </>
  );
}

function AddItemDialog({
  open,
  onOpenChange,
  draft,
  setDraft,
  locations,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: ItemDraft;
  setDraft: React.Dispatch<React.SetStateAction<ItemDraft>>;
  locations: Location[];
  onSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void;
}) {
  const field = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-0 sm:max-w-[620px]">
        <form onSubmit={onSubmit}>
          <DialogHeader className="px-6 pt-6">
            <DialogTitle className="font-serif text-2xl">
              记下一件物品
            </DialogTitle>
            <DialogDescription>
              名称、库存和位置是最重要的信息，其他可以以后补充。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 px-6 py-5 sm:grid-cols-2">
            <FormField label="物品名称" required className="sm:col-span-2">
              <Input
                value={draft.name}
                onChange={(event) => field('name', event.target.value)}
                placeholder="例如：云南白药牙膏"
                className="h-10"
              />
            </FormField>
            <FormField label="类别">
              <NativeSelect
                className="w-full"
                value={draft.categoryId}
                onChange={(event) => field('categoryId', event.target.value)}
              >
                {CATEGORIES.map((category) => (
                  <NativeSelectOption key={category.id} value={category.id}>
                    {category.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField label="用途／子类">
              <Input
                value={draft.subCategory}
                onChange={(event) => field('subCategory', event.target.value)}
                placeholder="例如：肠胃、外用、锅具"
                className="h-10"
              />
            </FormField>
            <FormField label="存放位置">
              <NativeSelect
                className="w-full"
                value={draft.locationId}
                onChange={(event) => field('locationId', event.target.value)}
              >
                {locations.map((location) => (
                  <NativeSelectOption key={location.id} value={location.id}>
                    {location.path}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField label="库存记录方式">
              <NativeSelect
                className="w-full"
                value={draft.mode}
                onChange={(event) =>
                  field('mode', event.target.value as InventoryMode)
                }
              >
                <NativeSelectOption value="count">按件计数</NativeSelectOption>
                <NativeSelectOption value="level">模糊余量</NativeSelectOption>
              </NativeSelect>
            </FormField>
            {draft.mode === 'count' ? (
              <>
                <FormField label="当前数量">
                  <Input
                    type="number"
                    min="0"
                    value={draft.quantity}
                    onChange={(event) =>
                      field('quantity', Number(event.target.value))
                    }
                    className="h-10"
                  />
                </FormField>
                <FormField label="单位">
                  <Input
                    value={draft.unit}
                    onChange={(event) => field('unit', event.target.value)}
                    placeholder="卷、支、盒"
                    className="h-10"
                  />
                </FormField>
                <FormField label="最低库存">
                  <Input
                    type="number"
                    min="0"
                    value={draft.threshold}
                    onChange={(event) =>
                      field('threshold', Number(event.target.value))
                    }
                    className="h-10"
                  />
                </FormField>
              </>
            ) : (
              <FormField label="当前余量">
                <NativeSelect
                  className="w-full"
                  value={draft.level}
                  onChange={(event) =>
                    field('level', event.target.value as InventoryLevel)
                  }
                >
                  {LEVELS.map((level) => (
                    <NativeSelectOption key={level.value} value={level.value}>
                      {level.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </FormField>
            )}
            <FormField label="有效期">
              <Input
                type="date"
                value={draft.expiry}
                onChange={(event) => field('expiry', event.target.value)}
                className="h-10"
              />
            </FormField>
            <FormField label="搜索别名">
              <Input
                value={draft.aliases}
                onChange={(event) => field('aliases', event.target.value)}
                placeholder="退烧药、止痛药"
                className="h-10"
              />
            </FormField>
            <FormField label="备注" className="sm:col-span-2">
              <Textarea
                value={draft.notes}
                onChange={(event) => field('notes', event.target.value)}
                placeholder="规格、用法或其他需要记住的信息"
              />
            </FormField>
          </div>
          <DialogFooter className="px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button type="submit">记下这件物品</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LocationDialog({
  open,
  onOpenChange,
  value,
  setValue,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: { room: string; name: string };
  setValue: React.Dispatch<
    React.SetStateAction<{ room: string; name: string }>
  >;
  onSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">
              添加存放位置
            </DialogTitle>
            <DialogDescription>位置越具体，之后找东西越快。</DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 py-4">
            <FormField label="所属房间">
              <NativeSelect
                className="w-full"
                value={value.room}
                onChange={(event) =>
                  setValue((current) => ({
                    ...current,
                    room: event.target.value,
                  }))
                }
              >
                {Object.entries(parentLabels).map(([id, label]) => (
                  <NativeSelectOption key={id} value={id}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField label="具体位置" required>
              <Input
                value={value.name}
                onChange={(event) =>
                  setValue((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                placeholder="例如：水槽下方、第三层抽屉"
                className="h-10"
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button type="submit">添加位置</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DetailDialog({
  item,
  locations,
  onClose,
  onUpdate,
  onConsume,
  onRestock,
  onDelete,
}: {
  item: InventoryItem | null;
  locations: Location[];
  onClose: () => void;
  onUpdate: (
    id: string,
    patch: Partial<InventoryItem>,
    message?: string,
  ) => void;
  onConsume: (item: InventoryItem) => void;
  onRestock: (item: InventoryItem) => void;
  onDelete: (id: string) => void;
}) {
  if (!item) return null;
  const category = categoryFor(item.categoryId);
  const expiryDays = daysUntil(item.expiry);
  return (
    <Dialog open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="p-0 sm:max-w-[520px]">
        <div className="px-6 pt-6">
          <div className="flex items-center gap-4">
            <CategoryIcon
              categoryId={item.categoryId}
              surface={category.surface}
            />
            <div>
              <p className="text-xs text-muted-foreground">
                {category.name}
                {item.subCategory ? ` · ${item.subCategory}` : ''}
              </p>
              <DialogTitle className="mt-1 font-serif text-2xl">
                {item.name}
              </DialogTitle>
            </div>
          </div>
          <DialogDescription className="sr-only">
            查看和更新{item.name}的库存与存放位置
          </DialogDescription>
          <div className="mt-6 rounded-[18px] bg-muted/55 p-5 text-center">
            <p className="text-xs text-muted-foreground">当前库存</p>
            <p
              className={`mt-1 text-4xl font-semibold tracking-tight ${isLow(item) ? 'text-[#a45d27]' : 'text-primary'}`}
            >
              {stockLabel(item)}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              {item.mode === 'count' ? (
                <>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="减少库存"
                    onClick={() => onConsume(item)}
                  >
                    <Minus />
                  </Button>
                  <Button
                    size="icon"
                    aria-label="增加库存"
                    onClick={() => onRestock(item)}
                  >
                    <Plus />
                  </Button>
                </>
              ) : (
                <NativeSelect
                  value={item.level}
                  onChange={(event) =>
                    onUpdate(
                      item.id,
                      { level: event.target.value as InventoryLevel },
                      '余量已更新',
                    )
                  }
                >
                  {LEVELS.map((level) => (
                    <NativeSelectOption key={level.value} value={level.value}>
                      {level.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
            </div>
          </div>
          <div className="mt-5 space-y-4">
            <FormField label="存放位置">
              <NativeSelect
                className="w-full"
                value={item.locationId}
                onChange={(event) =>
                  onUpdate(
                    item.id,
                    { locationId: event.target.value },
                    '存放位置已更新',
                  )
                }
              >
                {locations.map((location) => (
                  <NativeSelectOption key={location.id} value={location.id}>
                    {location.path}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--hairline)] p-3">
                <p className="text-[11px] text-muted-foreground">最低库存</p>
                <p className="mt-1 text-sm font-semibold">
                  {item.mode === 'count'
                    ? `${item.threshold} ${item.unit}`
                    : '余量较少'}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--hairline)] p-3">
                <p className="text-[11px] text-muted-foreground">有效期</p>
                <p
                  className={`mt-1 text-sm font-semibold ${expiryDays !== null && expiryDays <= 30 ? 'text-[#a05549]' : ''}`}
                >
                  {formatExpiry(item)}
                </p>
              </div>
            </div>
            {item.notes ? (
              <div className="rounded-xl bg-muted/55 p-3 text-sm leading-6 text-muted-foreground">
                {item.notes}
              </div>
            ) : null}
          </div>
        </div>
        <DialogFooter className="mt-6 flex-row justify-between px-6 py-4">
          <Button
            type="button"
            variant="destructive"
            onClick={() => onDelete(item.id)}
          >
            <Trash2 className="size-4" /> 删除
          </Button>
          <Button type="button" onClick={onClose}>
            完成
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FormField({
  label,
  required,
  className = '',
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block space-y-2 ${className}`}>
      <span className="flex items-center gap-1 text-sm font-medium">
        {label}
        {required ? <span className="text-destructive">*</span> : null}
      </span>
      {children}
    </label>
  );
}
function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${active ? 'border-primary bg-primary text-white' : 'border-[var(--hairline)] bg-card text-muted-foreground hover:text-foreground'}`}
    >
      {children}
    </button>
  );
}
function PageHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="text-xs font-semibold tracking-[.16em] text-primary">
          我的家 · 实时库存
        </p>
        <h1 className="mt-2 font-serif text-[clamp(30px,4vw,44px)] font-semibold tracking-[-.035em]">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
function SummaryCard({
  icon: Icon,
  label,
  value,
  note,
  warning = false,
}: {
  icon: typeof Boxes;
  label: string;
  value: string;
  note: string;
  warning?: boolean;
}) {
  return (
    <article className="flex items-center gap-4 rounded-[18px] border border-[var(--hairline)] bg-card px-5 py-4 shadow-[0_8px_26px_rgba(38,52,43,.035)]">
      <div
        className={`grid size-11 place-items-center rounded-[14px] ${warning ? 'bg-[#f2e2ce] text-[#9b5a26]' : 'bg-primary/10 text-primary'}`}
      >
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold tracking-tight">{value}</p>
      </div>
      <span className="ml-auto text-xs text-muted-foreground">{note}</span>
    </article>
  );
}
function LocationShortcuts({
  items,
  locations,
  onNavigate,
}: {
  items: InventoryItem[];
  locations: Location[];
  onNavigate: (view: ViewId) => void;
}) {
  return (
    <section className="rounded-[22px] border border-[var(--hairline)] bg-card p-5">
      <p className="text-xs font-semibold tracking-[.12em] text-muted-foreground">
        快捷定位
      </p>
      <div className="mt-4 space-y-2">
        {locations.slice(0, 3).map((location) => (
          <button
            onClick={() => onNavigate('locations')}
            key={location.id}
            className="flex w-full items-center rounded-xl bg-muted/55 px-3 py-3 text-sm font-medium hover:bg-muted"
          >
            <MapPin className="mr-2 size-4 text-primary" />
            {location.name}
            <span className="ml-auto text-xs text-muted-foreground">
              {items.filter((item) => item.locationId === location.id).length}
            </span>
            <ChevronRight className="ml-2 size-4 text-muted-foreground" />
          </button>
        ))}
      </div>
    </section>
  );
}
function MobileNav({
  view,
  alertCount,
  onNavigate,
}: {
  view: ViewId;
  alertCount: number;
  onNavigate: (view: ViewId) => void;
}) {
  return (
    <nav
      className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-[20px] border border-[var(--hairline)] bg-card/95 px-2 py-2 shadow-[0_12px_38px_rgba(28,42,33,.15)] backdrop-blur-xl lg:hidden"
      aria-label="移动端导航"
    >
      {nav.map((entry) => (
        <button
          key={entry.id}
          onClick={() => onNavigate(entry.id)}
          className={`relative flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] ${view === entry.id ? 'bg-primary/10 font-semibold text-primary' : 'text-muted-foreground'}`}
        >
          <entry.icon className="size-[18px]" />
          {entry.label}
          {entry.id === 'restock' && alertCount ? (
            <span className="absolute right-2 top-0 size-2 rounded-full bg-[#bd6a52]" />
          ) : null}
        </button>
      ))}
    </nav>
  );
}
