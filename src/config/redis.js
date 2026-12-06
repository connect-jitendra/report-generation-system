const baseRedisConfig = {
    host: "localhost",
    port: 6379,
};

const queueRedisConfig = {
    ...baseRedisConfig,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: 5000,
};

const workerRedisConfig = {
    ...baseRedisConfig,
    maxRetriesPerRequest: null,
    enableOfflineQueue: true,
    connectTimeout: 5000,
};

export { queueRedisConfig, workerRedisConfig };