export type VisibilitySource = Pick<Document, "visibilityState"> & {
  addEventListener(type: "visibilitychange", listener: () => void): void;
  removeEventListener(type: "visibilitychange", listener: () => void): void;
};

// Every poll wakes the database for at least five minutes, so hidden tabs must not poll.
// A tab that comes back with data older than one interval refreshes immediately.
export function startVisibleInterval(run: () => void, intervalMs: number, page: VisibilitySource = document): () => void {
  let timer: ReturnType<typeof setInterval> | undefined;
  let lastRun = Date.now();

  const runNow = () => { lastRun = Date.now(); run(); };
  const pause = () => { clearInterval(timer); timer = undefined; };
  const sync = () => {
    pause();
    if (page.visibilityState !== "visible") return;
    if (Date.now() - lastRun >= intervalMs) runNow();
    timer = setInterval(runNow, intervalMs);
  };

  page.addEventListener("visibilitychange", sync);
  sync();
  return () => { page.removeEventListener("visibilitychange", sync); pause(); };
}
