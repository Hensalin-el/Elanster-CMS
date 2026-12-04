import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { jobStep, readJob, stopJob, StoppedError, untilStopped, validRid, withJob } from "../src/lib/aijob";

test("a request's stages are read back by its owner only, and it ends done", async () => {
  const rid = "test-stages-0001"; const seen: number[] = [];
  const r = await withJob(rid, "u1", ["a", "b", "c"], async () => {
    seen.push(readJob(rid, "u1")!.stage); jobStep(1); seen.push(readJob(rid, "u1")!.stage); jobStep(0); seen.push(readJob(rid, "u1")!.stage);
    assert.equal(readJob(rid, "u2"), null, "another person sees nothing");
    return 42;
  });
  assert.equal(r, 42); assert.deepEqual(seen, [0, 1, 1], "stages only move forward");
  const end = readJob(rid, "u1")!; assert.equal(end.done, true); assert.equal(end.stage, 3); assert.equal(end.stopped, false);
  assert.equal(validRid("bad id!"), false); assert.equal(await withJob("x", "u1", ["a"], async () => "no job"), "no job", "no valid id: runs without a job");
});

test("Stop ends the wait at once, the request fails as stopped, and only the owner can stop it", async () => {
  const rid = "test-stop-000002";
  const run = withJob(rid, "u1", ["wait"], () => untilStopped(new Promise<string>((res) => setTimeout(() => res("late"), 5000))));
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(stopJob(rid, "u2"), false, "someone else cannot stop it");
  const t0 = Date.now(); assert.equal(stopJob(rid, "u1"), true);
  await assert.rejects(run, (e) => e instanceof StoppedError);
  assert.ok(Date.now() - t0 < 1000, "stopped without waiting for the slow call");
  assert.equal(readJob(rid, "u1")!.stopped, true); assert.equal(stopJob(rid, "u1"), false, "a finished job cannot be stopped again");
});

test("in queue mode, Stop withdraws the waiting request from the queue", async () => {
  const dir = await mkdtemp(join(tmpdir(), "aiq-")); const prev = { p: process.env.AI_PROVIDER, d: process.env.AI_QUEUE_DIR };
  process.env.AI_PROVIDER = "queue"; process.env.AI_QUEUE_DIR = dir;
  try {
    const { askAI } = await import("../src/lib/ai");
    const rid = "test-queue-00003";
    const run = withJob(rid, "u1", ["ask"], () => askAI({ system: "s", messages: [{ role: "user", content: "hello" }], maxTokens: 100 }));
    let files: string[] = []; for (let i = 0; i < 40 && !files.some((f) => f.endsWith(".request.json")); i++) { await new Promise((r) => setTimeout(r, 50)); files = await readdir(dir); }
    assert.ok(files.some((f) => f.endsWith(".request.json")), "the request was queued");
    assert.equal(readJob(rid, "u1")!.calls, 1, "the AI call is counted");
    stopJob(rid, "u1");
    await assert.rejects(run, (e) => e instanceof StoppedError);
    await new Promise((r) => setTimeout(r, 1200));
    assert.ok(!(await readdir(dir)).some((f) => f.endsWith(".request.json")), "and withdrawn from the queue");
  } finally { process.env.AI_PROVIDER = prev.p; process.env.AI_QUEUE_DIR = prev.d; if (prev.p === undefined) delete process.env.AI_PROVIDER; if (prev.d === undefined) delete process.env.AI_QUEUE_DIR; }
});
