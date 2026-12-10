export type MilestoneId = "first_bloom" | "first_find" | "first_song" | "first_draw";

export type Milestone = {
  id: MilestoneId;
  title: string;
  unlockedAt: number;
};

const KEY = "lunara.milestones.v1";

const TITLES: Record<MilestoneId, string> = {
  first_bloom: "第一朵花",
  first_find: "找到芽芽",
  first_song: "第一串歌声",
  first_draw: "第一幅云画",
};

export function loadMilestones(): Milestone[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Milestone[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function unlockMilestone(id: MilestoneId): { list: Milestone[]; newly: boolean } {
  const list = loadMilestones();
  if (list.some((m) => m.id === id)) return { list, newly: false };
  const next = [...list, { id, title: TITLES[id], unlockedAt: Date.now() }];
  window.localStorage.setItem(KEY, JSON.stringify(next));
  return { list: next, newly: true };
}

export function starCount(list: Milestone[]): number {
  return list.length;
}
