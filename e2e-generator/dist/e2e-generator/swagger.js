"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerResponseStatusLookup = exports.swaggerConstraintsLookup = void 0;
exports.resolveJsonPointerValue = resolveJsonPointerValue;
exports.mergeSwaggerSchemas = mergeSwaggerSchemas;
exports.resolveSwaggerSchemaNode = resolveSwaggerSchemaNode;
exports.normalizeSwaggerSchemaNode = normalizeSwaggerSchemaNode;
exports.extractSwaggerContentSchema = extractSwaggerContentSchema;
exports.extractSwaggerResponseSchema = extractSwaggerResponseSchema;
exports.extractSwaggerResponseStatuses = extractSwaggerResponseStatuses;
exports.parseSwaggerConstraints = parseSwaggerConstraints;
exports.doesPathMatchSwaggerTemplate = doesPathMatchSwaggerTemplate;
exports.getSwaggerSchemasForRequest = getSwaggerSchemasForRequest;
exports.buildZodEnumSchemaString = buildZodEnumSchemaString;
exports.generateZodSchemaString = generateZodSchemaString;
exports.injectZodValidation = injectZodValidation;
exports.extractSampleResponseBody = extractSampleResponseBody;
exports.buildZodValidationBlockFromItem = buildZodValidationBlockFromItem;
exports.swaggerConstraintsLookup = new Map();
exports.swaggerResponseStatusLookup = new Map();
const SWAGGER_HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'trace']);
function normalizeApiPath(pathValue) {
    const rawValue = String(pathValue ?? '').trim();
    const withoutQuery = rawValue.split('?')[0] || '';
    if (!withoutQuery)
        return '/';
    if (withoutQuery.startsWith('/'))
        return withoutQuery;
    return `/${withoutQuery}`;
}
function extractPathFromRequestUrl(urlValue) {
    const rawValue = String(urlValue ?? '').trim();
    if (!rawValue)
        return '/';
    const withoutQuery = rawValue.split('?')[0] || '';
    const absoluteMatch = withoutQuery.match(/^https?:\/\/[^/]+(\/.*)?$/i);
    if (absoluteMatch) {
        return normalizeApiPath(absoluteMatch[1] || '/');
    }
    const postmanHostMatch = withoutQuery.match(/^\{\{[^}]+\}\}(\/.*)?$/);
    if (postmanHostMatch) {
        return normalizeApiPath(postmanHostMatch[1] || '/');
    }
    return normalizeApiPath(withoutQuery);
}
function resolveJsonPointerValue(rootObject, pointer) {
    const parts = String(pointer ?? '')
        .split('/')
        .filter(Boolean)
        .map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'));
    let cursor = rootObject;
    for (const part of parts) {
        if (!cursor || typeof cursor !== 'object')
            return null;
        if (!Object.prototype.hasOwnProperty.call(cursor, part))
            return null;
        cursor = cursor[part];
    }
    return cursor ?? null;
}
function mergeSwaggerSchemas(baseSchema, extraSchema) {
    const base = (baseSchema && typeof baseSchema === 'object' && !Array.isArray(baseSchema)) ? baseSchema : {};
    const extra = (extraSchema && typeof extraSchema === 'object' && !Array.isArray(extraSchema)) ? extraSchema : {};
    const merged = { ...base, ...extra };
    const baseProperties = (base.properties && typeof base.properties === 'object' && !Array.isArray(base.properties)) ? base.properties : {};
    const extraProperties = (extra.properties && typeof extra.properties === 'object' && !Array.isArray(extra.properties)) ? extra.properties : {};
    const propertyKeys = Array.from(new Set([...Object.keys(baseProperties), ...Object.keys(extraProperties)]));
    if (propertyKeys.length > 0) {
        const mergedProperties = {};
        for (const key of propertyKeys) {
            mergedProperties[key] = mergeSwaggerSchemas(baseProperties[key], extraProperties[key]);
        }
        merged.properties = mergedProperties;
    }
    const baseRequired = Array.isArray(base.required) ? base.required : [];
    const extraRequired = Array.isArray(extra.required) ? extra.required : [];
    const requiredValues = Array.from(new Set([...baseRequired, ...extraRequired].filter((entry) => typeof entry === 'string')));
    if (requiredValues.length > 0) {
        merged.required = requiredValues;
    }
    if (base.items || extra.items) {
        merged.items = mergeSwaggerSchemas(base.items, extra.items);
    }
    return merged;
}
const resolvedSchemasCache = new Map();
function resolveSwaggerSchemaNode(schemaNode, swaggerData, seenRefs = new Set()) {
    // Type Guard: schemaNode bir obje değilse derinliğe inmeye gerek yok, dön null'ı!
    if (!schemaNode || typeof schemaNode !== 'object' || Array.isArray(schemaNode)) {
        return null;
    }
    // TS'in objeyi tanıması için cast et
    const node = schemaNode;
    if (typeof node.$ref === 'string') {
        const ref = node.$ref;
        if (!ref.startsWith('#/'))
            return null;
        if (seenRefs.has(ref)) {
            // Dairesel referans yakalandı! Sonsuz döngüyü kır.
            return null;
        }
        if (resolvedSchemasCache.has(ref)) {
            // Diamond Pattern Kurtarıcısı: Daha önce çözülmüş devasa şemayı direkt önbellekten getir!
            return resolvedSchemasCache.get(ref) ?? null;
        }
        const refValue = resolveJsonPointerValue(swaggerData, ref.slice(2));
        if (!refValue)
            return null;
        seenRefs.add(ref);
        const resolvedRef = resolveSwaggerSchemaNode(refValue, swaggerData, seenRefs);
        seenRefs.delete(ref); // Bu sadece aktif dairesel döngü takibi için silinebilir (Call stack zinciri)
        // Tamamen çözülmüş temiz şemayı cache'e at ki bir sonraki dallanmada O(1) hızında gelsin!
        if (resolvedRef) {
            resolvedSchemasCache.set(ref, resolvedRef);
        }
        const inlineSchema = { ...node };
        delete inlineSchema.$ref;
        return mergeSwaggerSchemas(resolvedRef, inlineSchema);
    }
    if (Array.isArray(node.allOf) && node.allOf.length > 0) {
        let mergedAllOf = {};
        for (const allOfEntry of node.allOf) {
            mergedAllOf = mergeSwaggerSchemas(mergedAllOf, resolveSwaggerSchemaNode(allOfEntry, swaggerData, seenRefs));
        }
        const inlineSchema = { ...node };
        delete inlineSchema.allOf;
        return mergeSwaggerSchemas(mergedAllOf, inlineSchema);
    }
    const unionEntries = Array.isArray(node.oneOf)
        ? node.oneOf
        : Array.isArray(node.anyOf)
            ? node.anyOf
            : [];
    if (unionEntries.length > 0) {
        const firstResolvedUnion = unionEntries
            .map((entry) => resolveSwaggerSchemaNode(entry, swaggerData, seenRefs))
            .find(Boolean);
        const inlineSchema = { ...node };
        delete inlineSchema.oneOf;
        delete inlineSchema.anyOf;
        return mergeSwaggerSchemas(firstResolvedUnion, inlineSchema);
    }
    return node;
}
function normalizeSwaggerSchemaNode(schemaNode, swaggerData, seenRefs = new Set()) {
    const resolvedSchema = resolveSwaggerSchemaNode(schemaNode, swaggerData, seenRefs);
    if (!resolvedSchema || typeof resolvedSchema !== 'object' || Array.isArray(resolvedSchema)) {
        return null;
    }
    const normalized = {};
    if (typeof resolvedSchema.type === 'string') {
        normalized.type = resolvedSchema.type.toLowerCase();
    }
    if (Number.isInteger(resolvedSchema.minLength) && resolvedSchema.minLength >= 0) {
        normalized.minLength = resolvedSchema.minLength;
    }
    if (Number.isInteger(resolvedSchema.maxLength) && resolvedSchema.maxLength >= 0) {
        normalized.maxLength = resolvedSchema.maxLength;
    }
    if (typeof resolvedSchema.minimum === 'number' && Number.isFinite(resolvedSchema.minimum)) {
        normalized.minimum = resolvedSchema.minimum;
    }
    if (typeof resolvedSchema.maximum === 'number' && Number.isFinite(resolvedSchema.maximum)) {
        normalized.maximum = resolvedSchema.maximum;
    }
    if (typeof resolvedSchema.format === 'string' && resolvedSchema.format.trim()) {
        normalized.format = resolvedSchema.format.trim().toLowerCase();
    }
    if (Array.isArray(resolvedSchema.enum) && resolvedSchema.enum.length > 0) {
        const enumValues = [];
        const seenEnum = new Set();
        for (const enumValue of resolvedSchema.enum) {
            const key = JSON.stringify(enumValue);
            if (seenEnum.has(key))
                continue;
            seenEnum.add(key);
            enumValues.push(enumValue);
        }
        if (enumValues.length > 0) {
            normalized.enum = enumValues;
        }
    }
    if (resolvedSchema.properties && typeof resolvedSchema.properties === 'object' && !Array.isArray(resolvedSchema.properties)) {
        const normalizedProperties = {};
        for (const [key, value] of Object.entries(resolvedSchema.properties)) {
            const normalizedChild = normalizeSwaggerSchemaNode(value, swaggerData, seenRefs);
            if (!normalizedChild)
                continue;
            normalizedProperties[key] = normalizedChild;
        }
        if (Object.keys(normalizedProperties).length > 0) {
            normalized.properties = normalizedProperties;
            if (!normalized.type)
                normalized.type = 'object';
        }
    }
    if (resolvedSchema.items && typeof resolvedSchema.items === 'object' && !Array.isArray(resolvedSchema.items)) {
        const normalizedItems = normalizeSwaggerSchemaNode(resolvedSchema.items, swaggerData, seenRefs);
        if (normalizedItems) {
            normalized.items = normalizedItems;
            if (!normalized.type)
                normalized.type = 'array';
        }
    }
    if (Array.isArray(resolvedSchema.required) && resolvedSchema.required.length > 0) {
        const requiredValues = Array.from(new Set(resolvedSchema.required.filter((entry) => typeof entry === 'string')));
        if (requiredValues.length > 0) {
            normalized.required = requiredValues;
        }
    }
    return Object.keys(normalized).length > 0 ? normalized : null;
}
function extractSwaggerContentSchema(contentNode, swaggerData) {
    if (!contentNode || typeof contentNode !== 'object' || Array.isArray(contentNode)) {
        return null;
    }
    const preferredContentTypes = ['application/json', 'application/*+json', 'application/problem+json', '*/*'];
    for (const contentType of preferredContentTypes) {
        const schemaNode = contentNode?.[contentType]?.schema;
        if (!schemaNode)
            continue;
        const normalizedSchema = normalizeSwaggerSchemaNode(schemaNode, swaggerData);
        if (normalizedSchema)
            return normalizedSchema;
    }
    for (const contentValue of Object.values(contentNode)) {
        const schemaNode = contentValue?.schema;
        if (!schemaNode)
            continue;
        const normalizedSchema = normalizeSwaggerSchemaNode(schemaNode, swaggerData);
        if (normalizedSchema)
            return normalizedSchema;
    }
    return null;
}
function extractSwaggerResponseSchema(operationNode, swaggerData) {
    const responses = operationNode?.responses;
    if (!responses || typeof responses !== 'object' || Array.isArray(responses)) {
        return null;
    }
    const preferredStatusCodes = ['200', '201', '202', '203', '204', 'default'];
    for (const statusCode of preferredStatusCodes) {
        const schema = extractSwaggerContentSchema(responses?.[statusCode]?.content, swaggerData);
        if (schema)
            return schema;
    }
    for (const responseEntry of Object.values(responses)) {
        const schema = extractSwaggerContentSchema(responseEntry?.content, swaggerData);
        if (schema)
            return schema;
    }
    return null;
}
function extractSwaggerResponseStatuses(operationNode) {
    const responses = operationNode?.responses;
    if (!responses || typeof responses !== 'object' || Array.isArray(responses)) {
        return [];
    }
    const statuses = [];
    for (const code of Object.keys(responses)) {
        if (code === 'default')
            continue;
        const parsed = Number.parseInt(code, 10);
        if (Number.isInteger(parsed) && parsed >= 100 && parsed <= 599 && !statuses.includes(parsed)) {
            statuses.push(parsed);
        }
    }
    return statuses;
}
function parseSwaggerConstraints(swaggerData) {
    exports.swaggerConstraintsLookup.clear();
    exports.swaggerResponseStatusLookup.clear();
    if (!swaggerData || typeof swaggerData !== 'object' || Array.isArray(swaggerData)) {
        return { constraintsLookup: exports.swaggerConstraintsLookup, responseStatusLookup: exports.swaggerResponseStatusLookup };
    }
    const paths = swaggerData.paths;
    if (!paths || typeof paths !== 'object' || Array.isArray(paths)) {
        return { constraintsLookup: exports.swaggerConstraintsLookup, responseStatusLookup: exports.swaggerResponseStatusLookup };
    }
    for (const [rawPath, pathItem] of Object.entries(paths)) {
        if (!pathItem || typeof pathItem !== 'object' || Array.isArray(pathItem))
            continue;
        const normalizedPath = normalizeApiPath(rawPath);
        for (const [rawMethod, operationNode] of Object.entries(pathItem)) {
            const methodLower = String(rawMethod ?? '').toLowerCase();
            if (!SWAGGER_HTTP_METHODS.has(methodLower))
                continue;
            if (!operationNode || typeof operationNode !== 'object' || Array.isArray(operationNode))
                continue;
            const lookupKey = `${methodLower.toUpperCase()} ${normalizedPath}`;
            const requestSchema = extractSwaggerContentSchema(operationNode?.requestBody?.content, swaggerData);
            const responseSchema = extractSwaggerResponseSchema(operationNode, swaggerData);
            if (requestSchema || responseSchema) {
                exports.swaggerConstraintsLookup.set(lookupKey, {
                    requestSchema,
                    responseSchema,
                });
            }
            const responseStatuses = extractSwaggerResponseStatuses(operationNode);
            if (responseStatuses.length > 0) {
                exports.swaggerResponseStatusLookup.set(lookupKey, responseStatuses);
            }
        }
    }
    return { constraintsLookup: exports.swaggerConstraintsLookup, responseStatusLookup: exports.swaggerResponseStatusLookup };
}
function doesPathMatchSwaggerTemplate(actualPath, templatePath) {
    const normalizedActualPath = normalizeApiPath(actualPath);
    const normalizedTemplatePath = normalizeApiPath(templatePath);
    const actualSegments = normalizedActualPath.split('/').filter(Boolean);
    const templateSegments = normalizedTemplatePath.split('/').filter(Boolean);
    if (actualSegments.length !== templateSegments.length)
        return false;
    for (let index = 0; index < templateSegments.length; index += 1) {
        const templateSegment = templateSegments[index];
        const actualSegment = actualSegments[index];
        if (/^\{[^}]+\}$/.test(templateSegment))
            continue;
        if (templateSegment !== actualSegment)
            return false;
    }
    return true;
}
function getSwaggerSchemasForRequest(swaggerLookup, method, url) {
    if (!(swaggerLookup instanceof Map) || swaggerLookup.size === 0) {
        return null;
    }
    const normalizedMethod = String(method ?? '').toUpperCase();
    const requestPath = extractPathFromRequestUrl(url);
    const exactMatch = swaggerLookup.get(`${normalizedMethod} ${requestPath}`);
    if (exactMatch)
        return exactMatch;
    for (const [lookupKey, lookupValue] of swaggerLookup.entries()) {
        const separatorIndex = lookupKey.indexOf(' ');
        if (separatorIndex <= 0)
            continue;
        const lookupMethod = lookupKey.slice(0, separatorIndex);
        const lookupPath = lookupKey.slice(separatorIndex + 1);
        if (lookupMethod !== normalizedMethod)
            continue;
        if (!doesPathMatchSwaggerTemplate(requestPath, lookupPath))
            continue;
        return lookupValue;
    }
    return null;
}
function buildZodEnumSchemaString(enumValues) {
    const uniqueEnumValues = [];
    const seenValues = new Set();
    for (const enumValue of Array.isArray(enumValues) ? enumValues : []) {
        const valueKey = JSON.stringify(enumValue);
        if (seenValues.has(valueKey))
            continue;
        seenValues.add(valueKey);
        uniqueEnumValues.push(enumValue);
    }
    if (uniqueEnumValues.length === 0)
        return 'z.any()';
    if (uniqueEnumValues.every((value) => typeof value === 'string')) {
        return `z.enum([${uniqueEnumValues.map((value) => JSON.stringify(value)).join(', ')}])`;
    }
    return `z.union([${uniqueEnumValues.map((value) => `z.literal(${JSON.stringify(value)})`).join(', ')}])`;
}
function generateZodSchemaString(data, depth = 0, swaggerSchema = null) {
    const schemaNode = (swaggerSchema && typeof swaggerSchema === 'object' && !Array.isArray(swaggerSchema))
        ? swaggerSchema
        : null;
    const schemaType = String(schemaNode?.type ?? '').toLowerCase();
    if (Array.isArray(schemaNode?.enum) && schemaNode.enum.length > 0) {
        return buildZodEnumSchemaString(schemaNode.enum);
    }
    if (schemaType === 'null')
        return 'z.null()';
    if (data === null)
        return 'z.any().nullable()';
    if (schemaType === 'string' || typeof data === 'string') {
        let stringSchema = 'z.string()';
        const format = String(schemaNode?.format ?? '').toLowerCase();
        if (format === 'email')
            stringSchema += '.email()';
        if (format === 'uuid')
            stringSchema += '.uuid()';
        if (format === 'date-time')
            stringSchema += '.datetime()';
        if (format === 'date')
            stringSchema += '.date()';
        // [VALIDATOR] Banking-domain format validations
        if (format === 'iban')
            stringSchema += '.regex(/^[A-Z]{2}\\d{2}[A-Z0-9]{4,}$/i, "Invalid IBAN format")';
        if (format === 'tckn')
            stringSchema += '.length(11).regex(/^[1-9]\\d{10}$/, "Invalid TCKN format")';
        if (format === 'credit-card' || format === 'luhn' || format === 'card-number')
            stringSchema += '.regex(/^\\d{13,19}$/, "Invalid card number format")';
        if (format === 'vkn' || format === 'tax-id')
            stringSchema += '.length(10).regex(/^\\d{10}$/, "Invalid VKN format")';
        if (format === 'phone' || format === 'telephone' || format === 'mobile')
            stringSchema += '.regex(/^\\+?[1-9]\\d{6,14}$/, "Invalid phone format")';
        if (format === 'swift' || format === 'swift-bic' || format === 'bic')
            stringSchema += '.regex(/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/i, "Invalid SWIFT/BIC format")';
        if (Number.isInteger(schemaNode?.minLength)) {
            stringSchema += `.min(${schemaNode.minLength})`;
        }
        if (Number.isInteger(schemaNode?.maxLength)) {
            stringSchema += `.max(${schemaNode.maxLength})`;
        }
        return stringSchema;
    }
    if (schemaType === 'integer' || schemaType === 'number' || typeof data === 'number') {
        let numberSchema = 'z.number()';
        if (schemaType === 'integer')
            numberSchema += '.int()';
        if (typeof schemaNode?.minimum === 'number') {
            numberSchema += `.min(${schemaNode.minimum})`;
        }
        if (typeof schemaNode?.maximum === 'number') {
            numberSchema += `.max(${schemaNode.maximum})`;
        }
        return numberSchema;
    }
    if (schemaType === 'boolean' || typeof data === 'boolean')
        return 'z.boolean()';
    const itemSwaggerSchema = (schemaNode?.items && typeof schemaNode.items === 'object' && !Array.isArray(schemaNode.items))
        ? schemaNode.items
        : null;
    if (schemaType === 'array' || Array.isArray(data)) {
        if (Array.isArray(data)) {
            if (data.length === 0) {
                if (!itemSwaggerSchema)
                    return 'z.array(z.any())';
                return `z.array(${generateZodSchemaString(undefined, depth + 1, itemSwaggerSchema)})`;
            }
            return `z.array(${generateZodSchemaString(data[0], depth + 1, itemSwaggerSchema)})`;
        }
        if (itemSwaggerSchema) {
            return `z.array(${generateZodSchemaString(undefined, depth + 1, itemSwaggerSchema)})`;
        }
        return 'z.array(z.any())';
    }
    const dataObject = (data && typeof data === 'object' && !Array.isArray(data)) ? data : {};
    const swaggerProperties = (schemaNode?.properties && typeof schemaNode.properties === 'object' && !Array.isArray(schemaNode.properties))
        ? schemaNode.properties
        : {};
    const objectKeys = Array.from(new Set([...Object.keys(dataObject), ...Object.keys(swaggerProperties)]));
    if (schemaType === 'object' || objectKeys.length > 0) {
        if (objectKeys.length === 0)
            return 'z.object({})';
        const requiredKeys = Array.isArray(schemaNode?.required) ? schemaNode.required : [];
        const currentIndent = '  '.repeat(depth);
        const childIndent = '  '.repeat(depth + 1);
        const objectLines = objectKeys.map((key) => {
            const fieldData = Object.prototype.hasOwnProperty.call(dataObject, key)
                ? dataObject[key]
                : undefined;
            const fieldSwaggerSchema = swaggerProperties[key] ?? null;
            let fieldSchema = generateZodSchemaString(fieldData, depth + 1, fieldSwaggerSchema);
            if (fieldSwaggerSchema) {
                if (!requiredKeys.includes(key) && !Object.prototype.hasOwnProperty.call(dataObject, key)) {
                    fieldSchema += '.optional()';
                }
            }
            else {
                fieldSchema += '.nullable().optional()';
            }
            return `${childIndent}${JSON.stringify(key)}: ${fieldSchema}`;
        });
        return [
            'z.object({',
            objectLines.join(',\n'),
            `${currentIndent}})`,
        ].join('\n');
    }
    return 'z.any()';
}
function injectZodValidation(sampleResponse, swaggerSchema = null) {
    const schemaString = generateZodSchemaString(sampleResponse, 0, swaggerSchema);
    return [
        `const responseSchema = ${schemaString};`,
        'expect(() => responseSchema.parse(responseBody)).not.toThrow();',
    ].join('\n');
}
function extractSampleResponseBody(item) {
    const responseItems = Array.isArray(item?.response) ? item.response : [];
    for (const responseItem of responseItems) {
        const rawBody = String(responseItem?.body ?? '').trim();
        if (!rawBody)
            continue;
        try {
            const parsedBody = JSON.parse(rawBody);
            if (parsedBody === null)
                continue;
            return parsedBody;
        }
        catch {
            continue;
        }
    }
    return undefined;
}
function buildZodValidationBlockFromItem(item, method = '', url = '') {
    const sampleResponse = extractSampleResponseBody(item);
    if (sampleResponse === undefined) {
        return '';
    }
    const swaggerSchemas = getSwaggerSchemasForRequest(exports.swaggerConstraintsLookup, method, url);
    let swaggerSchema = swaggerSchemas?.responseSchema ?? null;
    if (!swaggerSchema && swaggerSchemas?.requestSchema) {
        const reqSchema = swaggerSchemas.requestSchema;
        const sampleKeys = sampleResponse && typeof sampleResponse === 'object' && !Array.isArray(sampleResponse)
            ? Object.keys(sampleResponse)
            : [];
        if (sampleKeys.length > 0) {
            const schemaProps = reqSchema.properties || {};
            const matchCount = sampleKeys.filter(k => schemaProps[k]).length;
            if ((matchCount / sampleKeys.length) >= 0.5) {
                swaggerSchema = reqSchema;
            }
        }
    }
    return injectZodValidation(sampleResponse, swaggerSchema);
}
