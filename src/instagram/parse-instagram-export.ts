import type { NormalizedContact } from "../interfaces/contact.js";

export type InstagramRelationship = "follower" | "following";

export class InstagramImportError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "InstagramImportError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUsableUsername(value: unknown): value is string {
  return typeof value === "string"
    && /^[A-Za-z0-9._]{1,30}$/.test(value);
}

function normalizeProfileUrl(value: unknown, username: string, entryIndex: number): string {
  if (value === undefined) {
    return `https://www.instagram.com/${encodeURIComponent(username)}/`;
  }

  if (typeof value !== "string") {
    throw new InstagramImportError(
      `Instagram entry ${entryIndex + 1} has a profile URL that is not a string.`,
    );
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new InstagramImportError(
      `Instagram entry ${entryIndex + 1} has an invalid profile URL.`,
    );
  }

  if (url.protocol !== "https:" || !["instagram.com", "www.instagram.com"].includes(url.hostname)) {
    throw new InstagramImportError(
      `Instagram entry ${entryIndex + 1} has a non-Instagram HTTPS profile URL.`,
    );
  }

  return url.toString();
}

export function parseInstagramExport(
  value: unknown,
  relationship: InstagramRelationship,
): NormalizedContact[] {
  if (!Array.isArray(value)) {
    throw new InstagramImportError(
      "Unsupported Instagram export: expected a top-level JSON array.",
    );
  }

  return value.map((entry, entryIndex) => {
    if (!isRecord(entry)) {
      throw new InstagramImportError(
        `Instagram entry ${entryIndex + 1} must be a JSON object.`,
      );
    }

    let username: unknown = entry["title"];
    let href: unknown = undefined;
    let timestamp: unknown = undefined;

    const stringListData = entry["string_list_data"];
    if (stringListData !== undefined) {
      if (!Array.isArray(stringListData) || stringListData.length === 0) {
        throw new InstagramImportError(
          `Instagram entry ${entryIndex + 1} has unsupported string_list_data.`,
        );
      }

      const firstData = stringListData[0];
      if (!isRecord(firstData)) {
        throw new InstagramImportError(
          `Instagram entry ${entryIndex + 1} has unsupported string_list_data.`,
        );
      }

      if (isUsableUsername(firstData["value"])) {
        username = firstData["value"];
      }
      href = firstData["href"];
      timestamp = firstData["timestamp"];
    }

    if (!isUsableUsername(username)) {
      throw new InstagramImportError(
        `Instagram entry ${entryIndex + 1} does not contain a usable username.`,
      );
    }

    const profileUrl = normalizeProfileUrl(href, username, entryIndex);
    const source: NormalizedContact["sources"][number] = {
      platform: "instagram",
      identifier: username,
      profileUrl,
      relationship,
    };

    if (typeof timestamp === "string" || typeof timestamp === "number") {
      source.observedAt = timestamp;
    }

    return {
      profiles: [
        {
          service: "instagram",
          identifier: username,
          profileUrl,
        },
      ],
      sources: [source],
    };
  });
}
