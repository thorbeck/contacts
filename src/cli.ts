import { parseInstagramExport } from "./instagram/parse-instagram-export.js";
import type { NormalizedContact } from "./interfaces/contact.js";
import { readJsonFile } from "./io/read-json-file.js";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

interface ImportArguments {
  following: string[];
  followers: string[];
}

export function parseCliArguments(args: readonly string[]): ImportArguments {
  const following: string[] = [];
  const followers: string[] = [];

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];

    if (argument === "--following" || argument === "--followers") {
      const path = args[index + 1];
      if (path === undefined || path.startsWith("--")) {
        throw new Error(`Missing file path after ${argument}.`);
      }

      if (argument === "--following") {
        following.push(path);
      } else {
        followers.push(path);
      }
      index += 1;
      continue;
    }

    throw new Error(`Unknown argument: ${argument}`);
  }

  if (following.length === 0 && followers.length === 0) {
    throw new Error(
      "Usage: node dist/src/cli.js import-instagram --following <path> [--followers <path> ...]",
    );
  }

  return { following, followers };
}

async function importInstagram(args: readonly string[]): Promise<NormalizedContact[]> {
  if (args[0] !== "import-instagram") {
    throw new Error(
      "Usage: node dist/src/cli.js import-instagram --following <path> [--followers <path> ...]",
    );
  }

  const paths = parseCliArguments(args.slice(1));
  const contacts: NormalizedContact[] = [];

  for (const path of paths.following) {
    const value = await readJsonFile(path);
    contacts.push(...parseInstagramExport(value, "following"));
  }

  for (const path of paths.followers) {
    const value = await readJsonFile(path);
    contacts.push(...parseInstagramExport(value, "follower"));
  }

  return contacts;
}

export async function runCli(args: readonly string[]): Promise<number> {
  try {
    const contacts = await importInstagram(args);
    process.stdout.write(`${JSON.stringify(contacts, null, 2)}\n`);
    return 0;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${reason}\n`);
    return 1;
  }
}

const entryPath = process.argv[1] === undefined
  ? undefined
  : resolve(process.argv[1]);
const modulePath = fileURLToPath(import.meta.url);

if (entryPath === modulePath) {
  const exitCode = await runCli(process.argv.slice(2));
  process.exitCode = exitCode;
}
