const createOutboxEntry = async (client, reportId) => {
    const result = await client.query(
        `
    INSERT INTO report_outbox(report_id)
    VALUES ($1)
    RETURNING *
    `,
        [reportId],
    );
    return result.rows[0];
};

const getPendingEntries = async (client, limit) => {
    const result = await client.query(
        `
        SELECT * FROM report_outbox
        WHERE status = 'PENDING'
        AND
        (next_retry_at IS NULL or next_retry_at <=NOW())
        ORDER BY created_at ASC
        LIMIT $1
        FOR UPDATE SKIP LOCKED
        `, [limit],
    );
    return result.rows;
};

const markAsPublished = async (client, id) => {
    const result = await client.query(
        `
        UPDATE report_outbox
        SET
            status = 'PUBLISHED',
            last_error = NULL,
            next_retry_at = NULL,
            published_at = NOW()
        WHERE id = $1 AND status = 'PENDING'
        RETURNING *
        `,
        [id]
    );

    return result.rows[0];
};

const updateFailedAttempt = async (client, id, errorMessage) => {
    const result = await client.query(
        `
    UPDATE report_outbox
    SET
    attempts = attempts + 1,
    last_error = $2,
    next_retry_at = NOW() + INTERVAL '30 seconds'
    WHERE id = $1 AND status = 'PENDING'
    RETURNING *
    `, [id, errorMessage]
    )
    return result.rows[0];
}

export {
    createOutboxEntry,
    getPendingEntries,
    markAsPublished,
    updateFailedAttempt
};
