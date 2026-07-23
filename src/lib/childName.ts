const NAME_KEY = "lunara.childName";
const DEFAULT_NAME = "宝贝";

export function getChildName(): string {
  if (typeof window === "undefined") return DEFAULT_NAME;
  const v = window.localStorage.getItem(NAME_KEY);
  const trimmed = v?.trim();
  return trimmed && trimmed.length > 0 ? trimmed.slice(0, 8) : DEFAULT_NAME;
}

export function setChildName(name: string): void {
  if (typeof window === "undefined") return;
  const trimmed = name.trim().slice(0, 8);
  window.localStorage.setItem(NAME_KEY, trimmed || DEFAULT_NAME);
}

export { DEFAULT_NAME, NAME_KEY };
