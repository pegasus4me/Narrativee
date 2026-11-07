import { and, eq, inArray } from "drizzle-orm";
import sharp from "sharp";
import { db } from "../../auth/auth";
import { studioAsset } from "../../auth/schema/schema";
import { readCanvas, readProjectImage } from "../canvas/canvas.service";
import { studioUploadIds } from "../canvas/canvas.context";

/** Explicitly selected project images that are not placed on the canvas. */
async function selectedProjectImages(
  projectId: string,
  selectedIds: string[],
) {
  if (!selectedIds.length) return [];
  const images = await db
    .select({ id: studioAsset.id })
    .from(studioAsset)
    .where(
      and(
        eq(studioAsset.projectId, projectId),
        inArray(studioAsset.id, selectedIds),
      ),
    );
  return images.map(({ id }) => ({ id, name: "Selected reference" }));
}

export async function readCampaignUploads(
  projectId: string,
  userId: string,
  selectedIds?: string[],
) {
  const { snapshot } = await readCanvas(projectId, userId);
  const onCanvas = studioUploadIds(snapshot, selectedIds);
  // The research view imports reference ads without an open canvas.
  const offCanvas = await selectedProjectImages(
    projectId,
    (selectedIds ?? []).filter((id) => !onCanvas.some((upload) => upload.id === id)),
  );
  return Promise.all(
    [...onCanvas, ...offCanvas].map(async (upload) => {
      const image = await readProjectImage(projectId, userId, upload.id);
      const thumbnail = await sharp(image.bytes)
        .resize({
          width: 768,
          height: 768,
          fit: "inside",
          withoutEnlargement: true,
        })
        .png()
        .toBuffer();
      const metadata = await sharp(image.bytes).metadata();
      return {
        id: upload.id,
        productId: undefined as string | undefined,
        kind: "project",
        category: "reference",
        caption: upload.name,
        source: "studio-upload",
        width: metadata.width!,
        height: metadata.height!,
        image: `data:image/png;base64,${thumbnail.toString("base64")}`,
      };
    }),
  );
}
