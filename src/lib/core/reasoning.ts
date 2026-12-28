/** Output contract shared by every engine's interpreter, so the UI can show how each conclusion was reached. */
export const TOPICS = ["personality", "career", "finance", "marriage", "relationships", "education", "family", "property", "foreign", "spirituality"] as const;
export type Topic = (typeof TOPICS)[number];
export const TOPIC_LABEL: Record<Topic, string> = { personality: "Personality", career: "Career", finance: "Financial prospects", marriage: "Marriage", relationships: "Relationships",
  education: "Education", family: "Family", property: "Property", foreign: "Foreign settlement", spirituality: "Spirituality" };
export interface ReasonStep { stage: string; fact: string; rule: string; /** -2 strongly restricting … +2 strongly supporting */ effect: number }
export interface Interpretation { topic: Topic; title: string; summary: string; score: number; tone: "supportive" | "mixed" | "demanding"; steps: ReasonStep[]; caveat: string }
export const toneOf = (score: number): Interpretation["tone"] => (score >= 60 ? "supportive" : score >= 42 ? "mixed" : "demanding");
/** Maps the average effect of the steps onto 0..100, where 50 is neutral. */
export const scoreSteps = (steps: ReasonStep[]) => {
  const xs = steps.filter((s) => s.effect !== 0);
  return xs.length ? Math.round(Math.max(5, Math.min(95, 50 + (xs.reduce((a, s) => a + s.effect, 0) / Math.max(4, xs.length)) * 25))) : 50;
};
export const DISCLAIMER = "This is a traditional reading of symbolic rules, not a guaranteed outcome or professional advice.";
