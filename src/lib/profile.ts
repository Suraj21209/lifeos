import type { Profile } from "@/types/domain";

/**
 * Product defaults only. Nothing about the user is baked into the code:
 * name, location, work, education, interests, skills, money and health
 * are all collected through onboarding (or Settings) and stay null/empty
 * until the user enters them.
 */
export const PROFILE_DEFAULTS = {
  timezone: "Asia/Kolkata",
  currency: "INR",
};

export function baseProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    displayName: "",
    location: "",
    timezone: PROFILE_DEFAULTS.timezone,
    currency: PROFILE_DEFAULTS.currency,
    occupation: null,
    employer: null,
    education: null,
    interests: [],
    careerTargets: [],
    skills: [],
    workHours: null,
    wakeTime: null,
    sleepTime: null,
    cfaWeeklyHours: null,
    monthlyIncome: null,
    monthlySavingsTarget: null,
    heightCm: null,
    weightKg: null,
    fitnessLevel: null,
    dietaryPreference: null,
    focusAreas: ["career", "learning", "finance", "fitness"],
    onboardedAt: null,
    ...overrides,
  };
}

/** Fields onboarding still needs, in plain words, for honest "unknown" states. */
export function missingProfileFields(p: Profile | null): string[] {
  if (!p) return ["profile"];
  const missing: string[] = [];
  if (!p.displayName) missing.push("name");
  if (!p.workHours) missing.push("working hours");
  if (!p.wakeTime || !p.sleepTime) missing.push("sleep schedule");
  if (p.cfaWeeklyHours == null) missing.push("CFA weekly hours");
  if (p.monthlyIncome == null) missing.push("monthly income");
  return missing;
}
