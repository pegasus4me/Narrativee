"use client";

import { useEffect, useState } from "react";
import { Clapperboard, Download } from "lucide-react";
import { fetchProjectImage } from "@/lib/api/studio-canvas";
import {
  animateCreative,
  getVideoModels,
  type VideoModelOption,
} from "@/lib/api/studio-video";

let modelsRequest: Promise<VideoModelOption[]> | null = null;
const loadVideoModels = () => (modelsRequest ??= getVideoModels());

interface CreativeVideoProps {
  projectId: string;
  assetId: string;
  videoAssetId: string | null;
  /** File name stem, carrying the tracking code Meta keeps. */
  fileName: string;
}

/** Animates a static creative into a short video, then plays and downloads it. */
export function CreativeVideo({
  projectId,
  assetId,
  videoAssetId: initialVideoAssetId,
  fileName,
}: CreativeVideoProps) {
  const [videoAssetId, setVideoAssetId] = useState(initialVideoAssetId);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [models, setModels] = useState<VideoModelOption[]>([]);
  const [model, setModel] = useState("");
  const [isAnimating, setIsAnimating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadVideoModels()
      .then((options) => {
        setModels(options);
        setModel((current) => current || options[0]?.id || "");
      })
      .catch(() => setModels([]));
  }, []);

  useEffect(() => {
    if (!videoAssetId) return;
    let objectUrl: string | null = null;
    let isActive = true;
    fetchProjectImage(projectId, videoAssetId)
      .then((blob) => {
        if (!isActive) return;
        objectUrl = URL.createObjectURL(blob);
        setVideoSrc(objectUrl);
      })
      .catch(() => isActive && setError("The video could not be loaded."));
    return () => {
      isActive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [projectId, videoAssetId]);

  const handleAnimate = async () => {
    setIsAnimating(true);
    setError(null);
    try {
      setVideoAssetId(await animateCreative(projectId, assetId, model));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsAnimating(false);
    }
  };

  if (videoAssetId)
    return (
      <div className="space-y-2">
        {videoSrc ? (
          <video
            src={videoSrc}
            controls
            muted
            loop
            playsInline
            className="w-full rounded-md bg-muted"
          />
        ) : (
          <p role="status" className="text-xs text-muted-foreground">
            {error ?? "Loading video…"}
          </p>
        )}
        {videoSrc && (
          <a
            href={videoSrc}
            download={`${fileName}.mp4`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Download size={14} aria-hidden="true" />
            Download video
          </a>
        )}
      </div>
    );

  if (!models.length) return null;
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <label className="sr-only" htmlFor={`video-model-${assetId}`}>
          Video model
        </label>
        <select
          id={`video-model-${assetId}`}
          value={model}
          onChange={(event) => setModel(event.target.value)}
          disabled={isAnimating}
          className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2 py-2 text-xs"
        >
          {models.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label} · {option.seconds}s · ${option.priceUsd.toFixed(2)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleAnimate}
          disabled={isAnimating || !model}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          <Clapperboard size={14} aria-hidden="true" />
          {isAnimating ? "Animating…" : "Animate"}
        </button>
      </div>
      {isAnimating && (
        <p role="status" className="text-[11px] text-muted-foreground">
          A video takes 1–5 minutes. Keep this page open.
        </p>
      )}
      {error && (
        <p role="alert" className="text-[11px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
