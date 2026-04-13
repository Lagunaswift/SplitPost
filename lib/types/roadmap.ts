import { Timestamp } from "firebase-admin/firestore";

export type RoadmapBucket =
  | "shipping_next"
  | "in_development"
  | "planned"
  | "under_consideration"
  | "shipped";

export type RoadmapTier = "pro" | "agency" | "both";

export type InterestLabel = "new" | "moderate" | "high" | "very_high";

export interface RoadmapItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  bucket: RoadmapBucket;
  tier: RoadmapTier;
  order: number;
  createdAt: Timestamp | string;
  shippedAt: Timestamp | string | null;
  releasePostUrl: string | null;
  upvoteCount: number;
}

export interface RoadmapVote {
  userId: string;
  votedAt: Timestamp | string;
  userTier: "pro" | "agency";
}

export interface RoadmapItemWithVote {
  id: string;
  title: string;
  description: string;
  bucket: RoadmapBucket;
  tier: RoadmapTier;
  order: number;
  shippedAt: string | null;
  releasePostUrl: string | null;
  upvoteCount: number;
  hasUserVoted: boolean;
  interestLabel: InterestLabel;
}

export interface RoadmapResponse {
  buckets: {
    shipping_next: RoadmapItemWithVote[];
    in_development: RoadmapItemWithVote[];
    planned: RoadmapItemWithVote[];
    under_consideration: RoadmapItemWithVote[];
    shipped: RoadmapItemWithVote[];
  };
  userTier: "free" | "pro" | "agency";
}
