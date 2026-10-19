export const onboardingGoals = [
  "Create ads that convert",
  "Grow my brand",
  "Save time creating content",
  "Keep a consistent brand identity",
  "Explore fresh creative ideas",
  "Create content for my clients",
] as const;

export function splitOnboardingExpectations(expectations: string) {
  const lines = expectations.split("\n");
  return {
    goals: onboardingGoals.filter((goal) => lines.includes(goal)),
    details: lines
      .filter((line) => !onboardingGoals.some((goal) => goal === line))
      .join("\n")
      .trim(),
  };
}

export function joinOnboardingExpectations(goals: string[], details: string) {
  return [goals.join("\n"), details.trim()].filter(Boolean).join("\n\n");
}
