import "dotenv/config";
import { QueueEvents } from "bullmq";
import reportQueue from "./report.queue.js";
import { markReportFailedOwned } from "../repositories/report.repository.js";

const reportEvents = new QueueEvents("report-generation", {
    connection: {
        host: "localhost",
        port: 6379,
    },
});

reportEvents.on("failed", async (event) => {
    try {
        console.log("Job id :", event.jobId);
        console.log("Reason :", event.failedReason);

        const job = await reportQueue.getJob(event.jobId);

        if (!job) {
            console.log("Job not found");
            return;
        }

        const state = await job.getState();
        console.log("Job state :", state);

        if (state !== "failed") {
            console.log("Job is still retrying. Report remains PROCESSING.");
            return;
        }

        console.log("Report ID : ", job.data.reportId);

        const updateReport = await markReportFailedOwned(
            job.data.reportId,
            event.jobId,
        );

        if (!updateReport) {
            console.log(
                "Report was not updated. It may no longer belong to this job.",
            );
            return;
        }
        console.log("Report marked as FAILED:", updateReport.id);
    } catch (error) {
        console.error("Failed to handle BullMQ failed event:", error);
    }


});
reportEvents.on("error", (error) => {
    console.error("QueueEvents connection error:", error);
});