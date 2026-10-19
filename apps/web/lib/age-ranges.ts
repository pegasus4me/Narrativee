export const ageRangeOptions = [
  "Under 18",
  "18–24",
  "25–34",
  "35–44",
  "45–54",
  "55–64",
  "65+",
];

export function selectedAgeRanges(value: string): string[] {
  return value === "All ages" ? [] : value.split(", ");
}

export function toggleAgeRange(value: string, range: string): string {
  const selected = new Set(selectedAgeRanges(value));
  if (selected.has(range)) selected.delete(range);
  else selected.add(range);
  return (
    ageRangeOptions.filter((option) => selected.has(option)).join(", ") ||
    "All ages"
  );
}
