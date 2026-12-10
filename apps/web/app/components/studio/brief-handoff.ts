// A brief typed on the home travels to the creative's studio prompt through session storage, read once.
const briefKey = (projectId: string): string =>
  `narrativee:brief-handoff:${projectId}`;

/** Leaves a brief for the studio prompt of this creative to pick up when it opens. */
export function leaveBrief(projectId: string, brief: string): void {
  try {
    sessionStorage.setItem(briefKey(projectId), brief);
  } catch {
    /* Without storage the creative still opens; only the prefilled brief is lost. */
  }
}

/** Returns the brief left for this creative, once; later calls return an empty string. */
export function takeBrief(projectId: string): string {
  try {
    const brief = sessionStorage.getItem(briefKey(projectId)) ?? "";
    sessionStorage.removeItem(briefKey(projectId));
    return brief;
  } catch {
    return "";
  }
}

/** The brief left for this creative, without taking it, so research can start from it once a product is chosen. */
export function peekBrief(projectId: string): string {
  try {
    return sessionStorage.getItem(briefKey(projectId)) ?? "";
  } catch {
    return "";
  }
}
