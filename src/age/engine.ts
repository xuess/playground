export type AgeBand = "2" | "3" | "4" | "5" | "6";

const KEY = "lunara.ageBand";

export type AgeProfile = {
  band: AgeBand;
  /** UI：入口更少、字更大、句子更短 */
  sparseUi: boolean;
  shortCopy: boolean;
  showAdvancedPlaces: boolean; // song / seek
  yayaTone: "gurgle" | "simple" | "curious" | "partner";
};

const PROFILES: Record<AgeBand, AgeProfile> = {
  "2": {
    band: "2",
    sparseUi: true,
    shortCopy: true,
    showAdvancedPlaces: false,
    yayaTone: "gurgle",
  },
  "3": {
    band: "3",
    sparseUi: true,
    shortCopy: true,
    showAdvancedPlaces: true,
    yayaTone: "simple",
  },
  "4": {
    band: "4",
    sparseUi: false,
    shortCopy: false,
    showAdvancedPlaces: true,
    yayaTone: "curious",
  },
  "5": {
    band: "5",
    sparseUi: false,
    shortCopy: false,
    showAdvancedPlaces: true,
    yayaTone: "partner",
  },
  "6": {
    band: "6",
    sparseUi: false,
    shortCopy: false,
    showAdvancedPlaces: true,
    yayaTone: "partner",
  },
};

export function getAgeProfile(band: AgeBand): AgeProfile {
  return PROFILES[band];
}

export function loadAgeBand(): AgeBand {
  if (typeof window === "undefined") return "2";
  const q = new URLSearchParams(window.location.search).get("age");
  if (q === "2" || q === "3" || q === "4" || q === "5" || q === "6") {
    window.localStorage.setItem(KEY, q);
    return q;
  }
  const saved = window.localStorage.getItem(KEY);
  if (saved === "2" || saved === "3" || saved === "4" || saved === "5" || saved === "6") {
    return saved;
  }
  return "2";
}

export function saveAgeBand(band: AgeBand): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, band);
}

export function welcomeByTone(tone: AgeProfile["yayaTone"], name: string): string {
  switch (tone) {
    case "gurgle":
      return `${name}……芽芽在。`;
    case "simple":
      return `${name}，你好。我是芽芽。`;
    case "curious":
      return `${name}，今天想去哪儿玩？`;
    case "partner":
      return `${name}，我在这儿。一起出发吧。`;
  }
}
