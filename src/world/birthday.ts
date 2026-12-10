/** 生日微事件 v0 */
export type Birthday = { month: number; day: number };

const KEY = "lunara.parent.v1";

export function loadBirthday(): Birthday | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { birthday?: Birthday };
    const b = parsed.birthday;
    if (!b || typeof b.month !== "number" || typeof b.day !== "number") return null;
    if (b.month < 1 || b.month > 12 || b.day < 1 || b.day > 31) return null;
    return b;
  } catch {
    return null;
  }
}

export function isBirthdayToday(b: Birthday | null, now = new Date()): boolean {
  if (typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search).get("birthday");
    if (q === "1" || q === "true") return true;
  }
  if (!b) return false;
  return now.getMonth() + 1 === b.month && now.getDate() === b.day;
}

export function birthdayLine(name: string): string {
  return `${name}，生日快乐。岛上的月亮今天为你多亮一点点。`;
}
