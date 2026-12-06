import {
  insertReport,
  findReportById,
  findAllReportByUserId,
} from "../repositories/report.repository.js";

import AppError from "../../../utils/AppError.js";
import pool from "../../../config/db.js";
import { createOutboxEntry } from "../repositories/outbox.repository.js";

const createReportService = async (userId, reportType, format) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const report = await insertReport(client, userId, reportType, format);
    await createOutboxEntry(client, report.id);
     await client.query("COMMIT");
    return report;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// Retrieve a report from PostgreSQL and handle missing report records.
const getReportByIdService = async (reportId) => {
  const result = await findReportById(reportId);

  // Throw an error so the controller can return HTTP 404.
  if (!result) {
    throw new AppError("Report not found", 404);
  }

  return result;
};

const getAllReportByUser = async (userId) => {
  const result = await findAllReportByUserId(userId);

  const updatedReport = result.map((report) => ({
    ...report,
    is_downloadable: !!report.s3_key && report.status === "COMPLETED",
  }));

  return updatedReport;
};

export { createReportService, getReportByIdService, getAllReportByUser };
