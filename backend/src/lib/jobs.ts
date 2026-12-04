import { randomUUID } from "node:crypto";

/* Background jobs for work that takes minutes (copying a website and rewriting it with the AI). A browser request that waits that long is cut off by the web server's time
   limit and shows "Something went wrong" even though the work was going well. So the request starts the job and answers at once; the screen asks how it is going every few
   seconds and opens the draft when it is done. Jobs live in memory of the running server (they are short-lived and only the person who started one can read it). */

export type Job = { id: string; userId: string; state: "running" | "done" | "error"; step: string; at: number; draftId?: string; pages?: number; notes?: string[]; error?: string;
  /** a long build's parts and steps, for the progress bar ("part 2 of 5, step 12 of up to 60") */
  progress?: { parts: string[]; part: number; step?: number; maxSteps?: number } };
const G = globalThis as unknown as { __cmsJobs?: Map<string, Job> };
const jobs = (G.__cmsJobs ??= new Map<string, Job>());

/** `set` lets a long job publish its draft early (draftId), so the screen can show the preview while the work goes on. */
const stops = ((G as { __cmsJobStops?: Map<string, AbortController> }).__cmsJobStops ??= new Map<string, AbortController>());
export function startJob(userId: string, run: (step: (s: string) => void, set: (p: Partial<Pick<Job, "draftId" | "notes" | "progress">>) => void, signal: AbortSignal) => Promise<{ draftId: string; pages?: number; notes?: string[] }>): string {
  // old jobs are forgotten: finished ones after 2 hours, a running one only after 6 (a long build must stay readable while it works)
  for (const [k, j] of jobs) if (Date.now() - j.at > (j.state === "running" ? 6 : 2) * 3_600_000) { jobs.delete(k); stops.delete(k); }
  const job: Job = { id: randomUUID().replace(/-/g, "").slice(0, 16), userId, state: "running", step: "Starting…", at: Date.now() };
  const ac = new AbortController(); jobs.set(job.id, job); stops.set(job.id, ac);
  run((s) => { job.step = s; }, (p) => { Object.assign(job, p); }, ac.signal)
    .then((r) => { Object.assign(job, { state: "done", step: "Done", ...r }); }).catch((e: unknown) => { Object.assign(job, { state: "error", error: (e as Error).message || "Something went wrong." }); })
    .finally(() => { stops.delete(job.id); });
  return job.id;
}
export const readJob = (id: string, userId: string): Job | null => { const j = jobs.get(id); return j && j.userId === userId ? j : null; };
/** Asks a running job to stop (the person pressed Stop). The job ends at its next step and keeps what it made so far. */
export function cancelJob(id: string, userId: string): boolean { const j = readJob(id, userId); const ac = stops.get(id); if (!j || j.state !== "running" || !ac) return false; ac.abort(); j.step = "Stopping…"; return true; }
/** The running job that is building this draft on THIS server, if any (none after a restart: the draft's build was interrupted). */
export const jobForDraft = (draftId: string): Job | null => { for (const j of jobs.values()) if (j.draftId === draftId && j.state === "running") return j; return null; };
