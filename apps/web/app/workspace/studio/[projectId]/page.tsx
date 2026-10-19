import StudioVisualDisplay from "@/app/components/studio/StudioVisualDisplay";

export default async function StudioPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <StudioVisualDisplay projectId={projectId} />;
}
