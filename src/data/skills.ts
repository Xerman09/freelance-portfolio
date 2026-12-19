import { Skill } from "./types";

import data from "./data.json";

export const skills: Skill[] = data.skills as Skill[];

export function getSkillsByCategory(category: string): Skill[] {
  return skills.filter((s) => s.category === category);
}
