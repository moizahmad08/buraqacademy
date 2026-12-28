import { sweepExpiredExamAttempts } from "../src/lib/auto-submit";

const POLL_INTERVAL_MS = 15 * 1000;

async function runWorkerLoop() {
  console.info("[Buraq Worker] Auto-submit worker started.");
  while (true) {
    try {
      const count = await sweepExpiredExamAttempts();
      if (count > 0) {
        console.info(`[Buraq Worker] Auto-submitted ${count} expired attempt(s).`);
      }
    } catch (err) {
      console.error("[Buraq Worker] Sweep error:", err);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

if (require.main === module) {
  runWorkerLoop().catch((err) => {
    console.error("[Buraq Worker] Fatal error:", err);
    process.exit(1);
  });
}
