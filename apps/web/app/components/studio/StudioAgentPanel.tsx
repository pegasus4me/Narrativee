export const STUDIO_VIEW_EVENT = "narrativee:studio-view";
export type StudioView = "canvas" | "research" | "brain";

/** The Studio's specialties, named by what they do rather than as characters. */
export const studioAgents = [
  { id: "research", role: "Research" },
  { id: "brand", role: "Brand & direction" },
  { id: "creator", role: "Ad writer" },
] as const;
