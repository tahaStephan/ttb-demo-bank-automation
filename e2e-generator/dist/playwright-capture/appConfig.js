"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appConfig = void 0;
exports.appConfig = {
    APP_URL: process.env.PLAYWRIGHT_BASE_URL || process.env.BASE_URL || 'http://localhost:5173',
    TEST_BASE_URL: process.env.TEST_BASE_URL || process.env.BASE_URL || 'http://localhost:5173',
    CAPTURE: {
        TEMP_DIR: 'postman-temp',
        EXCLUDES: [
            'cdn.example.com',
            '/health',
            '/metrics',
        ],
        MAX_BODY_BYTES: 512 * 1024,
        PENDING_TIMEOUT_MS: 5_000,
        CAPTURE_FAILED_REQUESTS: true,
        RESOURCE_TYPES: ['fetch', 'xhr'],
        STRIP_HEADERS: ['cookie', 'set-cookie'],
        EXTERNAL_SERVICES: [],
        RESOURCE_ID_KEY: 'RESOURCE_ID',
        RESOURCE_ID_DEFAULT_VALUE: 'REPLACE_ME',
        INJECTION_DEFAULTS: {
            AMOUNT: '{{AMOUNT}}',
            CURRENCY: process.env.DEFAULT_CURRENCY || 'TRY',
            DATE: '{{DATE}}',
            TYPE: '{{TYPE}}',
            NAME: '{{NAME}}',
            FALLBACK: '{{VALUE}}',
        },
        OUTPUT_FILE: 'postman_collection.json',
        COLLECTION_NAME: process.env.CAPTURE_COLLECTION_NAME || 'Playwright Auto-Captured API Traffic',
    },
};
