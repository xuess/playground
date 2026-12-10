/**
 * Content Pack 契约：未来玩法按此形状注册，不直接改 Companion / World 内核。
 */
export type ContentPack = {
  id: string;
  title: string;
  /** 最低年龄档 */
  minAge: "2" | "3" | "4" | "5" | "6";
  placeId: string;
  summary: string;
};

export const packs: ContentPack[] = [
  {
    id: "pack-garden-sense",
    title: "感官花园",
    minAge: "2",
    placeId: "garden",
    summary: "触摸开花，因果回声，进出有仪式。",
  },
  {
    id: "pack-song-night",
    title: "声之夜",
    minAge: "3",
    placeId: "song",
    summary: "敲击光点组成短旋律，可挂回小岛。",
  },
  {
    id: "pack-shadow-seek",
    title: "影子捉迷藏",
    minAge: "3",
    placeId: "seek",
    summary: "芽芽躲起来，摸摸找出来。",
  },
  {
    id: "pack-tide",
    title: "潮汐滩",
    minAge: "2",
    placeId: "tide",
    summary: "潮水一来一回，留下闪亮小印。",
  },
  {
    id: "pack-cloud-studio",
    title: "云朵画室",
    minAge: "2",
    placeId: "draw",
    summary: "手指在云上画画，作品可挂回小岛。",
  },
];

export function packsForAge(age: "2" | "3" | "4" | "5" | "6"): ContentPack[] {
  const order = ["2", "3", "4", "5", "6"] as const;
  const idx = order.indexOf(age);
  return packs.filter((p) => order.indexOf(p.minAge) <= idx);
}
