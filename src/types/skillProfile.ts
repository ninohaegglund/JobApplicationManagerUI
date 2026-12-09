export interface SkillProfile {
  headline: string;
  targetRoles: string[];
  technicalSkills: string[];
  projectsAndExperience: string;
  preferredLocations: string[];
  languages: string[];
  updatedAt: string | null;
}

export interface JobMatchAnalysis {
  matchSummary: string;
  matchingSkills: string[];
  missingOrGapSkills: string[];
  talkingPoints: string[];
  interviewQuestions: string[];
  isAiGenerated: boolean;
}
