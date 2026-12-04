/* Progress and Stop for one Ask AI request. The editor makes an id for each request (`rid`) and sends it with the request; the route
   marks the real stages as it reaches them (reading, preparing, the AI writing, checking, saving) and the editor reads them every second
   (`ai/progress`). Stop marks the job stopped and aborts its signal: the AI wait ends at once (the queue request is withdrawn, a model call
   is cut off) and the route answers "stopped" without changing the draft.
   The jobs live in this server process (a few minutes each), which is how the CMS runs; several server instances would need a shared store. */
import { AsyncLocalStorage } from "node:async_hooks";

export type JobView = { steps: string[]; stage: number; calls: number; startedAt: number; done: boolean; stopped: boolean; error?: string };
type Job = JobView & { owner: string; ctrl: AbortController; touched: number };

const g = globalThis as unknown as { __aiJobs?: Map<string, Job> };
const jobs: Map<string, Job> = (g.__aiJobs ??= new Map());   // kept on globalThis so a dev reload of this module keeps running jobs
const ctx = new AsyncLocalStorage<Job>();
const LIFE = 15 * 60_000;
const sweep = () => { const now = Date.now(); for (const [k, j] of jobs) if (now - j.touched > LIFE) jobs.delete(k); };

export class StoppedError extends Error { constructor() { super("Stopped: nothing was changed."); this.name = "StoppedError"; } }

/** A request id the editor may send: short, letters, digits and dashes only. Anything else means "no progress for this request". */
export const validRid = (rid: unknown): rid is string => typeof rid === "string" && /^[A-Za-z0-9-]{8,64}$/.test(rid);

/** Runs `fn` as the job `rid` with these steps (the first one is current). Without a valid rid it just runs `fn`. */
export async function withJob<T>(rid: string | undefined, owner: string, steps: string[], fn: () => Promise<T>): Promise<T> {
  if (!validRid(rid)) return fn();
  sweep();
  const job: Job = { steps, stage: 0, calls: 0, startedAt: Date.now(), done: false, stopped: false, owner, ctrl: new AbortController(), touched: Date.now() };
  jobs.set(rid, job);
  try { const r = await ctx.run(job, fn); job.done = true; job.stage = steps.length; return r; }
  catch (e) { job.done = true; if (!(e instanceof StoppedError)) job.error = (e as Error).message.slice(0, 300); throw e; }
  finally { job.touched = Date.now(); }
}

/** Marks step `i` (0-based) of the running job as current. Does nothing outside a job. */
export function jobStep(i: number) { const j = ctx.getStore(); if (j && !j.done) { j.stage = Math.max(j.stage, Math.min(i, j.steps.length - 1)); j.touched = Date.now(); } stopCheck(); }

/** Called by the AI layer for each model call, so the editor can say "second answer" when the AI needs more than one. */
export function jobCall() { const j = ctx.getStore(); if (j) { j.calls++; j.touched = Date.now(); } }

/** The running job's stop signal (undefined outside a job). */
/** The name of the stage the current request is in ("The AI is rewriting the section"), for the AI call log. */
export const jobStage = (): string | undefined => { const j = ctx.getStore(); return j ? j.steps[j.stage] : undefined; };
export const jobSignal = (): AbortSignal | undefined => ctx.getStore()?.ctrl.signal;

/** Throws StoppedError when the running job was stopped. */
export function stopCheck() { if (ctx.getStore()?.stopped) throw new StoppedError(); }

/** Resolves like `p`, or rejects with StoppedError as soon as the running job is stopped. */
export function untilStopped<T>(p: Promise<T>): Promise<T> {
  const s = jobSignal(); if (!s) return p;
  if (s.aborted) return Promise.reject(new StoppedError());
  return new Promise<T>((res, rej) => {
    const on = () => rej(new StoppedError()); s.addEventListener("abort", on, { once: true });
    p.then((v) => { s.removeEventListener("abort", on); res(v); }, (e) => { s.removeEventListener("abort", on); rej(e); });
  });
}

/** What the editor shows: the job of this person, or null. */
export function readJob(rid: string, owner: string): JobView | null {
  const j = jobs.get(rid); if (!j || j.owner !== owner) return null;
  return { steps: j.steps, stage: j.stage, calls: j.calls, startedAt: j.startedAt, done: j.done, stopped: j.stopped, ...(j.error ? { error: j.error } : {}) };
}

/** Stops this person's job. True when there was a running job to stop. */
export function stopJob(rid: string, owner: string): boolean {
  const j = jobs.get(rid); if (!j || j.owner !== owner || j.done) return false;
  j.stopped = true; j.touched = Date.now(); j.ctrl.abort(); return true;
}
