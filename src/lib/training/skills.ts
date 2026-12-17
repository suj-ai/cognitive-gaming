import type { ColorToken } from "@/brand/tokens";
import type { Grade, SkillId } from "@/lib/training/types";

export type Skill = {
  id: SkillId;
  name: string;
  tagline: string;
  coach: string;
  /**
   * All five skills belong to Cogni Space, so they use chart and accent colours.
   * Space colours are reserved for the five Spaces.
   */
  accent: ColorToken;
};

/** In the order the coaches stand in the classroom. */
export const SKILLS: readonly Skill[] = [
  {
    id: "memory",
    name: "Memory",
    tagline: "Keep track of people, plans and secrets without notes.",
    coach: "Aria",
    accent: "chart-2",
  },
  {
    id: "logic",
    name: "Logic",
    tagline: "Test ideas and arguments instead of guessing.",
    coach: "Vikram",
    accent: "chart-1",
  },
  {
    id: "focus",
    name: "Focus",
    tagline: "Stop and think before you decide, and know how sure you are.",
    coach: "Nora",
    accent: "chart-4",
  },
  {
    id: "spatial",
    name: "Spatial",
    tagline: "Run machines and programs in your head.",
    coach: "Kiran",
    accent: "chart-3",
  },
  {
    id: "verbal",
    name: "Verbal",
    tagline: "Connect ideas and tell strong evidence from weak claims.",
    coach: "Elena",
    accent: "orchid-400",
  },
];

export const getSkill = (id: SkillId): Skill => SKILLS.find((skill) => skill.id === id) ?? SKILLS[0];

export const gradeName = (grade: Grade, section = "") => `Grade ${grade}${section ? ` ${section}` : ""}`;
