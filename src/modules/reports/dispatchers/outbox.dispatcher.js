import pool from "../../../config/db.js";
import reportQueue from "../queues/report.queue.js";
import {
    getPendingEntries,
    markAsPublished,
    updateFailedAttempt,
} from "../repositories/outbox.repository.js";

let isRunning = false;
const dispatchOutboxEntries = async () => {
    if (isRunning) {
        return;
    }
    isRunning = true;
    let client;
    try {
        client = await pool.connect();
        await client.query("BEGIN");
        const result = await getPendingEntries(client, 100);
        console.log(`[Dispatcher ${process.pid}] Fetched ${result.length} entries`);
        for (const entry of result) {
                            console.log(`[Dispatcher ${process.pid}] Processing outbox ID: ${entry.id}`);

            try {
                await reportQueue.add(
                    "generate-report",
                    {
                        reportId: entry.report_id,
                    },
                    { jobId: entry.report_id },
                );
            } catch (error) {
                await updateFailedAttempt(client, entry.id, error.message);
                continue;
            }
            await markAsPublished(client, entry.id);
        }
        await client.query("COMMIT");
    } catch (error) {
        if (client) {
            await client.query("ROLLBACK");
        }

        throw error;
    } finally {
        if (client) {
            client.release();
        }

        isRunning = false;
    }
};

const startOutboxDispatcher = () => {
    console.log("Outbox dispatcher started");
    setInterval(async () => {
        try {
            await dispatchOutboxEntries();
        } catch (error) {
            console.error(error);
        }
    }, 5000);
};

export { dispatchOutboxEntries, startOutboxDispatcher };
