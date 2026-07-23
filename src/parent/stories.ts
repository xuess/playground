import { loadMilestones } from "@/world/milestones";
import { loadMemory } from "@/world/memory";
import { loadVault } from "@/world/vault";

export function buildParentStories(): string[] {
  const stories: string[] = [];
  const memory = loadMemory();
  const milestones = loadMilestones();
  const vault = loadVault();

  if (memory.gardenBlooms.length > 0) {
    stories.push(`她在月光花园留下了 ${memory.gardenBlooms.length} 朵会发光的花。`);
  }
  if (memory.tideMarks > 0) {
    stories.push(`潮汐滩上，还有 ${memory.tideMarks} 个她按过的小亮印。`);
  }
  if (vault.length > 0) {
    stories.push(`岛上挂着 ${vault.length} 段她带回的小旋律。`);
  }
  for (const m of milestones) {
    stories.push(`升起过一颗星：${m.title}。`);
  }
  if (stories.length === 0) {
    stories.push("她还在轻轻认识这座岛。今天也许会摸一摸芽芽。");
  }
  return stories.slice(0, 4);
}
