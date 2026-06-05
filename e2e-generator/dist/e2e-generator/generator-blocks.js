"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildAutoNegativeTestBlocks = buildAutoNegativeTestBlocks;
exports.buildTestBlock = buildTestBlock;
exports.buildSmartDeleteTestBlock = buildSmartDeleteTestBlock;
exports.buildFakerVariantTestBlock = buildFakerVariantTestBlock;
exports.buildSpecFileContent = buildSpecFileContent;
exports.isFolder = isFolder;
exports.isRequestNode = isRequestNode;
exports.collectRequestNodes = collectRequestNodes;
exports.tryParseRawJson = tryParseRawJson;
exports.injectDynamicStatusAsserts = injectDynamicStatusAsserts;
const config_1 = require("./config");
const validators_1 = require("./validators");
const parser_1 = require("./parser");
const faker_1 = require("./faker");
const swagger_1 = require("./swagger");
const generator_utils_1 = require("./generator-utils");
const config_2 = require("./config");
const ENTITY_CONTEXT_STOP_WORDS_DEFAULT = [
    "api",
    "v1",
    "v2",
    "v3",
    "v4",
    "admin",
    "public",
    "internal",
    "auth",
    "login",
    "logout",
    "signin",
    "create",
    "update",
    "delete",
    "get",
    "post",
    "put",
    "patch",
    "list",
    "fetch",
    "my",
    "all",
    "by",
    "id",
    "ids",
    "test",
    "success",
    "ok",
    "error",
    "fail",
];
// [HARDCODED-FIX] Runtime extensible via ENTITY_CONTEXT_STOP_WORDS env (comma-separated)
const ENTITY_CONTEXT_STOP_WORDS = (() => {
    const envExtra = process.env.ENTITY_CONTEXT_STOP_WORDS;
    if (!envExtra)
        return [...ENTITY_CONTEXT_STOP_WORDS_DEFAULT];
    const extras = envExtra.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    return [...new Set([...ENTITY_CONTEXT_STOP_WORDS_DEFAULT, ...extras])];
})();
const ENTITY_ID_FALLBACK_ENV_CANDIDATES = [
    "TEST_RESOURCE_ID",
    "RESOURCE_ID",
    "TEST_ID",
    "ID",
];
const ENTITY_ID_SENTINEL = "__ENTITY_ID__";
// [DUP-01 FIX] 3 kez kopyalanan closure tek bir saf fonksiyona dönüştürüldü 🚀
function cleanPath(u) {
    try {
        if (u.startsWith('http')) {
            const parsed = new URL(u);
            return parsed.pathname + parsed.search;
        }
        return u.replace(/^https?:\/\/[^/]+/, '') || '/';
    }
    catch {
        return u.replace(/^https?:\/\/[^/]+/, '') || '/';
    }
}
function isPathParameterSegment(segment) {
    const value = String(segment ?? '').trim();
    if (!value)
        return false;
    return (/^\{\{[^}]+\}\}$/.test(value)
        || /^\{[^{}\/]+\}$/.test(value)
        || /^:[A-Za-z_][\w-]*$/.test(value));
}
function normalizeApiPathLocal(pathValue) {
    const rawValue = String(pathValue ?? '').trim();
    const withoutQuery = rawValue.split('?')[0] || '';
    if (!withoutQuery)
        return '/';
    if (withoutQuery.startsWith('/'))
        return withoutQuery;
    return `/${withoutQuery}`;
}
function inferEntityContextKey(url, requestName) {
    const haystack = `${url} ${requestName}`.toLowerCase();
    const tokens = haystack.split(/[^a-z0-9]+/).filter(Boolean);
    // [UYARI-FIX] Prefer the last meaningful path segment (entity noun) over longest token.
    // For /api/hotel-reservations → prefer "reservations" (last) over "hotel".
    const meaningfulTokens = tokens.filter((t) => t.length > 2 && !ENTITY_CONTEXT_STOP_WORDS.includes(t));
    // Pick the LAST meaningful token (closest to the resource noun in REST paths)
    let best = meaningfulTokens.length > 0
        ? meaningfulTokens[meaningfulTokens.length - 1]
        : null;
    if (!best)
        return null;
    best = best.toLowerCase();
    // Sonu 'ss', 'us', 'is', 'es' (address, status, business, species) ile biten tekilleri koru
    if (/(ss|us|is|es)$/i.test(best))
        return best;
    // Çoğul kuralları
    if (best.endsWith('ies'))
        return best.slice(0, -3) + 'y'; // categories -> category
    if (best.endsWith('ves'))
        return best.slice(0, -3) + 'f'; // leaves -> leaf
    if (best.endsWith('s') && best.length > 3)
        return best.slice(0, -1); // devices -> device
    return best;
}
function extractTemplateVarName(rawValue) {
    const text = String(rawValue ?? '').trim();
    const match = text.match(/^\{\{\s*([^}]+?)\s*\}\}$/);
    return match?.[1] ?? null;
}
function isIdLikeKey(rawKey) {
    if (!rawKey)
        return false;
    if (rawKey === 'id')
        return true;
    if (/_id$/i.test(rawKey))
        return true;
    return /Id$/.test(rawKey);
}
function buildEntityIdEnvCandidates(contextKey) {
    const candidates = [];
    if (contextKey) {
        const upper = contextKey.toUpperCase();
        candidates.push(`TEST_${upper}_ID_TO_MANAGE`, `${upper}_ID_TO_MANAGE`, `TEST_${upper}_ID`, `${upper}_ID`);
    }
    for (const fallback of ENTITY_ID_FALLBACK_ENV_CANDIDATES) {
        candidates.push(fallback);
    }
    return Array.from(new Set(candidates));
}
function buildEntityIdRuntimeExpr(envCandidates) {
    return '${EnvHelpers.resolveVar('
        + JSON.stringify(envCandidates)
        + ', requestVars)}';
}
function injectEntityIdExpression(bodyTemplate, envCandidates) {
    if (!envCandidates || !bodyTemplate.includes(ENTITY_ID_SENTINEL))
        return bodyTemplate;
    const quotedSentinel = `"${ENTITY_ID_SENTINEL}"`;
    const replacement = `"${buildEntityIdRuntimeExpr(envCandidates)}"`;
    return bodyTemplate.split(quotedSentinel).join(replacement);
}
function getEntityIdBodyOverride(templatedBody, url, requestName) {
    if (!templatedBody)
        return { body: templatedBody, didOverride: false, needsEntityId: false, envCandidates: null };
    const contextKey = inferEntityContextKey(url, requestName);
    if (!contextKey) {
        return { body: templatedBody, didOverride: false, needsEntityId: false, envCandidates: null };
    }
    const envCandidates = buildEntityIdEnvCandidates(contextKey);
    const parsed = (0, parser_1.tryParseJsonValue)(templatedBody);
    let needsEntityId = false;
    let didOverride = false;
    if (parsed && typeof parsed === 'object') {
        const cloned = (0, generator_utils_1.deepCloneJsonValue)(parsed);
        const walk = (node) => {
            if (!node || typeof node !== 'object')
                return;
            if (Array.isArray(node)) {
                for (const entry of node)
                    walk(entry);
                return;
            }
            for (const [key, value] of Object.entries(node)) {
                if (isIdLikeKey(key)) {
                    const varName = extractTemplateVarName(value);
                    if (varName) {
                        needsEntityId = true;
                        if (!varName.toLowerCase().includes(contextKey)) {
                            ;
                            node[key] = ENTITY_ID_SENTINEL;
                            didOverride = true;
                        }
                    }
                }
                walk(value);
            }
        };
        walk(cloned);
        if (didOverride) {
            return {
                body: JSON.stringify(cloned, null, 2),
                didOverride,
                needsEntityId,
                envCandidates: needsEntityId ? envCandidates : null,
            };
        }
        return { body: templatedBody, didOverride, needsEntityId, envCandidates: needsEntityId ? envCandidates : null };
    }
    const fallbackRegex = /("(?:id|[A-Za-z0-9_]*_id|[A-Za-z0-9_]*Id)"\s*:\s*)"\{\{\s*([^}]+?)\s*\}\}"/g;
    const fallbackBody = templatedBody.replace(fallbackRegex, (full, prefix, rawName) => {
        if (!rawName)
            return full;
        needsEntityId = true;
        if (String(rawName).toLowerCase().includes(contextKey))
            return full;
        didOverride = true;
        return `${prefix}"${ENTITY_ID_SENTINEL}"`;
    });
    return {
        body: fallbackBody,
        didOverride,
        needsEntityId,
        envCandidates: needsEntityId ? envCandidates : null,
    };
}
function buildPathTraversalUrlOverride(urlValue, payload) {
    const rawValue = String(urlValue ?? '').trim();
    if (!rawValue)
        return null;
    const parts = rawValue.split('?');
    const withoutQuery = parts[0];
    const queryParts = parts.slice(1);
    const querySuffix = queryParts.length > 0 ? `?${queryParts.join('?')}` : '';
    let basePrefix = '';
    let pathPart = '';
    const absoluteMatch = withoutQuery.match(/^(https?:\/\/[^/]+)(\/.*)?$/i);
    if (absoluteMatch) {
        basePrefix = absoluteMatch[1];
        pathPart = absoluteMatch[2] || '/';
    }
    else {
        const postmanHostMatch = withoutQuery.match(/^(\{\{[^}]+\}\})(\/.*)?$/);
        if (postmanHostMatch) {
            basePrefix = postmanHostMatch[1];
            pathPart = postmanHostMatch[2] || '/';
        }
        else {
            pathPart = normalizeApiPathLocal(withoutQuery);
        }
    }
    const pathSegments = pathPart.split('/');
    let replaced = false;
    const nextSegments = pathSegments.map((segment) => {
        if (!isPathParameterSegment(segment))
            return segment;
        replaced = true;
        return String(payload);
    });
    if (!replaced)
        return null;
    return `${basePrefix}${nextSegments.join('/')}${querySuffix}`;
}
function buildAutoNegativeTestBlocks({ item, prefixLabels, requestName, method, url, headers, preRequestAssignments, templatedBody, }) {
    const entityOverride = getEntityIdBodyOverride(templatedBody, url, requestName);
    const normalizedBody = entityOverride.body;
    const parsedBody = normalizedBody ? (0, parser_1.tryParseJsonValue)(normalizedBody) : null;
    const swaggerSchemas = (0, swagger_1.getSwaggerSchemasForRequest)(swagger_1.swaggerConstraintsLookup, method, url);
    const swaggerRequestSchema = (swaggerSchemas?.requestSchema
        && typeof swaggerSchemas.requestSchema === 'object'
        && !Array.isArray(swaggerSchemas.requestSchema))
        ? swaggerSchemas.requestSchema
        : null;
    const explicitHints = (0, config_1.parseItemHints)(item);
    const inferredHints = (0, config_1.inferRuntimeHints)(item, explicitHints);
    const hints = { ...inferredHints, ...explicitHints };
    const isAdaptiveStatusMode = config_1.generationSettings.runtimeStatusMode === 'adaptive';
    const isSoftValidation = Boolean(hints['x-soft-validation']);
    const softField = String(hints['x-soft-validation-field'] ?? 'valid');
    const skipPhoneNegative = Boolean(hints['x-skip-phone-negative']);
    const assertValidFalseOn200 = Boolean(hints['x-fuzz-assert-valid-false-on-200']);
    const disableAutoNegativeTests = Boolean(hints['x-disable-auto-negative-tests']);
    const skipXssFuzz = Boolean(hints['x-skip-xss-fuzz']);
    const skipSqliFuzz = Boolean(hints['x-skip-sqli-fuzz']);
    const skipPathTraversal = Boolean(hints['x-skip-path-traversal']);
    const skipOversizedPayload = Boolean(hints['x-skip-oversized-payload']);
    const skipMethodGuard = Boolean(hints['x-skip-method-guard']);
    const skipInvalidJwtNegative = Boolean(hints['x-skip-invalid-jwt-negative']);
    const invalidEmailValue = String(hints['x-invalid-email-value'] ?? 'bad-email-format');
    const invalidPhoneValue = String(hints['x-invalid-phone-value'] ?? 'invalid-phone');
    const invalidTcknValue = String(hints['x-invalid-tckn-value'] ?? '99999999999');
    const invalidIbanValue = String(hints['x-invalid-iban-value'] ?? 'TR0000000000000000000000');
    const invalidTaxValue = String(hints['x-invalid-tax-value'] ?? '0000000000');
    const xssPayload = String(hints['x-xss-payload'] ?? (0, config_1.pickFuzzPayload)(config_1.XSS_FUZZ_PAYLOADS));
    const sqliPayload = String(hints['x-sqli-payload'] ?? (0, config_1.pickFuzzPayload)(config_1.SQLI_FUZZ_PAYLOADS));
    const pathTraversalPayload = String(hints['x-path-traversal-payload'] ?? '../../../etc/passwd');
    const pathTraversalForbiddenSubstring = String(hints['x-path-traversal-forbidden-substring'] ?? '/etc/passwd');
    const invalidJwtTokenValue = String(hints['x-invalid-jwt-token-value'] ?? 'Bearer invalid_token_123');
    const fuzzMaxStringPaths = Number.isInteger(hints['x-fuzz-max-string-paths'])
        ? Number(hints['x-fuzz-max-string-paths'])
        : Number.MAX_SAFE_INTEGER;
    const negativeMaxScenarios = Number.isInteger(hints['x-negative-max-scenarios'])
        ? Number(hints['x-negative-max-scenarios'])
        : Number.MAX_SAFE_INTEGER;
    const methodGuardMethodsOverride = Array.isArray(hints['x-method-guard-methods'])
        ? hints['x-method-guard-methods']
        : null;
    if (disableAutoNegativeTests) {
        return [];
    }
    const hintFuzzStatuses = (0, config_1.parseHintStatuses)(hints['x-fuzz-expected-statuses']);
    const hintMethodGuardStatuses = (0, config_1.parseHintStatuses)(hints['x-method-guard-expected-statuses']);
    const hintInvalidJwtStatuses = (0, config_1.parseHintStatuses)(hints['x-invalid-jwt-expected-statuses']);
    // [BUG-FIX] pathTraversal ve oversized artık bağımsız hint'lerden okunuyor.
    // Yoksa kendi default'larını kullanıyor — hintFuzzStatuses'tan otomatik türetilmiyor.
    const hintPathTraversalStatuses = (0, config_1.parseHintStatuses)(hints['x-path-traversal-expected-statuses']);
    const hintOversizedStatuses = (0, config_1.parseHintStatuses)(hints['x-oversized-expected-statuses']);
    const statusMode = isAdaptiveStatusMode ? 'adaptive' : 'strict';
    const defaultNegativeStatuses = isAdaptiveStatusMode
        ? config_1.STATUS_CODES.defaultNegative.adaptive
        : (isSoftValidation ? config_1.STATUS_CODES.defaultNegative.softValidation : config_1.STATUS_CODES.defaultNegative.strict);
    const fuzzStatuses = hintFuzzStatuses
        ?? config_1.STATUS_CODES.fuzz[statusMode];
    const pathTraversalStatuses = hintPathTraversalStatuses
        ?? config_1.STATUS_CODES.pathTraversal[statusMode];
    const oversizedStatuses = hintOversizedStatuses
        ?? config_1.STATUS_CODES.oversized[statusMode];
    const methodGuardStatuses = hintMethodGuardStatuses
        ?? config_1.STATUS_CODES.methodGuard[statusMode];
    const invalidJwtStatuses = hintInvalidJwtStatuses
        ?? config_1.STATUS_CODES.invalidJwt[statusMode];
    const scenarios = [];
    if (parsedBody) {
        const emailPaths = (0, generator_utils_1.collectMatchingKeyPaths)(parsedBody, config_2.EMAIL_KEY_PATTERN);
        const phonePaths = (0, generator_utils_1.collectMatchingKeyPaths)(parsedBody, config_2.PHONE_KEY_PATTERN);
        const tcknPaths = (0, generator_utils_1.collectMatchingKeyPaths)(parsedBody, config_2.TCKN_KEY_PATTERN);
        const ibanPaths = (0, generator_utils_1.collectMatchingKeyPaths)(parsedBody, config_2.IBAN_KEY_PATTERN);
        const taxPaths = (0, generator_utils_1.collectMatchingKeyPaths)(parsedBody, config_2.TAX_KEY_PATTERN);
        const vknPaths = taxPaths.filter(path => {
            const lastSegment = String(path[path.length - 1]).toLowerCase();
            return lastSegment.includes('vkn');
        });
        const idOrUuidPaths = (0, generator_utils_1.collectMatchingKeyPaths)(parsedBody, config_2.ID_OR_UUID_KEY_PATTERN);
        const stringPaths = (0, generator_utils_1.collectStringLeafPaths)(parsedBody);
        if (emailPaths.length > 0) {
            scenarios.push({
                pathSegments: emailPaths[0],
                invalidValue: invalidEmailValue,
                titleSuffix: `Negative - invalid email format (${(0, generator_utils_1.formatPathSegments)(emailPaths[0])})`,
                expectedStatuses: defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
        }
        if (phonePaths.length > 0 && !skipPhoneNegative) {
            scenarios.push({
                pathSegments: phonePaths[0],
                invalidValue: invalidPhoneValue,
                titleSuffix: `Negative - invalid phone format (${(0, generator_utils_1.formatPathSegments)(phonePaths[0])})`,
                expectedStatuses: defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
        }
        if (tcknPaths.length > 0) {
            scenarios.push({
                pathSegments: tcknPaths[0],
                invalidValue: invalidTcknValue,
                titleSuffix: 'Negative - invalid TCKN format',
                expectedStatuses: defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
        }
        if (ibanPaths.length > 0) {
            scenarios.push({
                pathSegments: ibanPaths[0],
                invalidValue: invalidIbanValue,
                titleSuffix: 'Negative - invalid IBAN format',
                expectedStatuses: defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
        }
        if (taxPaths.length > 0) {
            scenarios.push({
                pathSegments: taxPaths[0],
                invalidValue: invalidTaxValue,
                titleSuffix: 'Negative - invalid Tax ID format',
                expectedStatuses: defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
        }
        // ── [VALIDATOR] Checksum-invalid test scenarios ─────────────────────
        // These are more sophisticated than simple format tests:
        // the values LOOK structurally correct but have broken checksums.
        // APIs that only check format will pass; proper validators will reject.
        if (ibanPaths.length > 0) {
            scenarios.push({
                pathSegments: ibanPaths[0],
                invalidValue: '${FieldValidators.generateInvalidIban()}',
                titleSuffix: 'Checksum - IBAN with invalid MOD-97 checksum',
                expectedStatuses: config_1.STATUS_CODES.checksumInvalid?.[isAdaptiveStatusMode ? 'adaptive' : 'strict'] ?? defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
        }
        if (tcknPaths.length > 0) {
            scenarios.push({
                pathSegments: tcknPaths[0],
                invalidValue: '${FieldValidators.generateInvalidTckn()}',
                titleSuffix: 'Checksum - TCKN with invalid checksum digits',
                expectedStatuses: config_1.STATUS_CODES.checksumInvalid?.[isAdaptiveStatusMode ? 'adaptive' : 'strict'] ?? defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
        }
        const cardPaths = (0, generator_utils_1.collectMatchingKeyPaths)(parsedBody, config_2.FAKER_CREDIT_CARD_PATTERN);
        if (cardPaths.length > 0) {
            scenarios.push({
                pathSegments: cardPaths[0],
                invalidValue: '${FieldValidators.generateInvalidLuhn()}',
                titleSuffix: 'Checksum - Card number with invalid Luhn checksum',
                expectedStatuses: config_1.STATUS_CODES.checksumInvalid?.[isAdaptiveStatusMode ? 'adaptive' : 'strict'] ?? defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
        }
        if (vknPaths.length > 0) {
            scenarios.push({
                pathSegments: vknPaths[0],
                invalidValue: '${FieldValidators.generateInvalidVkn()}',
                titleSuffix: 'Checksum - VKN with invalid MOD-11 checksum',
                expectedStatuses: config_1.STATUS_CODES.checksumInvalid?.[isAdaptiveStatusMode ? 'adaptive' : 'strict'] ?? defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
        }
        // ── [VALIDATOR] Amount boundary tests ────────────────────────────────
        const amountPaths = (0, generator_utils_1.collectMatchingKeyPaths)(parsedBody, config_2.FAKER_AMOUNT_PATTERN);
        if (amountPaths.length > 0) {
            scenarios.push({
                pathSegments: amountPaths[0],
                invalidValue: -1,
                titleSuffix: 'Boundary - Negative amount',
                expectedStatuses: config_1.STATUS_CODES.amountBoundary?.[isAdaptiveStatusMode ? 'adaptive' : 'strict'] ?? defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
            scenarios.push({
                pathSegments: amountPaths[0],
                invalidValue: 0,
                titleSuffix: 'Boundary - Zero amount',
                expectedStatuses: config_1.STATUS_CODES.amountBoundary?.[isAdaptiveStatusMode ? 'adaptive' : 'strict'] ?? defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
            scenarios.push({
                pathSegments: amountPaths[0],
                invalidValue: 99999999999.99,
                titleSuffix: 'Boundary - Extreme amount overflow',
                expectedStatuses: config_1.STATUS_CODES.amountBoundary?.[isAdaptiveStatusMode ? 'adaptive' : 'strict'] ?? defaultNegativeStatuses,
                softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
            });
        }
        // ── [VALIDATOR] Cross-field consistency tests ─────────────────────────
        if (parsedBody && typeof parsedBody === 'object' && !Array.isArray(parsedBody)) {
            const violations = (0, validators_1.validateCrossFields)(parsedBody);
            for (const violation of violations) {
                const field1Path = (0, generator_utils_1.collectMatchingKeyPaths)(parsedBody, new RegExp(`^${violation.field1.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));
                if (field1Path.length > 0 && violation.severity === 'error') {
                    scenarios.push({
                        pathSegments: field1Path[0],
                        invalidValue: '',
                        titleSuffix: `CrossField - ${violation.rule} (${violation.message.slice(0, 80)})`,
                        expectedStatuses: config_1.STATUS_CODES.crossField?.[isAdaptiveStatusMode ? 'adaptive' : 'strict'] ?? defaultNegativeStatuses,
                        softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
                    });
                }
            }
        }
        if (swaggerRequestSchema) {
            const canMutatePath = (pathSegments) => {
                if (!Array.isArray(pathSegments) || pathSegments.length === 0)
                    return false;
                let cursor = parsedBody;
                for (let index = 0; index < pathSegments.length - 1; index += 1) {
                    const segment = pathSegments[index];
                    if (cursor === null || cursor === undefined)
                        return false;
                    cursor = cursor[segment];
                    if (cursor === null || cursor === undefined)
                        return false;
                }
                return true;
            };
            const swaggerScenarioFingerprints = new Set();
            const addSwaggerScenario = (pathSegments, invalidValue, titleSuffix) => {
                if (!canMutatePath(pathSegments))
                    return;
                const pathLabel = (0, generator_utils_1.formatPathSegments)(pathSegments);
                const fingerprint = `${pathLabel}|${titleSuffix}|${typeof invalidValue}:${JSON.stringify(invalidValue)}`;
                if (swaggerScenarioFingerprints.has(fingerprint))
                    return;
                swaggerScenarioFingerprints.add(fingerprint);
                scenarios.push({
                    pathSegments,
                    invalidValue,
                    titleSuffix: `${titleSuffix} (${pathLabel})`,
                    expectedStatuses: defaultNegativeStatuses,
                    softValidationAssert: isSoftValidation ? { field: softField, expectedValue: false } : null,
                });
            };
            const visitSwaggerSchema = (schemaNode, pathSegments = []) => {
                if (!schemaNode || typeof schemaNode !== 'object' || Array.isArray(schemaNode)) {
                    return;
                }
                const nodeType = String(schemaNode.type ?? '').toLowerCase();
                const properties = (schemaNode.properties && typeof schemaNode.properties === 'object' && !Array.isArray(schemaNode.properties))
                    ? schemaNode.properties
                    : null;
                if (nodeType === 'object' || (!nodeType && properties)) {
                    // Properties varsa dön, yoksa boş obje varsayarak crash'i önle ve işlevselliği koru
                    const propsToIterate = properties ?? {};
                    for (const [propertyKey, propertySchema] of Object.entries(propsToIterate)) {
                        visitSwaggerSchema(propertySchema, [...pathSegments, propertyKey]);
                    }
                    // Edge Case: properties yok ama additionalProperties şeması varsa onu da ziyaret et!
                    if (schemaNode.additionalProperties && typeof schemaNode.additionalProperties === 'object') {
                        visitSwaggerSchema(schemaNode.additionalProperties, [...pathSegments, '*']);
                    }
                    return;
                }
                if (pathSegments.length > 0) {
                    if (nodeType === 'string') {
                        if (Number.isInteger(schemaNode.maxLength) && schemaNode.maxLength >= 0) {
                            addSwaggerScenario(pathSegments, 'A'.repeat(schemaNode.maxLength + 1), 'Negative - Exceeds maxLength');
                        }
                        if (Number.isInteger(schemaNode.minLength) && schemaNode.minLength > 0) {
                            addSwaggerScenario(pathSegments, 'A'.repeat(schemaNode.minLength - 1), 'Negative - Below minLength');
                        }
                        addSwaggerScenario(pathSegments, 12345, 'Negative - Type mismatch');
                    }
                    else if (nodeType === 'integer' || nodeType === 'number') {
                        if (typeof schemaNode.maximum === 'number' && Number.isFinite(schemaNode.maximum)) {
                            addSwaggerScenario(pathSegments, schemaNode.maximum + 1, 'Negative - Exceeds maximum');
                        }
                        if (typeof schemaNode.minimum === 'number' && Number.isFinite(schemaNode.minimum)) {
                            addSwaggerScenario(pathSegments, schemaNode.minimum - 1, 'Negative - Below minimum');
                        }
                        addSwaggerScenario(pathSegments, true, 'Negative - Type mismatch');
                    }
                    else if (nodeType === 'boolean') {
                        addSwaggerScenario(pathSegments, 'invalid_bool', 'Negative - Type mismatch');
                    }
                    else if (nodeType === 'array') {
                        addSwaggerScenario(pathSegments, 'not_an_array', 'Negative - Type mismatch');
                    }
                }
                if (nodeType === 'array' && schemaNode.items && typeof schemaNode.items === 'object' && !Array.isArray(schemaNode.items)) {
                    visitSwaggerSchema(schemaNode.items, [...pathSegments, 0]);
                }
            };
            visitSwaggerSchema(swaggerRequestSchema, []);
        }
        else {
            const visitInferredSchema = (node, pathSegments = []) => {
                if (node === null || node === undefined || pathSegments.length > 5)
                    return;
                const type = typeof node;
                const pathLabel = (0, generator_utils_1.formatPathSegments)(pathSegments);
                if (type === 'string' && pathSegments.length > 0) {
                    scenarios.push({
                        pathSegments,
                        invalidValue: null,
                        titleSuffix: `Negative - Null value (${pathLabel})`,
                        expectedStatuses: defaultNegativeStatuses,
                    });
                    scenarios.push({
                        pathSegments,
                        invalidValue: '',
                        titleSuffix: `Boundary - Empty string (${pathLabel})`,
                        expectedStatuses: defaultNegativeStatuses,
                    });
                }
                else if (type === 'number' && pathSegments.length > 0) {
                    scenarios.push({
                        pathSegments,
                        invalidValue: 'not-a-number',
                        titleSuffix: `Negative - Type mismatch (string instead of number) (${pathLabel})`,
                        expectedStatuses: defaultNegativeStatuses,
                    });
                    scenarios.push({
                        pathSegments,
                        invalidValue: 9999999999,
                        titleSuffix: `Boundary - Extreme value (${pathLabel})`,
                        expectedStatuses: defaultNegativeStatuses,
                    });
                }
                else if (type === 'object' && !Array.isArray(node)) {
                    for (const key of Object.keys(node)) {
                        visitInferredSchema(node[key], [...pathSegments, key]);
                    }
                }
            };
            visitInferredSchema(parsedBody);
        }
        if (idOrUuidPaths.length > 0 && !skipPathTraversal) {
            scenarios.push({
                pathSegments: idOrUuidPaths[0],
                invalidValue: pathTraversalPayload,
                titleSuffix: 'Security - Path Traversal attempt',
                expectedStatuses: pathTraversalStatuses,
                forbiddenResponseSubstring: pathTraversalForbiddenSubstring,
            });
        }
        const fuzzStringPaths = stringPaths.slice(0, fuzzMaxStringPaths);
        for (const stringPath of fuzzStringPaths) {
            const pathLabel = (0, generator_utils_1.formatPathSegments)(stringPath);
            if (!skipXssFuzz) {
                scenarios.push({
                    pathSegments: stringPath,
                    invalidValue: xssPayload,
                    titleSuffix: `Security - XSS fuzz (${pathLabel})`,
                    expectedStatuses: fuzzStatuses,
                    forbiddenResponseSubstring: xssPayload,
                    softValidationAssert: isSoftValidation && assertValidFalseOn200
                        ? { field: softField, expectedValue: false }
                        : null,
                });
            }
            if (!skipSqliFuzz) {
                scenarios.push({
                    pathSegments: stringPath,
                    invalidValue: sqliPayload,
                    titleSuffix: `Security - SQLi fuzz (${pathLabel})`,
                    expectedStatuses: fuzzStatuses,
                    forbiddenResponseSubstring: sqliPayload,
                    softValidationAssert: isSoftValidation && assertValidFalseOn200
                        ? { field: softField, expectedValue: false }
                        : null,
                });
            }
        }
    }
    const blocks = [];
    if (!skipPathTraversal) {
        const traversalUrlOverride = buildPathTraversalUrlOverride(url, pathTraversalPayload);
        if (traversalUrlOverride) {
            blocks.push((0, generator_utils_1.buildNegativeRequestBlock)({
                prefixLabels,
                requestName,
                titleSuffix: 'Security - Path Traversal attempt (URL path parameter)',
                method,
                url: traversalUrlOverride,
                headers,
                preRequestAssignments,
                bodyTemplate: normalizedBody ? injectEntityIdExpression(normalizedBody, entityOverride.envCandidates) : normalizedBody,
                expectedStatuses: pathTraversalStatuses,
                forbiddenResponseSubstring: pathTraversalForbiddenSubstring,
                softValidationAssert: null,
            }));
        }
    }
    for (const scenario of scenarios.slice(0, negativeMaxScenarios)) {
        if (!parsedBody)
            continue;
        const mutatedBody = (0, generator_utils_1.deepCloneJsonValue)(parsedBody);
        (0, generator_utils_1.setValueAtPath)(mutatedBody, scenario.pathSegments, scenario.invalidValue);
        const rawMutatedBody = JSON.stringify(mutatedBody, null, 2);
        const templatedMutatedBody = (0, faker_1.renderMutatedBodyTemplate)(rawMutatedBody, url);
        const finalMutatedBody = injectEntityIdExpression(templatedMutatedBody, entityOverride.envCandidates);
        blocks.push((0, generator_utils_1.buildNegativeRequestBlock)({
            prefixLabels,
            requestName,
            titleSuffix: scenario.titleSuffix,
            method,
            url,
            headers,
            preRequestAssignments,
            bodyTemplate: finalMutatedBody,
            expectedStatuses: scenario.expectedStatuses ?? config_1.STATUS_CODES.defaultScenarioFallback,
            forbiddenResponseSubstring: scenario.forbiddenResponseSubstring ?? null,
            softValidationAssert: scenario.softValidationAssert ?? null,
        }));
    }
    if (!skipOversizedPayload && parsedBody && ['POST', 'PUT', 'PATCH'].includes(String(method).toUpperCase())) {
        const longestStringPath = (0, generator_utils_1.findLongestStringFieldPath)(parsedBody);
        if (longestStringPath) {
            const oversizedBody = (0, generator_utils_1.deepCloneJsonValue)(parsedBody);
            (0, generator_utils_1.setValueAtPath)(oversizedBody, longestStringPath, config_1.OVERSIZED_PAYLOAD_TOKEN);
            const rawOversizedBody = JSON.stringify(oversizedBody, null, 2);
            const oversizedTemplate = (0, faker_1.renderMutatedBodyTemplate)(rawOversizedBody, url);
            const finalOversizedTemplate = injectEntityIdExpression(oversizedTemplate, entityOverride.envCandidates);
            blocks.push((0, generator_utils_1.buildNegativeRequestBlock)({
                prefixLabels,
                requestName,
                titleSuffix: 'Security - Oversized payload',
                method,
                url,
                headers,
                preRequestAssignments,
                bodyTemplate: finalOversizedTemplate,
                expectedStatuses: oversizedStatuses,
            }));
        }
    }
    if (!skipMethodGuard) {
        const guardMethods = methodGuardMethodsOverride ?? (0, generator_utils_1.getMethodGuardMethods)(method);
        for (const guardMethod of guardMethods) {
            if (guardMethod === String(method ?? '').toUpperCase())
                continue;
            let guardBodyTemplate = null;
            if (parsedBody && ['POST', 'PUT', 'PATCH'].includes(guardMethod)) {
                guardBodyTemplate = (0, faker_1.renderMutatedBodyTemplate)(JSON.stringify(parsedBody, null, 2), url);
                guardBodyTemplate = injectEntityIdExpression(guardBodyTemplate, entityOverride.envCandidates);
            }
            blocks.push((0, generator_utils_1.buildNegativeRequestBlock)({
                prefixLabels,
                requestName,
                titleSuffix: `Security - Method guard (${guardMethod})`,
                method: guardMethod,
                url,
                headers,
                preRequestAssignments,
                bodyTemplate: guardBodyTemplate,
                expectedStatuses: methodGuardStatuses,
            }));
        }
    }
    const authorizationHeader = (0, generator_utils_1.findAuthorizationHeader)(headers);
    if (!skipInvalidJwtNegative && authorizationHeader && (0, generator_utils_1.isBearerOrTokenVariable)(authorizationHeader.value)) {
        const authHeaderKey = String(authorizationHeader.key ?? '').trim().toLowerCase();
        const invalidJwtHeaderOverrides = {
            [authHeaderKey]: invalidJwtTokenValue,
        };
        const jwtBodyTemplate = parsedBody
            ? injectEntityIdExpression((0, faker_1.renderMutatedBodyTemplate)(JSON.stringify(parsedBody, null, 2), url), entityOverride.envCandidates)
            : null;
        blocks.push((0, generator_utils_1.buildNegativeRequestBlock)({
            prefixLabels,
            requestName,
            titleSuffix: 'Security - Invalid JWT Signature',
            method,
            url,
            headers,
            preRequestAssignments,
            bodyTemplate: jwtBodyTemplate,
            expectedStatuses: invalidJwtStatuses,
            headerValueOverrides: invalidJwtHeaderOverrides,
        }));
    }
    if (parsedBody && ['POST', 'PUT', 'PATCH'].includes(String(method).toUpperCase())) {
        const rawBody = String(normalizedBody ?? '').trim();
        if (rawBody.length > 0) {
            const malformedRawBody = rawBody.length > 2
                ? rawBody.slice(0, -2)
                : rawBody.slice(0, -1);
            if (malformedRawBody) {
                blocks.push((0, generator_utils_1.buildNegativeRequestBlock)({
                    prefixLabels,
                    requestName,
                    titleSuffix: 'Security - Malformed JSON',
                    method,
                    url,
                    headers,
                    preRequestAssignments,
                    bodyTemplate: injectEntityIdExpression(malformedRawBody, entityOverride.envCandidates),
                    expectedStatuses: config_1.STATUS_CODES.malformedJson[isAdaptiveStatusMode ? 'adaptive' : 'strict'],
                    isMalformedCrashTest: true,
                }));
            }
        }
    }
    return blocks;
}
function buildTestBlock(item, prefixLabels) {
    const request = item?.request ?? {};
    const method = String(request.method ?? 'GET').toUpperCase();
    const requestName = String(item?.name ?? `${method} request`).trim() || `${method} request`;
    const url = (0, parser_1.injectCollectionPlaceholders)((0, parser_1.getUrlString)(request.url));
    const headers = (0, parser_1.getHeaders)(request.header);
    const rawBody = (0, parser_1.getRawBody)(request.body);
    const templatedBody = rawBody === null ? null : (0, parser_1.injectCollectionPlaceholders)(rawBody);
    const entityOverride = getEntityIdBodyOverride(templatedBody, url, requestName);
    const normalizedBody = entityOverride.body;
    const preRequestAssignments = (0, parser_1.collectPreRequestVariableAssignments)(item);
    const scriptText = (0, parser_1.collectPostmanTestScript)(item);
    const { needsJson, assertions } = (0, parser_1.parsePostmanAssertions)(scriptText);
    const zodValidationBlock = (0, swagger_1.buildZodValidationBlockFromItem)(item, method, url);
    const allAssertions = [...assertions];
    const authorizationHeader = (0, generator_utils_1.findAuthorizationHeader)(headers);
    const hasBearerAuthHeader = Boolean(authorizationHeader && (0, generator_utils_1.isBearerOrTokenVariable)(authorizationHeader.value));
    const hasStrictStatus200Assertion = allAssertions.includes('ResponseValidator.expectStatus(response, 200);');
    const hasExpectOkAssertion = allAssertions.includes('ResponseValidator.expectOk(response);');
    const hasStrictStatus400Assertion = allAssertions.includes('ResponseValidator.expectStatus(response, 400);');
    const shouldRetryAfterEntityRefresh = config_1.generationSettings.adminIdRefresh
        && (hasStrictStatus200Assertion || hasExpectOkAssertion)
        && hasBearerAuthHeader
        && entityOverride.needsEntityId;
    const shouldAllowNotFoundAfterRetry = config_1.generationSettings.runtimeStatusMode === 'adaptive' && shouldRetryAfterEntityRefresh;
    const shouldRelaxStrict400 = config_1.generationSettings.runtimeStatusMode === 'adaptive' && hasStrictStatus400Assertion;
    const allowCompatibilityFallback = hasStrictStatus200Assertion;
    const allowStrict400CompatibilityFallback = hasStrictStatus400Assertion;
    const shouldReadJson = needsJson
        || Boolean(zodValidationBlock)
        || allowCompatibilityFallback
        || allowStrict400CompatibilityFallback;
    const retryNotFoundStatuses = entityOverride.needsEntityId
        ? [200, 400, 404]
        : config_1.STATUS_CODES.retryNotFound;
    const testTitle = `${requestName} › [${method.toUpperCase()}] ${cleanPath(url)} | Success`;
    const lines = [];
    lines.push(`test(${JSON.stringify(testTitle)}, async ({ request }) => {`);
    lines.push(`  if (process.env.SKIP_MAIL && /mail/i.test(${JSON.stringify(url)})) test.skip(true, 'Mail API quota exceeded');`);
    lines.push('  const requestVars: Record<string, string> = DataHelpers.newRequestVars();');
    if (entityOverride.needsEntityId && config_1.generationSettings.adminIdRefresh) {
        const idCandidates = entityOverride.envCandidates ?? ENTITY_ID_FALLBACK_ENV_CANDIDATES;
        const idLookup = idCandidates.map((key) => `process.env.${key}`).join(' || ');
        lines.push(`  const entityId = ${idLookup};`);
        lines.push('  if (!entityId) {');
        // [BUG-FIX] entityIdEnvKeys buildSpecFileContent scope'unda tanımlı —
        // buildTestBlock tek başına çağrıldığında ReferenceError oluyordu.
        // Artık inline JSON.stringify ile doğrudan env aday listesini gömüyoruz.
        lines.push(`    await DataHelpers.refreshEntityFixtureIfNeeded(request, { entityIdEnvKeys: ${JSON.stringify([...idCandidates])} });`);
        lines.push('  }');
    }
    for (const assignment of preRequestAssignments) {
        lines.push(`  requestVars[${JSON.stringify(assignment.envName)}] = DataHelpers.toString(${assignment.expression});`);
    }
    lines.push('  const executeRequest = async () => {');
    lines.push('    const requestHeaders: Record<string, string> = {');
    if (headers.length > 0) {
        for (const header of headers) {
            lines.push(`      ${JSON.stringify(header.key)}: \`${(0, parser_1.postmanVarsToTemplate)((0, parser_1.injectCollectionPlaceholders)(header.value), 'requestVars')}\`,`);
        }
    }
    lines.push('    };');
    lines.push('    for (const headerKey of Object.keys(requestHeaders)) {');
    lines.push('      if (headerKey.toLowerCase() !== "authorization") continue;');
    lines.push('      const authRaw = String(requestHeaders[headerKey] ?? "").trim();');
    lines.push('      if (authRaw && !/^Bearer\\s+/i.test(authRaw)) {');
    lines.push('        requestHeaders[headerKey] = `Bearer ${authRaw}`;');
    lines.push('      }');
    lines.push('    }');
    lines.push(`    return request.fetch(\`${(0, parser_1.postmanVarsToTemplate)(url, 'requestVars')}\`, {`);
    lines.push(`      method: ${JSON.stringify(method)},`);
    lines.push('      headers: requestHeaders,');
    if (normalizedBody !== null) {
        const bodyWithDynamicDates = (0, faker_1.injectDynamicDateExpressions)(normalizedBody);
        const parsedWithDates = (0, parser_1.tryParseJsonValue)(bodyWithDynamicDates);
        const bodyWithFakerTokens = parsedWithDates
            ? JSON.stringify((0, faker_1.applyFakerTokens)(parsedWithDates, '', url), null, 2)
            : String(bodyWithDynamicDates ?? '');
        const rawTemplate = (0, faker_1.replaceDynamicDateTokens)((0, parser_1.postmanVarsToTemplate)(bodyWithFakerTokens, 'requestVars'));
        const bodyTemplate = injectEntityIdExpression((0, faker_1.replaceFakerTokens)(rawTemplate), entityOverride.envCandidates);
        const isAuthRequest = /\/(login|auth\/token|signin)/i.test(url);
        if (isAuthRequest && rawTemplate.includes('__DUMMY_AUTH_USERNAME__')) {
            lines.push('      data: {');
            lines.push(`        "username": process.env.TEST_USERNAME || '${config_1.TEST_DATA_CONFIG.dummyCredentials.username}',`);
            lines.push(`        "password": process.env.TEST_PASSWORD || '${config_1.TEST_DATA_CONFIG.dummyCredentials.password}'`);
            lines.push('      },');
        }
        else {
            lines.push(`      data: \`${bodyTemplate}\`,`);
        }
    }
    lines.push('    });');
    lines.push('  };');
    lines.push('  let response = await executeRequest();');
    if (shouldRetryAfterEntityRefresh) {
        const retryStatuses = entityOverride.needsEntityId ? [400, 404] : [404];
        lines.push(`  if (${JSON.stringify(retryStatuses)}.includes(response.status())) {`);
        lines.push('    await DataHelpers.refreshEntityFixtureIfNeeded(request);');
        lines.push('    response = await executeRequest();');
        lines.push('  }');
    }
    if (shouldReadJson) {
        lines.push('');
        lines.push('  const responseBody: any = await ResponseValidator.safeJson(response);');
        lines.push('  const jsonData: any = responseBody;');
    }
    if (allowCompatibilityFallback) {
        lines.push('  // TODO [generate-tests]: Postman defined a strict 200 expectation for this');
        lines.push(`  //   endpoint. If the API legitimately returns other codes (e.g. 401 when`);
        lines.push(`  //   credentials are missing) add them to the expectStatus() call below.`);
    }
    if (allowStrict400CompatibilityFallback) {
        lines.push('  // TODO [generate-tests]: Postman defined a strict 400 expectation here.');
        lines.push('  //   Verify the endpoint never returns 200 or 422 for this scenario.');
    }
    for (const assertion of allAssertions) {
        if (shouldAllowNotFoundAfterRetry && assertion === 'ResponseValidator.expectStatus(response, 200);') {
            lines.push(`  ResponseValidator.expectStatus(response, ${JSON.stringify(retryNotFoundStatuses)});`);
            continue;
        }
        if (config_1.generationSettings.runtimeStatusMode === 'adaptive' && assertion === 'ResponseValidator.expectStatus(response, 200);') {
            lines.push(`  ResponseValidator.expectStatus(response, ${JSON.stringify(config_1.STATUS_CODES.success)});`);
            continue;
        }
        if (shouldAllowNotFoundAfterRetry && assertion === 'ResponseValidator.expectOk(response);') {
            lines.push(`  ResponseValidator.expectStatus(response, ${JSON.stringify(retryNotFoundStatuses)});`);
            continue;
        }
        if (shouldRelaxStrict400 && assertion === 'ResponseValidator.expectStatus(response, 400);') {
            lines.push(`  ResponseValidator.expectStatus(response, ${JSON.stringify(config_1.STATUS_CODES.relaxedStrict400)});`);
            continue;
        }
        if (shouldRelaxStrict400 && !assertion.startsWith('ResponseValidator.expectStatus(')) {
            const isErrorAssertion = assertion.includes('error') || assertion.includes('message') || assertion.includes('success": false');
            if (isErrorAssertion) {
                lines.push('  if (response.status() !== 200) {');
            }
            else {
                lines.push('  if (response.status() === 200) {');
            }
            lines.push(`    ${assertion}`);
            lines.push('  }');
            continue;
        }
        if (shouldAllowNotFoundAfterRetry && !assertion.startsWith('ResponseValidator.expectStatus(')) {
            lines.push('  if (response.status() === 200) {');
            lines.push(`    ${assertion}`);
            lines.push('  }');
            continue;
        }
        lines.push(`  ${assertion}`);
    }
    if (zodValidationBlock) {
        const zodLines = zodValidationBlock.split('\n');
        if (shouldAllowNotFoundAfterRetry) {
            lines.push('  if (response.status() === 200) {');
            for (const zodLine of zodLines) {
                lines.push(`    ${zodLine}`);
            }
            lines.push('  }');
        }
        else if (shouldRelaxStrict400) {
            lines.push('  if (response.status() === 200) {');
            for (const zodLine of zodLines) {
                lines.push(`    ${zodLine}`);
            }
            lines.push('  }');
        }
        else {
            for (const zodLine of zodLines) {
                lines.push(`  ${zodLine}`);
            }
        }
    }
    lines.push('});');
    return lines.join('\n');
}
function buildSmartDeleteTestBlock(item, prefixLabels) {
    const request = item?.request ?? {};
    const method = String(request.method ?? 'DELETE').toUpperCase();
    const requestName = String(item?.name ?? `${method} request`).trim() || `${method} request`;
    const url = (0, parser_1.injectCollectionPlaceholders)((0, parser_1.getUrlString)(request.url));
    const headers = (0, parser_1.getHeaders)(request.header);
    const authorizationHeader = (0, generator_utils_1.findAuthorizationHeader)(headers);
    // Detect the ID field name used in the original DELETE body so the smart-chain
    // sends the correct field, not always a hard-coded 'id'.
    const rawDeleteBody = (0, parser_1.getRawBody)(request.body);
    const originalParsedDeleteBody = rawDeleteBody ? tryParseRawJson(rawDeleteBody) : null;
    let idFieldName = 'id';
    if (originalParsedDeleteBody) {
        const detectedKey = Object.keys(originalParsedDeleteBody).find((k) => isIdLikeKey(k));
        if (detectedKey)
            idFieldName = detectedKey;
    }
    const testTitle = `${requestName} › [${method.toUpperCase()}] ${cleanPath(url)} | Success | Smart Chain`;
    const lines = [];
    lines.push(`test(${JSON.stringify(testTitle)}, async ({ request }) => {`);
    lines.push(`  if (process.env.SKIP_MAIL && /mail/i.test(${JSON.stringify(url)})) test.skip(true, 'Mail API quota exceeded');`);
    lines.push('  const requestVars: Record<string, string> = DataHelpers.newRequestVars();');
    lines.push('  // SMART CHAIN: Önce taze bir rezervasyon oluştur, sonra onu sil (404-proof)');
    lines.push('  const baseUrl = EnvHelpers.resolveVar(["TEST_BASE_URL","BASE_URL","base_url"], requestVars);');
    lines.push('  const adminToken = EnvHelpers.resolveVar(["ADMIN_TOKEN","admin_token"], requestVars);');
    lines.push('  // 1. Adım: Taze rezervasyon oluştur');
    lines.push(`  const createResponse = await request.fetch(\`\${baseUrl}${config_1.TEST_DATA_CONFIG.createReservationEndpoint}\`, {`);
    lines.push('    method: "POST",');
    lines.push('    headers: { "Content-Type": "application/json", "Accept": "*/*", "Authorization": `Bearer ${adminToken}` },');
    lines.push('    data: JSON.stringify({');
    lines.push('      fullName: faker.person.fullName(),');
    lines.push('      email: faker.internet.email(),');
    lines.push(`      phone: "${config_1.TEST_DATA_CONFIG.phonePrefix}" + faker.string.numeric(${config_1.TEST_DATA_CONFIG.phoneDigits}),`);
    lines.push(`      startDate: DataHelpers.getFutureDateString(${config_1.TEST_DATA_CONFIG.reservationStartOffset}),`);
    lines.push(`      endDate: DataHelpers.getFutureDateString(${config_1.TEST_DATA_CONFIG.reservationEndOffset}),`);
    lines.push(`      guestCount: faker.number.int({ min: ${config_1.TEST_DATA_CONFIG.guestCountMin}, max: ${config_1.TEST_DATA_CONFIG.guestCountMax} }),`);
    lines.push('    }),');
    lines.push('  });');
    lines.push('  const createBody: any = await ResponseValidator.safeJson(createResponse);');
    lines.push('  // [BUG-FIX] ID alanı API\'ye göre değişebilir — birden fazla aday dene');
    lines.push('  const ID_FIELD_CANDIDATES = ["id", "reservationId", "bookingId", "reservation_id", "booking_id", "_id", "uuid", "resourceId", "entityId"];');
    lines.push('  const freshId: string | null = (() => {');
    lines.push('    if (!createBody || typeof createBody !== "object") return null;');
    lines.push('    for (const field of ID_FIELD_CANDIDATES) {');
    lines.push('      const val = createBody[field] ?? createBody?.data?.[field];');
    lines.push('      if (val !== undefined && val !== null && String(val).trim() !== "") return String(val);');
    lines.push('    }');
    lines.push('    // Son çare: ilk UUID-benzeri string değeri bul');
    lines.push('    for (const val of Object.values(createBody)) {');
    lines.push('      if (typeof val === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val)) return val;');
    lines.push('    }');
    lines.push('    return null;');
    lines.push('  })();');
    lines.push('  if (!createResponse.ok() || !freshId) {');
    lines.push('    throw new Error("[SMART-DELETE BAŞARISIZ] Kaynak oluşturulamadığı için silme testi koşulamadı. Create Status: " + createResponse.status());');
    lines.push('  }');
    lines.push('  // 2. Adım: Oluşturulan ID\'yi sil');
    lines.push('  const requestHeaders: Record<string, string> = {');
    for (const header of headers) {
        lines.push(`    ${JSON.stringify(header.key)}: \`${(0, parser_1.postmanVarsToTemplate)((0, parser_1.injectCollectionPlaceholders)(header.value), 'requestVars')}\`,`);
    }
    // [BUG-FIX] Authorization header yoksa adminToken'ı ekle
    if (!authorizationHeader) {
        lines.push('    "Authorization": `Bearer ${adminToken}`,');
    }
    lines.push('  };');
    lines.push(`  const deleteResponse = await request.fetch(\`${(0, parser_1.postmanVarsToTemplate)(url, 'requestVars')}\`, {`);
    lines.push('    method: "DELETE",');
    lines.push('    headers: requestHeaders,');
    lines.push(`    data: JSON.stringify({ ${JSON.stringify(idFieldName)}: freshId }),`);
    lines.push('  });');
    lines.push('  const responseBody: any = await ResponseValidator.safeJson(deleteResponse);');
    lines.push(`  ResponseValidator.expectStatus(deleteResponse, ${JSON.stringify(config_1.STATUS_CODES.smartDeleteExpected)});`);
    if (authorizationHeader) {
        lines.push('  // Token geçerli olduğunda başarı bekliyoruz');
    }
    lines.push('});');
    return lines.join('\n');
}
function buildFakerVariantTestBlock(item, prefixLabels, variantIndex) {
    const request = item?.request ?? {};
    const method = String(request.method ?? 'GET').toUpperCase();
    const requestName = String(item?.name ?? `${method} request`).trim() || `${method} request`;
    const url = (0, parser_1.injectCollectionPlaceholders)((0, parser_1.getUrlString)(request.url));
    const headers = (0, parser_1.getHeaders)(request.header);
    const rawBody = (0, parser_1.getRawBody)(request.body);
    const templatedBody = rawBody === null ? null : (0, parser_1.injectCollectionPlaceholders)(rawBody);
    const entityOverride = getEntityIdBodyOverride(templatedBody, url, requestName);
    const normalizedBody = entityOverride.body;
    const variantLabels = ['Farklı Kullanıcı Tipi', 'Sınır Değer Kullanıcısı'];
    const variantLabel = variantLabels[variantIndex - 1] ?? `Varyant ${variantIndex}`;
    const testTitle = `${[...prefixLabels, requestName].join(' › ')} › [${method.toUpperCase()}] ${cleanPath(url)} | Data-Driven | ${variantLabel}`;
    const lines = [];
    lines.push(`test(${JSON.stringify(testTitle)}, async ({ request }) => {`);
    lines.push(`  if (process.env.SKIP_MAIL && /mail/i.test(${JSON.stringify(url)})) test.skip(true, 'Mail API quota exceeded');`);
    lines.push('  const requestVars: Record<string, string> = DataHelpers.newRequestVars();');
    lines.push('  const requestHeaders: Record<string, string> = {');
    for (const header of headers) {
        lines.push(`    ${JSON.stringify(header.key)}: \`${(0, parser_1.postmanVarsToTemplate)((0, parser_1.injectCollectionPlaceholders)(header.value), 'requestVars')}\`,`);
    }
    lines.push('  };');
    lines.push('  for (const headerKey of Object.keys(requestHeaders)) {');
    lines.push('    if (headerKey.toLowerCase() !== "authorization") continue;');
    lines.push('    const authRaw = String(requestHeaders[headerKey] ?? "").trim();');
    lines.push('    if (authRaw && !/^Bearer\\s+/i.test(authRaw)) {');
    lines.push('      requestHeaders[headerKey] = `Bearer ${authRaw}`;');
    lines.push('    }');
    lines.push('  }');
    if (normalizedBody !== null) {
        const bodyWithDynamicDates = (0, faker_1.injectDynamicDateExpressions)(normalizedBody);
        const parsedWithDates = (0, parser_1.tryParseJsonValue)(bodyWithDynamicDates);
        const bodyWithFakerTokens = parsedWithDates
            ? JSON.stringify((0, faker_1.applyFakerTokens)(parsedWithDates, '', url), null, 2)
            : String(bodyWithDynamicDates ?? '');
        const rawTemplate = (0, faker_1.replaceDynamicDateTokens)((0, parser_1.postmanVarsToTemplate)(bodyWithFakerTokens, 'requestVars'));
        const bodyTemplate = injectEntityIdExpression((0, faker_1.replaceFakerTokens)(rawTemplate), entityOverride.envCandidates);
        lines.push(`  const response = await request.fetch(\`${(0, parser_1.postmanVarsToTemplate)(url, 'requestVars')}\`, {`);
        lines.push(`    method: ${JSON.stringify(method)},`);
        lines.push('    headers: requestHeaders,');
        const isAuthRequest = /\/(login|auth\/token|signin)/i.test(url);
        if (isAuthRequest && rawTemplate.includes('__DUMMY_AUTH_USERNAME__')) {
            lines.push('    data: {');
            lines.push(`      "username": process.env.TEST_USERNAME || '${config_1.TEST_DATA_CONFIG.dummyCredentials.username}',`);
            lines.push(`      "password": process.env.TEST_PASSWORD || '${config_1.TEST_DATA_CONFIG.dummyCredentials.password}'`);
            lines.push('    },');
        }
        else {
            lines.push(`    data: \`${bodyTemplate}\`,`);
        }
        lines.push('  });');
    }
    else {
        lines.push(`  const response = await request.fetch(\`${(0, parser_1.postmanVarsToTemplate)(url, 'requestVars')}\`, {`);
        lines.push(`    method: ${JSON.stringify(method)},`);
        lines.push('    headers: requestHeaders,');
        lines.push('  });');
    }
    if (variantIndex === 2 && normalizedBody !== null && /guestCount/.test(normalizedBody)) {
        lines.push('  // Sınır değer: guestCount 999');
    }
    lines.push('  const jsonData: any = await ResponseValidator.safeJson(response);');
    lines.push(`  ResponseValidator.expectStatus(response, ${JSON.stringify(config_1.STATUS_CODES.createVariant)});`);
    lines.push('  if (jsonData !== null && typeof jsonData === "object") {');
    lines.push('    ResponseValidator.expectObject(jsonData);');
    lines.push('  }');
    lines.push('});');
    return lines.join('\n');
}
function buildSpecFileContent(describeLabel, requestItems, prefixLabels, helperImportPath) {
    const entityOverrideEnvCandidates = new Set();
    for (const item of requestItems) {
        const request = item?.request ?? {};
        const method = String(request.method ?? 'GET').toUpperCase();
        const requestName = String(item?.name ?? `${method} request`).trim() || `${method} request`;
        const url = (0, parser_1.injectCollectionPlaceholders)((0, parser_1.getUrlString)(request.url));
        const rawBody = (0, parser_1.getRawBody)(request.body);
        const templatedBody = rawBody === null ? null : (0, parser_1.injectCollectionPlaceholders)(rawBody);
        const entityOverride = getEntityIdBodyOverride(templatedBody, url, requestName);
        if (entityOverride.needsEntityId && entityOverride.envCandidates) {
            for (const envName of entityOverride.envCandidates) {
                entityOverrideEnvCandidates.add(envName);
            }
        }
    }
    const requiredEnvNames = (0, parser_1.collectRequiredEnvNames)(requestItems);
    const baseEntityIdEnvKeys = requiredEnvNames.filter((envName) => /ID(_TO_MANAGE)?$/i.test(envName));
    const entityIdEnvKeys = entityOverrideEnvCandidates.size > 0
        ? Array.from(new Set([
            ...baseEntityIdEnvKeys,
            ...entityOverrideEnvCandidates,
            ...ENTITY_ID_FALLBACK_ENV_CANDIDATES,
        ]))
        : baseEntityIdEnvKeys;
    const requiredEnvCore = requiredEnvNames.filter((envName) => !entityIdEnvKeys.includes(envName));
    const isMockbank = requestItems.some((item) => {
        const urlStr = (0, parser_1.getUrlString)(item?.request?.url);
        return urlStr.toLowerCase().includes('mockbank');
    });
    const refreshOptions = isMockbank ? '{ preferMockbank: true }' : '';
    const shouldAddEntityRefreshHook = config_1.generationSettings.adminIdRefresh && entityIdEnvKeys.length > 0;
    const beforeAllLines = shouldAddEntityRefreshHook
        ? [
            '  test.beforeAll(async ({ request }) => {',
            '    EnvHelpers.requireMany(requiredEnvCore);',
            `    await DataHelpers.refreshAuthTokenIfNeeded(request, ${refreshOptions});`,
            '    await DataHelpers.refreshEntityFixtureIfNeeded(request, { entityIdEnvKeys });',
            '    EnvHelpers.requireMany(requiredEnv);',
            '  });',
        ]
        : [
            '  test.beforeAll(async ({ request }) => {',
            `    await DataHelpers.refreshAuthTokenIfNeeded(request, ${refreshOptions});`,
            '    EnvHelpers.requireMany(requiredEnv);',
            '  });',
        ];
    const tests = [];
    for (const item of requestItems) {
        const request = item?.request ?? {};
        const method = String(request.method ?? 'GET').toUpperCase();
        const rawBody = (0, parser_1.getRawBody)(request.body);
        const templatedBody = rawBody === null ? null : (0, parser_1.injectCollectionPlaceholders)(rawBody);
        const url = (0, parser_1.injectCollectionPlaceholders)((0, parser_1.getUrlString)(request.url));
        const headers = (0, parser_1.getHeaders)(request.header);
        const requestName = String(item?.name ?? `${method} request`).trim() || `${method} request`;
        const preRequestAssignments = (0, parser_1.collectPreRequestVariableAssignments)(item);
        const entityOverride = getEntityIdBodyOverride(templatedBody, url, requestName);
        const normalizedBody = entityOverride.body;
        const hasHardcodedIdInBody = normalizedBody !== null
            && /(?:"id"|'id')\s*:\s*"(?!\{\{)[^"]+(?<!\}\})"/.test(normalizedBody);
        const isDeleteMethod = method === 'DELETE';
        const isDeleteWithHardcodedId = isDeleteMethod && hasHardcodedIdInBody;
        if (isDeleteWithHardcodedId) {
            tests.push(buildSmartDeleteTestBlock(item, prefixLabels));
        }
        else {
            tests.push(buildTestBlock(item, prefixLabels));
        }
        if ((method === 'POST' || method === 'PUT') && normalizedBody !== null) {
            const hasPersonalData = /(fullName|email|phone|name)/i.test(normalizedBody);
            if (hasPersonalData) {
                for (let variantIdx = 1; variantIdx <= 2; variantIdx++) {
                    tests.push(buildFakerVariantTestBlock(item, prefixLabels, variantIdx));
                }
            }
        }
        const negativeBlocks = buildAutoNegativeTestBlocks({
            item,
            prefixLabels,
            requestName,
            method,
            url,
            headers,
            preRequestAssignments,
            templatedBody: normalizedBody,
        });
        for (const negativeBlock of negativeBlocks) {
            tests.push(negativeBlock);
        }
    }
    const indented = tests
        .join('\n\n')
        .split('\n')
        .map((line) => (line ? `  ${line}` : line))
        .join('\n');
    return [
        "import { test, expect } from '../../../playwright-capture/fixtures';",
        "import { faker } from '@faker-js/faker';",
        "import { z } from 'zod';",
        `import { DataHelpers, EnvHelpers, ResponseValidator, FieldValidators } from ${JSON.stringify(helperImportPath)};`,
        '',
        `const requiredEnv = ${JSON.stringify(requiredEnvNames)} as const;`,
        ...(shouldAddEntityRefreshHook
            ? [
                `const requiredEnvCore = ${JSON.stringify(requiredEnvCore)} as const;`,
                `const entityIdEnvKeys = ${JSON.stringify(entityIdEnvKeys)} as const;`,
            ]
            : []),
        '',
        `test.describe(${JSON.stringify(describeLabel)}, () => {`,
        ...beforeAllLines,
        '',
        indented,
        '});',
        '',
    ].join('\n');
}
function isFolder(node) {
    return Boolean(node) && Array.isArray(node.item);
}
function isRequestNode(node) {
    return Boolean(node) && Boolean(node.request);
}
function collectRequestNodes(nodes, bucket = []) {
    for (const node of Array.isArray(nodes) ? nodes : []) {
        if (isFolder(node)) {
            collectRequestNodes(node.item, bucket);
            continue;
        }
        if (isRequestNode(node)) {
            bucket.push(node);
        }
    }
    return bucket;
}
function tryParseRawJson(rawBody) {
    const text = String(rawBody ?? '').trim();
    if (!text)
        return null;
    try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return parsed;
        }
    }
    catch {
        return null;
    }
    return null;
}
function injectDynamicStatusAsserts(itemNode) {
    if (itemNode.request && itemNode.response && itemNode.response.length > 0) {
        const statusCode = itemNode.response[0].code;
        if (statusCode && (!itemNode.event || itemNode.event.length === 0)) {
            itemNode.event = [
                {
                    listen: 'test',
                    script: {
                        exec: [
                            `pm.test("Status code is ${statusCode}", function () {`,
                            `    pm.response.to.have.status(${statusCode});`,
                            `});`,
                        ],
                    },
                },
            ];
            let scenarioLabel = 'Success';
            if (statusCode === 401)
                scenarioLabel = 'Auth Failure';
            else if (statusCode === 403)
                scenarioLabel = 'Forbidden';
            else if (statusCode === 404)
                scenarioLabel = 'Not Found';
            else if (statusCode === 400)
                scenarioLabel = 'Bad Request';
            else if (statusCode >= 500)
                scenarioLabel = 'Server Error';
            // [BUG-FIX] itemNode.name undefined olabilir — safe string coercion
            const itemName = String(itemNode.name ?? '');
            if (!itemName.includes('[')) {
                itemNode.name = `${itemName} [${scenarioLabel}]`;
            }
        }
    }
    if (itemNode.item && Array.isArray(itemNode.item)) {
        itemNode.item.forEach(injectDynamicStatusAsserts);
    }
}
