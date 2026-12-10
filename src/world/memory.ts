export type Bloom = {
  id: string;
  x: number;
  y: number;
  hue: number;
};

export type WorldMemory = {
  gardenBlooms: Bloom[];
  tideMarks: number;
  updatedAt: number;
};

const KEY = "lunara.worldMemory.v1";

export function emptyMemory(): WorldMemory {
  return { gardenBlooms: [], tideMarks: 0, updatedAt: Date.now() };
}

export function loadMemory(): WorldMemory {
  if (typeof window === "undefined") return emptyMemory();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptyMemory();
    const parsed = JSON.parse(raw) as WorldMemory;
    if (!Array.isArray(parsed.gardenBlooms)) return emptyMemory();
    return {
      gardenBlooms: parsed.gardenBlooms.slice(0, 24),
      tideMarks: Number(parsed.tideMarks) || 0,
      updatedAt: parsed.updatedAt || Date.now(),
    };
  } catch {
    return emptyMemory();
  }
}

export function saveMemory(memory: WorldMemory): void {
  if (typeof window === "undefined") return;
  const next = { ...memory, updatedAt: Date.now() };
  window.localStorage.setItem(KEY, JSON.stringify(next));
}

export function addGardenBloom(memory: WorldMemory, x: number, y: number): WorldMemory {
  const bloom: Bloom = {
    id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    x,
    y,
    hue: Math.floor(Math.random() * 50) + 20,
  };
  return {
    ...memory,
    gardenBlooms: [...memory.gardenBlooms, bloom].slice(-24),
    updatedAt: Date.now(),
  };
}

export function addTideMark(memory: WorldMemory): WorldMemory {
  return {
    ...memory,
    tideMarks: Math.min(12, memory.tideMarks + 1),
    updatedAt: Date.now(),
  };
}

export function clearWorldTraces(): WorldMemory {
  const next = emptyMemory();
  saveMemory(next);
  return next;
}
