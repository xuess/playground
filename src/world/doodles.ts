export type Doodle = {
  id: string;
  dataUrl: string;
  createdAt: number;
};

const KEY = "lunara.doodles.v1";

export function loadDoodles(): Doodle[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Doodle[];
    return Array.isArray(parsed) ? parsed.slice(-8) : [];
  } catch {
    return [];
  }
}

export function saveDoodle(dataUrl: string): Doodle[] {
  const list = loadDoodles();
  const next = [
    ...list,
    { id: `d-${Date.now()}`, dataUrl, createdAt: Date.now() },
  ].slice(-8);
  window.localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
