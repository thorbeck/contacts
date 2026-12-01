import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parseCliArguments } from "../../src/cli.js";

const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));
const cliPath = fileURLToPath(new URL("../../src/cli.js", import.meta.url));

test("parses following and repeated follower arguments", () => {
  assert.deepEqual(
    parseCliArguments([
      "--following",
      "following.json",
      "--followers",
      "followers-1.json",
      "--followers",
      "followers-2.json",
    ]),
    {
      following: ["following.json"],
      followers: ["followers-1.json", "followers-2.json"],
    },
  );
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

  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout) as unknown[];
  assert.equal(output.length, 4);
});

test("returns usage error with missing arguments", () => {
  const result = spawnSync(process.execPath, [cliPath, "import-instagram"], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Usage:/);
  assert.equal(result.stdout, "");
});

test("returns an error for unsupported file data", () => {
  const result = spawnSync(
    process.execPath,
    [
      cliPath,
      "import-instagram",
      "--following",
      "fixtures/instagram/unsupported.json",
    ],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /top-level JSON array/);
  assert.equal(result.stdout, "");
});

test("returns an error for unreadable files", () => {
  const result = spawnSync(
    process.execPath,
    [
      cliPath,
      "import-instagram",
      "--following",
      "fixtures/instagram/not-present.json",
    ],
    {
      cwd: repositoryRoot,
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Could not read JSON file/);
  assert.equal(result.stdout, "");
});
