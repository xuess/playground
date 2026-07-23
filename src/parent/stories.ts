import { loadDoodles } from "@/world/doodles";
import { loadMilestones } from "@/world/milestones";
import { loadMemory } from "@/world/memory";
import { loadVault } from "@/world/vault";
import { isBirthdayToday, loadBirthday } from "@/world/birthday";
import { readSeason, seasonLine } from "@/world/season";

export function buildParentStories(): string[] {
  const stories: string[] = [];
  const memory = loadMemory();
  const milestones = loadMilestones();
  const vault = loadVault();
  const doodles = loadDoodles();

  if (isBirthdayToday(loadBirthday())) {
    stories.push("今天是她的生日：岛上的月亮为她多亮了一点。");
  } else {
    const season = readSeason();
    stories.push(`此刻岛上的季节气息：${seasonLine(season)}`);
  }

  if (memory.gardenBlooms.length > 0) {
    stories.push(`她在月光花园留下了 ${memory.gardenBlooms.length} 朵会发光的花。`);
  }
  if (memory.tideMarks > 0) {
    stories.push(`潮汐滩上，还有 ${memory.tideMarks} 个她按过的小亮印。`);
  }
  if (vault.length > 0) {
    stories.push(`岛上挂着 ${vault.length} 段她带回的小旋律。`);
  }
  if (doodles.length > 0) {
    stories.push(`云朵画室里，有 ${doodles.length} 幅她挂回小岛的画。`);
  }
  for (const m of milestones) {
    stories.push(`升起过一颗星：${m.title}。`);
  }
  if (stories.length === 0) {
    stories.push("她还在轻轻认识这座岛。今天也许会摸一摸芽芽。");
  }
  return stories.slice(0, 4);
}
