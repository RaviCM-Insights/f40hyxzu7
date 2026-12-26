import { ROADMAP_LEVELS_1_TO_5, type DiagramKind, type RoadmapLevel, type RoadmapTopic } from "./roadmap-levels-1-5";
import { ROADMAP_LEVELS_6_TO_10 } from "./roadmap-levels-6-10";

export type { DiagramKind, RoadmapLevel, RoadmapTopic };

export const ROADMAP_LEVELS: RoadmapLevel[] = [...ROADMAP_LEVELS_1_TO_5, ...ROADMAP_LEVELS_6_TO_10];

export const ALL_ROADMAP_TOPICS: RoadmapTopic[] = ROADMAP_LEVELS.flatMap((level) => level.topics);

export function findRoadmapTopic(topicId: string): { level: RoadmapLevel; topic: RoadmapTopic } | null {
  for (const level of ROADMAP_LEVELS) {
    const topic = level.topics.find((t) => t.id === topicId);
    if (topic) return { level, topic };
  }
  return null;
}
