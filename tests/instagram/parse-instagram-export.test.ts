import { readFile } from "node:fs/promises";
import { describe, expect, test } from "vitest";
import {
  InstagramImportError,
  parseInstagramExport,
} from "../../src/instagram/parse-instagram-export.js";

async function readFixture(name: string): Promise<unknown> {
  const text = await readFile(new URL(`../../fixtures/instagram/${name}`, import.meta.url), "utf8");
  return JSON.parse(text) as unknown;
}

describe("parseInstagramExport", () => {
  test("normalizes following records without inferring personal fields", async () => {
    const value = await readFixture("following.json");
    const contacts = parseInstagramExport(value, "following");

    expect(contacts).toHaveLength(2);
    expect(contacts[0]?.profiles).toEqual([
      {
        service: "instagram",
        identifier: "sample.alice",
        profileUrl: "https://www.instagram.com/sample.alice/",
      },
    ]);
    expect(contacts[0]?.sources).toEqual([
      {
        platform: "instagram",
        identifier: "sample.alice",
        profileUrl: "https://www.instagram.com/sample.alice/",
        relationship: "following",
        observedAt: 1700000000,
      },
    ]);
    expect(contacts[0]).not.toHaveProperty("name");
    expect(contacts[0]).not.toHaveProperty("phone");
    expect(contacts[0]).not.toHaveProperty("email");
  });

  test("normalizes follower records", async () => {
    const value = await readFixture("followers-1.json");
    const contacts = parseInstagramExport(value, "follower");

    expect(contacts).toHaveLength(2);
    expect(contacts[1]?.profiles[0]?.identifier).toBe("sample.carol");
    expect(contacts[1]?.sources[0]?.relationship).toBe("follower");
  });

  test("returns an empty array for an empty export", async () => {
    const value = await readFixture("empty.json");
    expect(parseInstagramExport(value, "following")).toEqual([]);
  });

  test("constructs a profile URL for a title-only record", () => {
    const contacts = parseInstagramExport([
      { title: "title.only" },
    ], "following");

    expect(contacts[0]?.profiles[0]?.profileUrl).toBe(
      "https://www.instagram.com/title.only/",
    );
  });

  test("rejects unsupported top-level JSON", async () => {
    const value = await readFixture("unsupported.json");
    expect(() => parseInstagramExport(value, "following"))
      .toThrowError(InstagramImportError);
    expect(() => parseInstagramExport(value, "following"))
      .toThrowError(/top-level JSON array/);
  });

  test("rejects malformed entries", async () => {
    const value = await readFixture("malformed.json");
    expect(() => parseInstagramExport(value, "following"))
      .toThrowError(InstagramImportError);
    expect(() => parseInstagramExport(value, "following"))
      .toThrowError(/usable username/);
  });

  test("rejects invalid usernames", () => {
    expect(() => parseInstagramExport([
      {
        title: "not a valid username",
        string_list_data: [
          { value: "not a valid username", href: "https://www.instagram.com/not-a-valid-username/" },
        ],
      },
    ], "following")).toThrowError(/usable username/);
  });

  test.each([
    {
      name: "non-Instagram profile URLs",
      href: "http://example.com/sample.user",
      message: /non-Instagram HTTPS profile URL/,
    },
    {
      name: "invalid profile URLs",
      href: "not a URL",
      message: /invalid profile URL/,
    },
  ])("rejects $name", ({ href, message }) => {
    expect(() => parseInstagramExport([
      {
        title: "sample.user",
        string_list_data: [
          { value: "sample.user", href },
        ],
      },
    ], "following")).toThrowError(message);
  });

  test("preserves duplicate source records without merging", () => {
    const value = [
      { title: "same.user" },
      { title: "same.user" },
    ];

    expect(parseInstagramExport(value, "following")).toHaveLength(2);
  });
});
