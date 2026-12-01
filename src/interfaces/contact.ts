export interface ContactProfile {
  service: string;
  identifier: string;
  profileUrl: string;
}

export interface ContactSource {
  platform: string;
  identifier: string;
  profileUrl: string;
  relationship?: "follower" | "following";
  observedAt?: string | number;
}

export interface NormalizedContact {
  profiles: ContactProfile[];
  sources: ContactSource[];
}
