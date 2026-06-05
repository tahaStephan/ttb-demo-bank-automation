"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.toImportSpecifier = toImportSpecifier;
exports.sanitizeFileSegment = sanitizeFileSegment;
exports.toEnvName = toEnvName;
exports.toTestEnvName = toTestEnvName;
exports.resolveTemplateEnvName = resolveTemplateEnvName;
exports.escapeTemplateStatic = escapeTemplateStatic;
exports.postmanVarsToTemplate = postmanVarsToTemplate;
exports.collectPreRequestVariableAssignments = collectPreRequestVariableAssignments;
exports.normalizeExpectedLiteral = normalizeExpectedLiteral;
exports.toOptionalChain = toOptionalChain;
exports.getUrlString = getUrlString;
exports.hasTemplateVariable = hasTemplateVariable;
exports.looksLikeJwt = looksLikeJwt;
exports.normalizeCapturedHeaderValue = normalizeCapturedHeaderValue;
exports.getHeaders = getHeaders;
exports.getRawBody = getRawBody;
exports.collectPostmanTestScript = collectPostmanTestScript;
exports.injectCollectionPlaceholders = injectCollectionPlaceholders;
exports.parseAssertionLines = parseAssertionLines;
exports.parsePostmanAssertions = parsePostmanAssertions;
exports.extractTemplateVariableNames = extractTemplateVariableNames;
exports.collectRequiredEnvNames = collectRequiredEnvNames;
exports.tryParseJsonValue = tryParseJsonValue;
exports.extractCollectionVariables = extractCollectionVariables;
exports.indexCollectionVariables = indexCollectionVariables;
exports.parseEnvKeys = parseEnvKeys;
exports.parseEnvMap = parseEnvMap;
exports.decodeEnvValue = decodeEnvValue;
exports.isMissingOrPlaceholder = isMissingOrPlaceholder;
exports.isKnownDummyUuid = isKnownDummyUuid;
exports.isStaticFixtureValue = isStaticFixtureValue;
const path = __importStar(require("node:path"));
const config_1 = require("./config");
const context_1 = require("./context");
function toPosixPath(value) {
    return String(value ?? '').replace(/\\/g, '/');
}
function toImportSpecifier(fromFilePath, toFilePath) {
    const relative = toPosixPath(path.relative(path.dirname(fromFilePath), toFilePath));
    const normalized = relative.startsWith('.') ? relative : `./${relative}`;
    return normalized.replace(/\.ts$/i, '');
}
function sanitizeFileSegment(name) {
    let generatedName = String(name ?? 'unnamed')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'unnamed';
    // [EDGE-01 FIX] Eğer üretilen isim rakamla başlıyorsa başına alt tire koyarak geçersiz JS identifier hatasını önle!
    if (/^\d/.test(generatedName)) {
        generatedName = `_${generatedName}`;
    }
    return generatedName;
}
function toEnvName(variableName) {
    let generatedName = String(variableName ?? '')
        .trim()
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .toUpperCase();
    // [EDGE-01 FIX] Eğer üretilen isim rakamla başlıyorsa başına alt tire koyarak geçersiz JS identifier hatasını önle!
    if (/^\d/.test(generatedName)) {
        generatedName = `_${generatedName}`;
    }
    return generatedName;
}
function toTestEnvName(variableName) {
    const envName = toEnvName(variableName);
    if (!envName)
        return '';
    return envName.startsWith('TEST_') ? envName : `TEST_${envName}`;
}
function resolveTemplateEnvName(variableName) {
    const rawName = String(variableName ?? '').trim();
    if (!rawName)
        return '';
    return (context_1.collectionEnvNameByKey.get(rawName)
        ?? context_1.collectionEnvNameByLowerKey.get(rawName.toLowerCase())
        ?? toEnvName(rawName));
}
function escapeTemplateStatic(value) {
    return value
        .replace(/\\/g, '\\\\')
        .replace(/`/g, '\\`')
        .replace(/\$\{/g, '\\${');
}
const SAFE_IDENTIFIER = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;
function postmanVarsToTemplate(value, runtimeVarsName = 'requestVars') {
    if (!SAFE_IDENTIFIER.test(runtimeVarsName)) {
        throw new Error(`[GUVENLIK HATASI] Gecersiz runtimeVarsName: "${runtimeVarsName}"`);
    }
    const input = String(value ?? '');
    const regex = /\{\{\s*([^}]+?)\s*\}\}/g;
    let output = '';
    let lastIndex = 0;
    for (const match of input.matchAll(regex)) {
        const start = match.index ?? 0;
        const full = match[0];
        const rawName = String(match[1] ?? '').trim();
        const envName = resolveTemplateEnvName(rawName);
        const fallbackEnvName = toEnvName(rawName);
        const rawLower = rawName.toLowerCase();
        const envCandidates = [];
        for (const candidate of [envName, fallbackEnvName, rawName, rawLower]) {
            if (!candidate || envCandidates.includes(candidate))
                continue;
            envCandidates.push(candidate);
        }
        if (envName) {
            context_1.discoveredEnvVars.add(envName);
        }
        output += escapeTemplateStatic(input.slice(lastIndex, start));
        output += `\${EnvHelpers.resolveVar(${JSON.stringify(envCandidates)}, ${runtimeVarsName})}`;
        lastIndex = start + full.length;
    }
    output += escapeTemplateStatic(input.slice(lastIndex));
    return output;
}
function collectPreRequestVariableAssignments(item) {
    const events = Array.isArray(item?.event) ? item.event : [];
    const assignments = [];
    for (const event of events) {
        if (!event || event.listen !== 'prerequest')
            continue;
        const exec = event.script?.exec;
        if (!Array.isArray(exec))
            continue;
        let hasUnparsedPmCalls = false;
        for (const line of exec) {
            const text = String(line ?? '').trim();
            const match = text.match(/^pm\.(?:collectionVariables|variables|environment)\.set\(\s*(['"])([^'"]+)\1\s*,\s*(.+)\)\s*;?\s*$/);
            if (!match) {
                if (/pm\.(?:collectionVariables|variables|environment|request|response)/.test(text)) {
                    hasUnparsedPmCalls = true;
                }
                continue;
            }
            const envName = resolveTemplateEnvName(match[2]);
            const expression = String(match[3] ?? '').trim();
            assignments.push({ envName, expression });
        }
        if (hasUnparsedPmCalls) {
            const itemName = String(item?.name ?? 'unknown');
            console.warn(`[UYARI] "${itemName}": pre-request script icinde otomatik olarak donusturulemeyen ` +
                `karmasik pm.* mantigi bulundu. Uretilen testi inceleyip eksik kurulumlari ` +
                `manuel olarak ekleyin.`);
        }
    }
    return assignments;
}
function normalizeExpectedLiteral(raw) {
    const value = String(raw ?? '').trim().replace(/;$/, '');
    if (/^(true|false|null|undefined)$/i.test(value))
        return value.toLowerCase();
    if (/^-?\d+(\.\d+)?$/.test(value))
        return value;
    if (/^'[^']*'$/.test(value) || /^"[^"]*"$/.test(value))
        return value;
    return JSON.stringify(value);
}
function toOptionalChain(pathChain) {
    const keys = String(pathChain ?? '')
        .split('.')
        .map((part) => part.trim())
        .filter(Boolean);
    if (keys.length === 0)
        return 'jsonData';
    return `jsonData${keys.map((key) => `?.${key}`).join('')}`;
}
function getUrlString(url) {
    if (!url)
        return '';
    if (typeof url === 'string')
        return url;
    if (typeof url.raw === 'string' && url.raw.trim())
        return url.raw;
    const protocol = typeof url.protocol === 'string' ? `${url.protocol}://` : '';
    const host = Array.isArray(url.host)
        ? url.host.join('.')
        : typeof url.host === 'string'
            ? url.host
            : '';
    const pathname = Array.isArray(url.path)
        ? `/${url.path.join('/')}`
        : typeof url.path === 'string'
            ? url.path
            : '';
    let query = '';
    if (Array.isArray(url.query) && url.query.length > 0) {
        const pairs = [];
        for (const entry of url.query) {
            if (!entry || entry.disabled)
                continue;
            const key = String(entry.key ?? '').trim();
            if (!key)
                continue;
            // [EDGE-02 FIX] Özel karakterler URL'yi bozmasın diye encode et! 🛡️
            const val = encodeURIComponent(String(entry.value ?? ''));
            pairs.push(`${key}=${val}`);
        }
        if (pairs.length > 0) {
            query = `?${pairs.join('&')}`;
        }
    }
    return `${protocol}${host}${pathname}${query}`;
}
const STRIPPED_REQUEST_HEADER_KEYS = new Set([
    'content-length',
    'host',
    'connection',
    'origin',
    'referer',
    'referrer',
    'user-agent',
    'accept-encoding',
    'cookie',
    'priority',
]);
function hasTemplateVariable(value) {
    return /\{\{\s*[^}]+\s*\}\}/.test(String(value ?? ''));
}
function looksLikeJwt(value) {
    const trimmed = String(value ?? '').trim();
    if (!trimmed)
        return false;
    return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(trimmed);
}
function normalizeCapturedHeaderValue(headerKey, rawValue) {
    const key = String(headerKey ?? '').trim().toLowerCase();
    const value = String(rawValue ?? '').trim();
    if (!value)
        return value;
    if (key === 'authorization') {
        if (hasTemplateVariable(value))
            return value;
        if (/^bearer\s+/i.test(value)) {
            const token = value.replace(/^bearer\s+/i, '').trim();
            if (looksLikeJwt(token)) {
                return 'Bearer {{ADMIN_TOKEN}}';
            }
            return `Bearer ${token}`;
        }
        if (looksLikeJwt(value)) {
            return 'Bearer {{ADMIN_TOKEN}}';
        }
    }
    if ((key === 'apikey' || key === 'x-api-key') && !hasTemplateVariable(value) && looksLikeJwt(value)) {
        return '{{API_KEY}}';
    }
    return value;
}
function getHeaders(headerList) {
    if (!Array.isArray(headerList))
        return [];
    const headers = [];
    for (const header of headerList) {
        if (!header || header.disabled)
            continue;
        const key = String(header.key ?? '').trim();
        if (!key)
            continue;
        const lowerKey = key.toLowerCase();
        if (STRIPPED_REQUEST_HEADER_KEYS.has(lowerKey) || lowerKey.startsWith('sec-')) {
            continue;
        }
        headers.push({
            key,
            value: normalizeCapturedHeaderValue(key, String(header.value ?? '')),
        });
    }
    return headers;
}
function getRawBody(requestBody) {
    if (!requestBody || typeof requestBody !== 'object')
        return null;
    if (requestBody.mode === 'raw') {
        return String(requestBody.raw ?? '');
    }
    return null;
}
function collectPostmanTestScript(item) {
    const events = Array.isArray(item?.event) ? item.event : [];
    const chunks = [];
    for (const event of events) {
        if (!event || event.listen !== 'test')
            continue;
        const exec = event.script?.exec;
        if (!Array.isArray(exec))
            continue;
        chunks.push(exec.join('\n'));
    }
    return chunks.join('\n');
}
function injectCollectionPlaceholders(value) {
    let output = String(value ?? '');
    for (const replacement of context_1.collectionLiteralReplacements.get()) {
        if (!replacement.value)
            continue;
        output = output.split(replacement.value).join(replacement.token);
    }
    return output;
}
function parseAssertionLines(scriptText) {
    const script = String(scriptText ?? '');
    const assertions = [];
    const seen = new Set();
    let needsJson = false;
    const add = (line) => {
        const normalized = String(line ?? '').trim();
        if (!normalized || seen.has(normalized))
            return;
        seen.add(normalized);
        assertions.push(normalized);
    };
    for (const match of script.matchAll(/pm\.response\.to\.have\.status\(\s*(\d{3})\s*\)/g)) {
        add(`ResponseValidator.expectStatus(response, ${match[1]});`);
    }
    for (const match of script.matchAll(/pm\.expect\(\s*\[([^\]]+)\]\s*\)\.to\.include\(\s*pm\.response\.code\s*\)/g)) {
        const rawList = String(match[1] ?? '');
        const parsed = [];
        for (const token of rawList.split(',')) {
            const value = token.trim();
            if (!value)
                continue;
            if (/^-?\d+(\.\d+)?$/.test(value)) {
                parsed.push(value);
            }
            else if (/^['"].*['"]$/.test(value)) {
                parsed.push(value);
            }
            else {
                parsed.push(JSON.stringify(value));
            }
        }
        if (parsed.length > 0) {
            add(`ResponseValidator.expectStatus(response, [${parsed.join(', ')}]);`);
        }
    }
    for (const match of script.matchAll(/pm\.expect\(\s*jsonData((?:\.[A-Za-z_$][\w$]*)+)\s*\)\.to\.eql\(\s*([^)]+?)\s*\)/g)) {
        needsJson = true;
        const target = toOptionalChain(match[1]);
        const expected = normalizeExpectedLiteral(match[2]);
        add(`expect(${target}).toEqual(${expected});`);
    }
    for (const match of script.matchAll(/pm\.expect\(\s*typeof\s+jsonData((?:\.[A-Za-z_$][\w$]*)+)\s*\)\.to\.eql\(\s*(['"][^'"]+['"])\s*\)/g)) {
        needsJson = true;
        const target = toOptionalChain(match[1]);
        add(`expect(typeof ${target}).toBe(${match[2]});`);
    }
    for (const match of script.matchAll(/pm\.expect\(\s*jsonData\s*\)\.to\.have\.property\(\s*(['"][^'"]+['"])\s*\)/g)) {
        needsJson = true;
        add(`expect(jsonData ?? {}).toHaveProperty(${match[1]});`);
    }
    for (const match of script.matchAll(/pm\.expect\(\s*jsonData((?:\.[A-Za-z_$][\w$]*)+)\s*\)\.to\.have\.property\(\s*(['"][^'"]+['"])\s*\)/g)) {
        needsJson = true;
        const target = toOptionalChain(match[1]);
        add(`expect(${target} ?? {}).toHaveProperty(${match[2]});`);
    }
    for (const _match of script.matchAll(/pm\.expect\(\s*jsonData\s*\)\.to\.be\.an\(\s*['"]object['"]\s*\)/g)) {
        needsJson = true;
        add('ResponseValidator.expectObject(jsonData);');
    }
    return { needsJson, assertions };
}
function parsePostmanAssertions(scriptText) {
    const script = String(scriptText ?? '');
    const conditionalBlocks = [];
    let needsJson = false;
    const conditionalRegex = /if\s*\(\s*pm\.response\.code\s*===\s*(\d{3})\s*\)\s*\{([\s\S]*?)\}(?:\s*else\s*\{([\s\S]*?)\})?/g;
    const remainingScript = script.replace(conditionalRegex, (_full, statusCode, thenBlock, elseBlock) => {
        const thenParsed = parseAssertionLines(thenBlock);
        const elseParsed = elseBlock ? parseAssertionLines(elseBlock) : { needsJson: false, assertions: [] };
        needsJson = needsJson || thenParsed.needsJson || elseParsed.needsJson;
        const filteredThen = thenParsed.assertions.filter((line) => line !== `ResponseValidator.expectStatus(response, ${statusCode});`);
        const filteredElse = elseParsed.assertions;
        conditionalBlocks.push(`if (response.status() === ${statusCode}) {`);
        for (const line of filteredThen) {
            conditionalBlocks.push(`  ${line}`);
        }
        if (filteredElse.length > 0) {
            conditionalBlocks.push('} else {');
            for (const line of filteredElse) {
                conditionalBlocks.push(`  ${line}`);
            }
        }
        conditionalBlocks.push('}');
        return '\n';
    });
    const baseParsed = parseAssertionLines(remainingScript);
    needsJson = needsJson || baseParsed.needsJson;
    const assertions = [...baseParsed.assertions, ...conditionalBlocks];
    if (assertions.length === 0) {
        assertions.push('ResponseValidator.expectOk(response);');
    }
    return { needsJson, assertions };
}
function extractTemplateVariableNames(value) {
    const input = String(value ?? '');
    const names = [];
    const regex = /\{\{\s*([^}]+?)\s*\}\}/g;
    for (const match of input.matchAll(regex)) {
        const rawName = String(match[1] ?? '').trim();
        if (!rawName)
            continue;
        names.push(rawName);
    }
    return names;
}
function collectRequiredEnvNames(requestItems) {
    const required = new Set();
    for (const item of requestItems) {
        const request = item?.request ?? {};
        const assignedEnvNames = new Set(collectPreRequestVariableAssignments(item)
            .map((assignment) => String(assignment.envName ?? '').trim())
            .filter(Boolean));
        const candidateValues = [getUrlString(request.url)];
        for (const header of getHeaders(request.header)) {
            candidateValues.push(String(header.value ?? ''));
        }
        const rawBody = getRawBody(request.body);
        if (rawBody !== null) {
            candidateValues.push(rawBody);
        }
        for (const value of candidateValues) {
            const templateText = injectCollectionPlaceholders(value);
            for (const variableName of extractTemplateVariableNames(templateText)) {
                const envName = resolveTemplateEnvName(variableName);
                if (!envName || assignedEnvNames.has(envName))
                    continue;
                required.add(envName);
            }
        }
    }
    return Array.from(required).sort((a, b) => a.localeCompare(b));
}
function tryParseJsonValue(rawText) {
    const text = String(rawText ?? '').trim();
    if (!text)
        return null;
    try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object') {
            return parsed;
        }
    }
    catch {
        return null;
    }
    return null;
}
function extractCollectionVariables(collection) {
    const variableItems = Array.isArray(collection?.variable) ? collection.variable : [];
    const extracted = [];
    const seenEnvNames = new Set();
    for (const item of variableItems) {
        const rawKey = String(item?.key ?? '').trim();
        if (!rawKey)
            continue;
        const envName = toTestEnvName(rawKey);
        if (!envName || seenEnvNames.has(envName))
            continue;
        seenEnvNames.add(envName);
        extracted.push({
            rawKey,
            envName,
            value: String(item?.value ?? ''),
        });
    }
    return extracted;
}
function indexCollectionVariables(collectionVariables) {
    context_1.collectionEnvNameByKey.clear();
    context_1.collectionEnvNameByLowerKey.clear();
    context_1._ctx.collectionLiteralReplacements.length = 0;
    for (const variable of collectionVariables) {
        context_1.collectionEnvNameByKey.set(variable.rawKey, variable.envName);
        context_1.collectionEnvNameByLowerKey.set(variable.rawKey.toLowerCase(), variable.envName);
        context_1.discoveredEnvVars.add(variable.envName);
    }
    const literalCandidates = collectionVariables
        .filter((variable) => String(variable.value ?? '').length > 0)
        .sort((a, b) => String(b.value ?? '').length - String(a.value ?? '').length);
    for (const variable of literalCandidates) {
        context_1._ctx.collectionLiteralReplacements.push({
            value: String(variable.value ?? ''),
            token: `{{${variable.rawKey}}}`,
        });
    }
}
function parseEnvKeys(envText) {
    const keys = new Set();
    const lines = String(envText ?? '').split(/\r?\n/g);
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#'))
            continue;
        const match = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/);
        if (match?.[1]) {
            keys.add(match[1]);
        }
    }
    return keys;
}
function parseEnvMap(envText) {
    const map = new Map();
    const lines = String(envText ?? '').split(/\r?\n/g);
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#'))
            continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx < 1)
            continue;
        const key = trimmed.slice(0, eqIdx).replace(/^export\s+/, '').trim();
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key))
            continue;
        map.set(key, trimmed.slice(eqIdx + 1));
    }
    return map;
}
function decodeEnvValue(rawValue) {
    const value = String(rawValue ?? '').trim();
    if (!value)
        return '';
    // Double-quoted strings: use JSON.parse for proper escape sequence handling
    if (value.startsWith('"') && value.endsWith('"')) {
        try {
            return JSON.parse(value);
        }
        catch {
            return value.slice(1, -1);
        }
    }
    // Single-quoted strings: JSON.parse would always throw, so handle manually.
    // Unescape \' and \\ sequences that are valid in .env single-quoted values.
    if (value.startsWith("'") && value.endsWith("'")) {
        return value.slice(1, -1).replace(/\\'/g, "'").replace(/\\\\/g, '\\');
    }
    return value;
}
function isMissingOrPlaceholder(value) {
    const normalized = String(value ?? '').trim().toUpperCase();
    if (!normalized)
        return true;
    return normalized.includes('CHANGE_ME');
}
function isKnownDummyUuid(value) {
    const normalized = String(value ?? '').trim().toLowerCase();
    if (!normalized)
        return false;
    return config_1.KNOWN_DUMMY_UUIDS.has(normalized);
}
function isStaticFixtureValue(_rawKeyOrEnvName, value) {
    if (isMissingOrPlaceholder(value))
        return true;
    return isKnownDummyUuid(value);
}
