"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.collectionLiteralReplacements = exports.collectionEnvNameByLowerKey = exports.collectionEnvNameByKey = exports.discoveredEnvVars = exports._ctx = void 0;
exports.createContext = createContext;
exports.resetContext = resetContext;
function createContext() {
    return {
        discoveredEnvVars: new Set(),
        collectionEnvNameByKey: new Map(),
        collectionEnvNameByLowerKey: new Map(),
        collectionLiteralReplacements: [],
    };
}
exports._ctx = createContext();
function resetContext(next) {
    exports._ctx = next ?? createContext();
}
exports.discoveredEnvVars = {
    add: (value) => exports._ctx.discoveredEnvVars.add(value),
    has: (value) => exports._ctx.discoveredEnvVars.has(value),
    get size() {
        return exports._ctx.discoveredEnvVars.size;
    },
    [Symbol.iterator]() {
        return exports._ctx.discoveredEnvVars[Symbol.iterator]();
    },
};
exports.collectionEnvNameByKey = {
    get: (key) => exports._ctx.collectionEnvNameByKey.get(key),
    set: (key, value) => exports._ctx.collectionEnvNameByKey.set(key, value),
    clear: () => exports._ctx.collectionEnvNameByKey.clear(),
};
exports.collectionEnvNameByLowerKey = {
    get: (key) => exports._ctx.collectionEnvNameByLowerKey.get(key),
    set: (key, value) => exports._ctx.collectionEnvNameByLowerKey.set(key, value),
    clear: () => exports._ctx.collectionEnvNameByLowerKey.clear(),
};
exports.collectionLiteralReplacements = {
    get: () => exports._ctx.collectionLiteralReplacements,
};
