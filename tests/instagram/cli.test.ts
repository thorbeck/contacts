import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { parseCliArguments } from "../../src/cli.js";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const cliPath = resolve(repositoryRoot, "dist/src/cli.js");

describe("Instagram CLI", () => {
  test("parses following and repeated follower arguments", () => {
    expect(parseCliArguments([
      "--following",
      "following.json",
      "--followers",
      "followers-1.json",
      "--followers",
      "followers-2.json",
    ])).toEqual({
      following: ["following.json"],
      followers: ["followers-1.json", "followers-2.json"],
    });
  });

  test("prints normalized JSON for synthetic exports", () => {
    const result = spawnSync(
      process.execPath,
      [
        cliPath,
        "import-instagram",
        "--following",
        "fixtures/instagram/following.json",
        "--followers",
        "fixtures/instagram/followers-1.json",
      ],
      {
        cwd: repositoryRoot,
        encoding: "utf8",
      },
    );

    expect(result.status, result.stderr).toBe(0);
    const output = JSON.parse(result.stdout) as unknown[];
    expect(output).toHaveLength(4);
  });

  test("returns usage error with missing arguments", () => {
    const result = spawnSync(process.execPath, [cliPath, "import-instagram"], {
      cwd: repositoryRoot,
      encoding: "utf8",
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/Usage:/);
    expect(result.stdout).toBe("");
  });

  test.each([
    {
      name: "unsupported file data",
      path: "fixtures/instagram/unsupported.json",
      message: /top-level JSON array/,
    },
    {
      name: "unreadable files",
      path: "fixtures/instagram/not-present.json",
      message: /Could not read JSON file/,
    },
  ])("returns an error for $name", ({ path, message }) => {
    const result = spawnSync(
      process.execPath,
      [
        cliPath,
        "import-instagram",
        "--following",
        path,
      ],
      {
        cwd: repositoryRoot,
        encoding: "utf8",
      },
    );

    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(message);
    expect(result.stdout).toBe("");
  });
});
