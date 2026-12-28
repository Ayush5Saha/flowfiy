import "server-only";
import { get, put } from "@vercel/blob";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { readdir, readFile, mkdir, rename, writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { workflowSchema, type Workflow } from "./workflow";

const key = "routcore/" + (process.env.VERCEL_ENV ?? "local") + "/workflows.json";
const disk = join(process.cwd(), ".routcore-voice");
const remote = !!process.env.BLOB_READ_WRITE_TOKEN || !!process.env.BLOB_STORE_ID;
const entries = z.array(z.object({ id: z.string().uuid(), workflow: workflowSchema, updated: z.string().datetime() }));
export type Saved = z.infer<typeof entries>[number];

// Keep the single-admin library together. A concurrent write must never erase another draft.
async function snapshot() {
  const result = await get(key, { access: "private", useCache: false });
  if (!result) return { items: [], etag: undefined };
  if (result.statusCode !== 200) throw new Error("Could not read workflow library.");
  return { items: entries.parse(await new Response(result.stream).json()), etag: result.blob.etag };
}

async function update(id: string, entry?: Saved) {
  const { items, etag } = await snapshot();
  const next = items.filter((item) => item.id !== id);
  if (entry) next.push(entry);
  await put(key, JSON.stringify(next), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
  });
}

function local() {
  if (process.env.NODE_ENV === "production") throw new Error("Configure private Blob storage for workflows.");
}

export async function library(): Promise<Saved[]> {
  if (remote) return (await snapshot()).items;
  local();
  await mkdir(disk, { recursive: true });
  const list = (await readdir(disk)).filter((name) => name.endsWith(".json"));
  return Promise.all(list.map(async (name) => JSON.parse(await readFile(join(disk, name), "utf8")) as Saved));
}

export async function save(workflow: Workflow, id = randomUUID() as string) {
  const entry = { id, workflow, updated: new Date().toISOString() };
  if (remote) await update(id, entry);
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
  if (remote) await update(id);
  else {
    local();
    await unlink(join(disk, id + ".json"));
  }
}
