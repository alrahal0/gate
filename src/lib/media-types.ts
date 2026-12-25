import type { PlatformId } from "./platforms";

export type MediaKind = "video" | "audio" | "image";

export type MediaOption = {
  id: string;
  label: string;
  detail: string;
  kind: MediaKind;
  badge?: string;
  bytes?: number | null;
  filename: string;
  readyUrl?: string;
  formatId?: string;
  proxy?: boolean;
};

export type MediaCard = {
  platform: PlatformId;
  platformLabel: string;
  title: string;
  author: string;
  thumbnail: string;
  durationLabel: string;
  watermarkFree: boolean;
  options: MediaOption[];
};

export type JobView = {
  id: string;
  status: string;
  progress: number;
  stage: string;
  fileUrl?: string;
  filename?: string;
  bytes?: number | null;
};
