export function readTargetSegments(profile: string): string[] {
  return profile
    .split(/\r?\n/)
    .map((segment) => segment.trim())
    .filter(Boolean);
}

export function addTargetSegment(profile: string, draft: string): string {
  const segments = readTargetSegments(profile);
  const next = draft.trim();
  if (
    next &&
    !segments.some((segment) => segment.toLowerCase() === next.toLowerCase())
  ) {
    segments.push(next);
  }
  return segments.join("\n");
}
const examples: Record<string, string> = {
  "Parents & families": "Busy parents looking for quick meals on weekdays",
  Students: "Students furnishing their first apartment on a budget",
  "Working professionals":
    "Office workers looking for easy lunches to take to work",
  "Business owners & entrepreneurs":
    "Small business owners creating their first online ads",
  "Fitness & wellness": "Beginners looking for short workouts at home",
  "Beauty & skincare": "People starting their first skincare routine",
  "Fashion & style": "Professionals looking for comfortable clothes for work",
  "Food & drink": "Busy households looking for quick weeknight meals",
  "Home & garden": "Renters decorating a small apartment",
  "Technology & gaming": "Remote workers choosing equipment for a home office",
  "Travel & outdoor": "First-time hikers planning easy weekend trips",
  "Online shoppers": "First-time buyers comparing quality and price",
  "Frequent travellers": "People travelling for work who need compact luggage",
};

export function targetSegmentExample(category?: string): string {
  return (
    examples[category ?? ""] ??
    "First-time customers who need help choosing the right product"
  );
}
