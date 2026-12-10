export type Atmosphere = "night" | "dawn" | "day";

export const ATMOSPHERE_LABEL: Record<Atmosphere, string> = {
  night: "夜里",
  dawn: "蒙蒙亮",
  day: "白天",
};

export function nextAtmosphere(current: Atmosphere): Atmosphere {
  if (current === "night") return "dawn";
  if (current === "dawn") return "day";
  return "night";
}
