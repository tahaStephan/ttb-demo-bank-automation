export interface CollectionLiteralReplacement {
	value: string
	token: string
}

export interface GeneratorContext {
	discoveredEnvVars: Set<string>
	collectionEnvNameByKey: Map<string, string>
	collectionEnvNameByLowerKey: Map<string, string>
	collectionLiteralReplacements: CollectionLiteralReplacement[]
}

export function createContext(): GeneratorContext {
	return {
		discoveredEnvVars: new Set<string>(),
		collectionEnvNameByKey: new Map<string, string>(),
		collectionEnvNameByLowerKey: new Map<string, string>(),
		collectionLiteralReplacements: [],
	}
}

export let _ctx: GeneratorContext = createContext()

export function resetContext(next?: GeneratorContext): void {
	_ctx = next ?? createContext()
}

export const discoveredEnvVars = {
	add: (value: string) => _ctx.discoveredEnvVars.add(value),
	has: (value: string) => _ctx.discoveredEnvVars.has(value),
	get size() {
		return _ctx.discoveredEnvVars.size
	},
	[Symbol.iterator](): IterableIterator<string> {
		return _ctx.discoveredEnvVars[Symbol.iterator]()
	},
}

export const collectionEnvNameByKey = {
	get: (key: string) => _ctx.collectionEnvNameByKey.get(key),
	set: (key: string, value: string) => _ctx.collectionEnvNameByKey.set(key, value),
	clear: () => _ctx.collectionEnvNameByKey.clear(),
}

export const collectionEnvNameByLowerKey = {
	get: (key: string) => _ctx.collectionEnvNameByLowerKey.get(key),
	set: (key: string, value: string) => _ctx.collectionEnvNameByLowerKey.set(key, value),
	clear: () => _ctx.collectionEnvNameByLowerKey.clear(),
}

export const collectionLiteralReplacements = {
	get: (): CollectionLiteralReplacement[] => _ctx.collectionLiteralReplacements,
}
