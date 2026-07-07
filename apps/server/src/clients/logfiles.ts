import { open, readdir, stat } from "node:fs/promises";
import { basename, join } from "node:path";
import { LOGS_DIR } from "../config.js";

export interface LogFileInfo {
  name: string;
  sizeBytes: number;
  modifiedAt: string;
}

export async function listLogFiles(): Promise<LogFileInfo[]> {
  const names = await readdir(LOGS_DIR);
  const files = await Promise.all(
    names.map(async (name) => {
      const s = await stat(join(LOGS_DIR, name)).catch(() => null);
      return s?.isFile() ? { name, sizeBytes: s.size, modifiedAt: s.mtime.toISOString() } : null;
    }),
  );
  return files
    .filter((f): f is LogFileInfo => f !== null)
    .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
}

const TAIL_CHUNK = 64 * 1024;

export async function tailLogFile(name: string, lines: number): Promise<string[]> {
  // basename() strips any path traversal; the file must actually live in LOGS_DIR.
  const safe = basename(name);
  if (safe !== name) throw new Error("invalid log name");
  const path = join(LOGS_DIR, safe);
  const s = await stat(path);
  if (!s.isFile()) throw new Error("not a file");
  const fh = await open(path, "r");
  try {
    const readSize = Math.min(s.size, TAIL_CHUNK);
    const { buffer } = await fh.read(Buffer.alloc(readSize), 0, readSize, s.size - readSize);
    const all = buffer.toString("utf8").split("\n");
    if (all.at(-1) === "") all.pop();
    return all.slice(-lines);
  } finally {
    await fh.close();
  }
}
