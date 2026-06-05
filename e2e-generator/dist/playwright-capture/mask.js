"use strict";
// playwright-capture/mask.ts
//
// [REFACTOR-08] Single source of truth for sensitive-data masking.
// Eskiden bu mantık iki yerde kopyaydı: PostmanCapture.normalizeSensitiveHeader
// ve global-teardown.maskSensitiveHeaderValue. Artık ikisi de buradan import eder.
Object.defineProperty(exports, "__esModule", { value: true });
exports.maskSensitiveHeaderValue = maskSensitiveHeaderValue;
/**
 * Masks sensitive header values before they are stored.
 *  - Authorization: scheme korunur, token değeri değişir.
 *  - x-api-key / apikey: API_KEY ile değiştirilir.
 *  - [SEC-05] cookie / set-cookie: banka API'larında sıklıkla session/auth
 *    token'ı taşıdığı için maskelenir.
 */
function maskSensitiveHeaderValue(key, value) {
    const lower = key.toLowerCase();
    if (lower === 'authorization') {
        if (/^bearer\s+/i.test(value))
            return 'Bearer AUTH_TOKEN';
        if (/^basic\s+/i.test(value))
            return 'Basic BASIC_CREDENTIALS';
        return 'AUTH_TOKEN';
    }
    if (lower === 'x-api-key' || lower === 'apikey')
        return 'API_KEY';
    if (lower === 'cookie')
        return 'COOKIE';
    if (lower === 'set-cookie')
        return 'SET_COOKIE';
    return value;
}
