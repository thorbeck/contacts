import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  InstagramImportError,
  parseInstagramExport,
} from "../../src/instagram/parse-instagram-export.js";

async function readFixture(name: string): Promise<unknown> {
  const text = await readFile(new URL(`../../../fixtures/instagram/${name}`, import.meta.url), "utf8");
  return JSON.parse(text) as unknown;
}

test("normalizes following records without inferring personal fields", async () => {
  const value = await readFixture("following.json");
  const contacts = parseInstagramExport(value, "following");

  assert.equal(contacts.length, 2);
  assert.deepEqual(contacts[0]?.profiles, [
    {
      service: "instagram",
      identifier: "sample.alice",
      profileUrl: "https://www.instagram.com/sample.alice/",
    },
  ]);
  assert.deepEqual(contacts[0]?.sources, [
    {
      platform: "instagram",
      identifier: "sample.alice",
      profileUrl: "https://www.instagram.com/sample.alice/",
      relationship: "following",
      observedAt: 1700000000,
    },
  ]);
  assert.equal("name" in (contacts[0] ?? {}), false);
  assert.equal("phone" in (contacts[0] ?? {}), false);
  assert.equal("email" in (contacts[0] ?? {}), false);
});

test("normalizes follower records", async () => {
  const value = await readFixture("followers-1.json");
  const contacts = parseInstagramExport(value, "follower");

  assert.equal(contacts.length, 2);
  assert.equal(contacts[1]?.profiles[0]?.identifier, "sample.carol");
  assert.equal(contacts[1]?.sources[0]?.relationship, "follower");
});

test("returns an empty array for an empty export", async () => {
  const value = await readFixture("empty.json");
  assert.deepEqual(parseInstagramExport(value, "following"), []);
});

test("constructs a profile URL for a title-only record", () => {
  const contacts = parseInstagramExport([
    { title: "title.only" },
  ], "following");

  assert.equal(
    contacts[0]?.profiles[0]?.profileUrl,
    "https://www.instagram.com/title.only/",
  );
});

test("rejects unsupported top-level JSON", async () => {
  const value = await readFixture("unsupported.json");
  assert.throws(
    () => parseInstagramExport(value, "following"),
    (error: unknown) =>
      error instanceof InstagramImportError
      && /top-level JSON array/.test(error.message),
  );
});

test("rejects malformed entries", async () => {
  const value = await readFixture("malformed.json");
  assert.throws(
    () => parseInstagramExport(value, "following"),
    (error: unknown) =>
      error instanceof InstagramImportError
      && /usable username/.test(error.message),
  );
});

test("rejects invalid usernames", () => {
  assert.throws(
    () => parseInstagramExport([
      {
        title: "not a valid username",
        string_list_data: [
          { value: "not a valid username", href: "https://www.instagram.com/not-a-valid-username/" },
        ],
      },
    ], "following"),
    /usable username/,
  );
});

test("rejects non-Instagram and invalid profile URLs", () => {
  assert.throws(
    () => parseInstagramExport([
      {
        title: "sample.user",
        string_list_data: [
          { value: "sample.user", href: "http://example.com/sample.user" },
        ],
      },
    ], "following"),
    /non-Instagram HTTPS profile URL/,
  );

  assert.throws(
    () => parseInstagramExport([
      {
        title: "sample.user",
        string_list_data: [
          { value: "sample.user", href: "not a URL" },
        ],
      },
    ], "following"),
    /invalid profile URL/,
  );
});

test("preserves duplicate source records without merging", () => {
  const value = [
    { title: "same.user" },
    { title: "same.user" },
  ];

  assert.equal(parseInstagramExport(value, "following").length, 2);
});
