"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.collectMatchingKeyPaths = collectMatchingKeyPaths;
exports.deepCloneJsonValue = deepCloneJsonValue;
exports.setValueAtPath = setValueAtPath;
exports.formatPathSegments = formatPathSegments;
exports.collectStringLeafPaths = collectStringLeafPaths;
exports.getValueAtPath = getValueAtPath;
exports.findLongestStringFieldPath = findLongestStringFieldPath;
exports.getMethodGuardMethods = getMethodGuardMethods;
exports.findAuthorizationHeader = findAuthorizationHeader;
exports.isBearerOrTokenVariable = isBearerOrTokenVariable;
exports.buildNegativeRequestBlock = buildNegativeRequestBlock;
const config_1 = require("./config");
const parser_1 = require("./parser");
function collectMatchingKeyPaths(value, matcher, pathSegments = [], bucket = []) {
    if (Array.isArray(value)) {
        value.forEach((entry, index) => {
            collectMatchingKeyPaths(entry, matcher, [...pathSegments, index], bucket);
        });
        return bucket;
    }
    if (!value || typeof value !== 'object') {
        return bucket;
    }
    for (const [key, entry] of Object.entries(value)) {
        const nextPath = [...pathSegments, key];
        if (matcher.test(key) && (typeof entry !== 'object' || entry === null)) {
            bucket.push(nextPath);
        }
        collectMatchingKeyPaths(entry, matcher, nextPath, bucket);
    }
    return bucket;
}
function deepCloneJsonValue(value) {
    if (typeof structuredClone === 'function')
        return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
}
function setValueAtPath(target, pathSegments, nextValue) {
    if (!target || !Array.isArray(pathSegments) || pathSegments.length === 0)
        return;
    let cursor = target;
    for (let index = 0; index < pathSegments.length - 1; index += 1) {
        const segment = pathSegments[index];
        if (cursor?.[segment] === undefined || cursor?.[segment] === null) {
            return;
        }
        cursor = cursor[segment];
    }
    const leaf = pathSegments[pathSegments.length - 1];
    cursor[leaf] = nextValue;
}
function formatPathSegments(pathSegments) {
    let output = '';
    for (const segment of pathSegments) {
        if (typeof segment === 'number') {
            output += `[${segment}]`;
            continue;
        }
        output += output ? `.${segment}` : String(segment);
    }
    return output;
}
function collectStringLeafPaths(value, pathSegments = [], bucket = []) {
    if (typeof value === 'string') {
        if (pathSegments.length > 0) {
            bucket.push(pathSegments);
        }
        return bucket;
    }
    if (Array.isArray(value)) {
        value.forEach((entry, index) => {
            collectStringLeafPaths(entry, [...pathSegments, index], bucket);
        });
        return bucket;
    }
    if (!value || typeof value !== 'object') {
        return bucket;
    }
    for (const [key, entry] of Object.entries(value)) {
        collectStringLeafPaths(entry, [...pathSegments, key], bucket);
    }
    return bucket;
}
function getValueAtPath(target, pathSegments) {
    let cursor = target;
    for (const segment of pathSegments) {
        if (cursor === null || cursor === undefined)
            return undefined;
        cursor = cursor[segment];
    }
    return cursor;
}
function findLongestStringFieldPath(value) {
    const stringPaths = collectStringLeafPaths(value);
    let bestPath = null;
    let maxLength = -1;
    for (const pathSegments of stringPaths) {
        const current = getValueAtPath(value, pathSegments);
        if (typeof current !== 'string')
            continue;
        const length = current.length;
        if (length > maxLength) {
            maxLength = length;
            bestPath = pathSegments;
        }
    }
    return bestPath;
}
function getMethodGuardMethods(method) {
    const normalized = String(method ?? 'GET').toUpperCase();
    const wrongMethods = {
        GET: ['POST', 'DELETE'],
        POST: ['GET', 'DELETE'],
        PUT: ['GET', 'POST'],
        PATCH: ['GET', 'DELETE'],
        DELETE: ['GET', 'POST'],
    };
    return wrongMethods[normalized] ?? ['GET'];
}
function findAuthorizationHeader(headers) {
    for (const header of Array.isArray(headers) ? headers : []) {
        const key = String(header?.key ?? '').trim().toLowerCase();
        if (key === 'authorization') {
            return header;
        }
    }
    return null;
}
function isBearerOrTokenVariable(value) {
    const raw = String(value ?? '').trim();
    if (!raw)
        return false;
    if (/^bearer\b/i.test(raw))
        return true;
    if (/\{\{\s*[^}]+\s*\}\}/.test(raw))
        return true;
    return false;
}
function buildNegativeRequestBlock({ prefixLabels, requestName, titleSuffix, method, url, headers, preRequestAssignments, bodyTemplate, expectedStatuses, headerValueOverrides, softValidationAssert, isMalformedCrashTest = false, forbiddenResponseSubstring, }) {
    const cleanPath = (value) => {
        try {
            if (value.startsWith('http')) {
                const urlValue = new URL(value);
                return urlValue.pathname + urlValue.search;
            }
            return value.replace(/^https?:\/\/[^/]+/, '') || '/';
        }
        catch {
            return value.replace(/^https?:\/\/[^/]+/, '') || '/';
        }
    };
    let formattedSuffix = titleSuffix.replace(':: ', '');
    if (formattedSuffix.includes('Malformed JSON')) {
        formattedSuffix = `🔥 [KRİTİK ZAFİYET] ${formattedSuffix.replace('Security - ', '')}`;
    }
    else if (formattedSuffix.includes('Security - ')) {
        formattedSuffix = `⚠️ [SECURITY] ${formattedSuffix.replace('Security - ', '')}`;
    }
    else if (formattedSuffix.includes('Negative - ')) {
        formattedSuffix = `🚫 [NEGATIVE] ${formattedSuffix.replace('Negative - ', '')}`;
    }
    const testTitle = `${requestName} › [${method.toUpperCase()}] ${cleanPath(url)} | ${formattedSuffix}`;
    const lines = [];
    lines.push(`test(${JSON.stringify(testTitle)}, async ({ request }) => {`);
    lines.push(`  if (process.env.SKIP_MAIL && /mail/i.test(${JSON.stringify(url)})) test.skip(true, 'Mail API quota exceeded');`);
    lines.push('  const requestVars: Record<string, string> = DataHelpers.newRequestVars();');
    for (const assignment of preRequestAssignments) {
        lines.push(`  requestVars[${JSON.stringify(assignment.envName)}] = DataHelpers.toString(${assignment.expression});`);
    }
    lines.push('  const requestHeaders: Record<string, string> = {');
    if (headers.length > 0) {
        for (const header of headers) {
            const headerLookupKey = String(header.key ?? '').trim().toLowerCase();
            const overrideValue = headerValueOverrides && Object.prototype.hasOwnProperty.call(headerValueOverrides, headerLookupKey)
                ? String(headerValueOverrides[headerLookupKey] ?? '')
                : String(header.value ?? '');
            lines.push(`    ${JSON.stringify(header.key)}: \`${(0, parser_1.postmanVarsToTemplate)((0, parser_1.injectCollectionPlaceholders)(overrideValue), 'requestVars')}\`,`);
        }
    }
    lines.push('  };');
    lines.push('  for (const headerKey of Object.keys(requestHeaders)) {');
    lines.push('    if (headerKey.toLowerCase() !== "authorization") continue;');
    lines.push('    const authRaw = String(requestHeaders[headerKey] ?? "").trim();');
    lines.push('    if (authRaw && !/^Bearer\\s+/i.test(authRaw)) {');
    lines.push('      requestHeaders[headerKey] = `Bearer ${authRaw}`;');
    lines.push('    }');
    lines.push('  }');
    lines.push(`  const response = await request.fetch(\`${(0, parser_1.postmanVarsToTemplate)(url, 'requestVars')}\`, {`);
    lines.push(`    method: ${JSON.stringify(method)},`);
    lines.push('    headers: requestHeaders,');
    if (bodyTemplate !== null && bodyTemplate !== undefined) {
        const isAuthRequest = /\/(login|auth\/token|signin)/i.test(url);
        if (isAuthRequest && !isMalformedCrashTest && bodyTemplate.includes('__DUMMY_AUTH_USERNAME__')) {
            lines.push('    data: {');
            const defaultUser = config_1.TEST_DATA_CONFIG.dummyCredentials.username || 'dummy_user';
            const defaultPass = config_1.TEST_DATA_CONFIG.dummyCredentials.password || 'dummy_pass';
            lines.push(`      "username": process.env.TEST_USERNAME || '${defaultUser}',`);
            lines.push(`      "password": process.env.TEST_PASSWORD || '${defaultPass}'`);
            lines.push('    },');
        }
        else {
            lines.push(`    data: \`${bodyTemplate}\`,`);
        }
    }
    lines.push('  });');
    lines.push('');
    if (isMalformedCrashTest) {
        lines.push('  if (response.status() === 200 || response.status() === 201) {');
        lines.push('    console.error("\\n==================================================");');
        lines.push('    console.error("[KRITIK ZAFIYET] API malformed JSON payload kabul edildi. Donen status: " + response.status());');
        lines.push('    console.error("Endpoint muhtemelen request body\'yi parse etmiyor veya parser hatalarini yutuyor.");');
        lines.push('    console.error("==================================================\\n");');
        lines.push('  }');
        lines.push('');
    }
    lines.push('  const jsonData: any = await ResponseValidator.safeJson(response);');
    lines.push(`  ResponseValidator.expectStatus(response, ${JSON.stringify(expectedStatuses)});`);
    lines.push('  if (jsonData !== null && typeof jsonData === "object") {');
    lines.push('    ResponseValidator.expectObject(jsonData);');
    lines.push('  }');
    if (softValidationAssert && typeof softValidationAssert === 'object') {
        const rawFieldPath = String(softValidationAssert.field ?? '').trim();
        const expectedValueLiteral = JSON.stringify(softValidationAssert.expectedValue);
        const isValidateEmailEndpoint = /validate.?email/i.test(url);
        if (!isValidateEmailEndpoint && /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/.test(rawFieldPath)) {
            const optionalFieldPath = `jsonData?.${rawFieldPath.split('.').join('?.')}`;
            lines.push('  if (response.status() === 200 && jsonData !== null) {');
            lines.push(`    expect(${optionalFieldPath}).toBe(${expectedValueLiteral});`);
            lines.push('  }');
        }
        else if (rawFieldPath && !isValidateEmailEndpoint) {
            console.warn(`[UYARI] Soft validation alan yolu guvensiz oldugu icin atlandi: ${rawFieldPath}`);
        }
    }
    if (forbiddenResponseSubstring) {
        lines.push('  const responseText = await response.text().catch(() => "");');
        lines.push('  const contentType = response.headers()["content-type"] || "";');
        lines.push('  const isJson = contentType.includes("application/json");');
        lines.push('  const isSuccess = response.status() === 200 || response.status() === 201;');
        lines.push('  if (!(isJson && isSuccess)) {');
        lines.push(`    expect(responseText, 'Response must not echo the attack payload').not.toContain(${JSON.stringify(forbiddenResponseSubstring)});`);
        lines.push('  }');
    }
    lines.push('});');
    return lines.join('\n');
}
