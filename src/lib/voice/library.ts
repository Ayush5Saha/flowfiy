import "server-only";
import { Redis } from "@upstash/redis";
import { randomUUID } from "node:crypto";
import { readdir, readFile, mkdir, rename, writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import type { Workflow } from "./workflow";

const key = "routcore:voice:workflows:v1";
const disk = join(process.cwd(), ".routcore-voice");
const db = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? Redis.fromEnv() : null;

function local() {
  if (process.env.NODE_ENV === "production") throw new Error("Configure Upstash for production workflow storage.");
}
export type Saved = { id: string; workflow: Workflow; updated: string };

export async function library(): Promise<Saved[]> {
  if (db) return Object.values((await db.hgetall<Record<string, Saved>>(key)) ?? {});
  local();
  await mkdir(disk, { recursive: true });
  const list = (await readdir(disk)).filter((name) => name.endsWith(".json"));
  return Promise.all(list.map(async (name) => JSON.parse(await readFile(join(disk, name), "utf8")) as Saved));
}

export async function save(workflow: Workflow, id = randomUUID() as string) {
  const entry = { id, workflow, updated: new Date().toISOString() };
  if (db) await db.hset(key, { [id]: entry });
  else {
    local();
    await mkdir(disk, { recursive: true });
    const temp = join(disk, randomUUID() + ".tmp");
    await writeFile(temp, JSON.stringify(entry), { mode: 0o600 });
    await rename(temp, join(disk, id + ".json"));
  }
  return entry;
}

export async function remove(id: string) {
  if (db) await db.hdel(key, id);
  else {
    local();
    await unlink(join(disk, id + ".json"));
  }
}
