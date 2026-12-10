export type MelodyWork = {
  id: string;
  notes: number[];
  createdAt: number;
};

const KEY = "lunara.vault.v1";

export function loadVault(): MelodyWork[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MelodyWork[];
    return Array.isArray(parsed) ? parsed.slice(-12) : [];
  } catch {
    return [];
  }
}

export function saveMelody(notes: number[]): MelodyWork[] {
  if (notes.length < 2) return loadVault();
  const list = loadVault();
  const work: MelodyWork = {
    id: `m-${Date.now()}`,
    notes: notes.slice(0, 12),
    createdAt: Date.now(),
  };
  const next = [...list, work].slice(-12);
  window.localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
