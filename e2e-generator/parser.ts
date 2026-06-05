import * as fs from 'node:fs';
import * as path from 'node:path';

import { KNOWN_DUMMY_UUIDS } from './config'
import {
	_ctx,
	collectionEnvNameByKey,
	collectionEnvNameByLowerKey,
	collectionLiteralReplacements,
	discoveredEnvVars,
} from './context'

type AnyRecord = Record<string, unknown>

function toPosixPath(value: unknown): string {
	return String(value ?? '').replace(/\\/g, '/')
}

export function toImportSpecifier(fromFilePath: string, toFilePath: string): string {
	const relative = toPosixPath(path.relative(path.dirname(fromFilePath), toFilePath))
	const normalized = relative.startsWith('.') ? relative : `./${relative}`
	return normalized.replace(/\.ts$/i, '')
}

export function sanitizeFileSegment(name: unknown): string {
	let generatedName = String(name ?? 'unnamed')
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '') || 'unnamed'

	// [EDGE-01 FIX] Eğer üretilen isim rakamla başlıyorsa başına alt tire koyarak geçersiz JS identifier hatasını önle!
	if (/^\d/.test(generatedName)) {
		generatedName = `_${generatedName}`
	}
	
	return generatedName
}

export function toEnvName(variableName: unknown): string {
	let generatedName = String(variableName ?? '')
		.trim()
		.replace(/([a-z0-9])([A-Z])/g, '$1_$2')
		.replace(/[^a-zA-Z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '')
		.toUpperCase()

	// [EDGE-01 FIX] Eğer üretilen isim rakamla başlıyorsa başına alt tire koyarak geçersiz JS identifier hatasını önle!
	if (/^\d/.test(generatedName)) {
		generatedName = `_${generatedName}`
	}

	return generatedName
}

export function toTestEnvName(variableName: unknown): string {
	const envName = toEnvName(variableName)
	if (!envName) return ''
	return envName.startsWith('TEST_') ? envName : `TEST_${envName}`
}

export function resolveTemplateEnvName(variableName: unknown): string {
	const rawName = String(variableName ?? '').trim()
	if (!rawName) return ''

	return (
		collectionEnvNameByKey.get(rawName)
		?? collectionEnvNameByLowerKey.get(rawName.toLowerCase())
		?? toEnvName(rawName)
	)
}

export function escapeTemplateStatic(value: string): string {
	return value
		.replace(/\\/g, '\\\\')
		.replace(/`/g, '\\`')
		.replace(/\$\{/g, '\\${')
}



const SAFE_IDENTIFIER = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/

export function postmanVarsToTemplate(value: unknown, runtimeVarsName = 'requestVars'): string {
	if (!SAFE_IDENTIFIER.test(runtimeVarsName)) {
		throw new Error(`[GUVENLIK HATASI] Gecersiz runtimeVarsName: "${runtimeVarsName}"`)
	}
	const input = String(value ?? '')
	const regex = /\{\{\s*([^}]+?)\s*\}\}/g

	let output = ''
	let lastIndex = 0

	for (const match of input.matchAll(regex)) {
		const start = match.index ?? 0
		const full = match[0]
		const rawName = String(match[1] ?? '').trim()



		const envName = resolveTemplateEnvName(rawName)
		const fallbackEnvName = toEnvName(rawName)
		const rawLower = rawName.toLowerCase()

		const envCandidates: string[] = []
		for (const candidate of [envName, fallbackEnvName, rawName, rawLower]) {
			if (!candidate || envCandidates.includes(candidate)) continue
			envCandidates.push(candidate)
		}

		if (envName) {
			discoveredEnvVars.add(envName)
		}

		output += escapeTemplateStatic(input.slice(lastIndex, start))
		output += `\${EnvHelpers.resolveVar(${JSON.stringify(envCandidates)}, ${runtimeVarsName})}`

		lastIndex = start + full.length
	}

	output += escapeTemplateStatic(input.slice(lastIndex))
	return output
}

export function collectPreRequestVariableAssignments(item: any): { envName: string; expression: string }[] {
	const events = Array.isArray(item?.event) ? item.event : []
	const assignments: { envName: string; expression: string }[] = []

	for (const event of events) {
		if (!event || event.listen !== 'prerequest') continue

		const exec = event.script?.exec
		if (!Array.isArray(exec)) continue

		let hasUnparsedPmCalls = false

		for (const line of exec) {
			const text = String(line ?? '').trim()
			const match = text.match(/^pm\.(?:collectionVariables|variables|environment)\.set\(\s*(['"])([^'"]+)\1\s*,\s*(.+)\)\s*;?\s*$/)
			if (!match) {
				if (/pm\.(?:collectionVariables|variables|environment|request|response)/.test(text)) {
					hasUnparsedPmCalls = true
				}
				continue
			}

			const envName = resolveTemplateEnvName(match[2])
			const expression = String(match[3] ?? '').trim()
			assignments.push({ envName, expression })
		}

		if (hasUnparsedPmCalls) {
			const itemName = String(item?.name ?? 'unknown')
			console.warn(
				`[UYARI] "${itemName}": pre-request script icinde otomatik olarak donusturulemeyen ` +
				`karmasik pm.* mantigi bulundu. Uretilen testi inceleyip eksik kurulumlari ` +
				`manuel olarak ekleyin.`,
			)
		}
	}

	return assignments
}

export function normalizeExpectedLiteral(raw: unknown): string {
	const value = String(raw ?? '').trim().replace(/;$/, '')

	if (/^(true|false|null|undefined)$/i.test(value)) return value.toLowerCase()
	if (/^-?\d+(\.\d+)?$/.test(value)) return value
	if (/^'[^']*'$/.test(value) || /^"[^"]*"$/.test(value)) return value

	return JSON.stringify(value)
}

export function toOptionalChain(pathChain: unknown): string {
	const keys = String(pathChain ?? '')
		.split('.')
		.map((part) => part.trim())
		.filter(Boolean)

	if (keys.length === 0) return 'jsonData'

	return `jsonData${keys.map((key) => `?.${key}`).join('')}`
}

export function getUrlString(url: any): string {
	if (!url) return ''
	if (typeof url === 'string') return url
	if (typeof url.raw === 'string' && url.raw.trim()) return url.raw

	const protocol = typeof url.protocol === 'string' ? `${url.protocol}://` : ''
	const host = Array.isArray(url.host)
		? url.host.join('.')
		: typeof url.host === 'string'
			? url.host
			: ''

	const pathname = Array.isArray(url.path)
		? `/${url.path.join('/')}`
		: typeof url.path === 'string'
			? url.path
			: ''

	let query = ''
	if (Array.isArray(url.query) && url.query.length > 0) {
		const pairs: string[] = []
		for (const entry of url.query) {
			if (!entry || entry.disabled) continue
			const key = String(entry.key ?? '').trim()
			if (!key) continue
			// [EDGE-02 FIX] Özel karakterler URL'yi bozmasın diye encode et! 🛡️
			const val = encodeURIComponent(String(entry.value ?? ''))
			pairs.push(`${key}=${val}`)
		}
		if (pairs.length > 0) {
			query = `?${pairs.join('&')}`
		}
	}

	return `${protocol}${host}${pathname}${query}`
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
])

export function hasTemplateVariable(value: unknown): boolean {
	return /\{\{\s*[^}]+\s*\}\}/.test(String(value ?? ''))
}

export function looksLikeJwt(value: unknown): boolean {
	const trimmed = String(value ?? '').trim()
	if (!trimmed) return false
	return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(trimmed)
}

export function normalizeCapturedHeaderValue(headerKey: unknown, rawValue: unknown): string {
	const key = String(headerKey ?? '').trim().toLowerCase()
	const value = String(rawValue ?? '').trim()
	if (!value) return value

	if (key === 'authorization') {
		if (hasTemplateVariable(value)) return value

		if (/^bearer\s+/i.test(value)) {
			const token = value.replace(/^bearer\s+/i, '').trim()
			if (looksLikeJwt(token)) {
				return 'Bearer {{ADMIN_TOKEN}}'
			}
			return `Bearer ${token}`
		}

		if (looksLikeJwt(value)) {
			return 'Bearer {{ADMIN_TOKEN}}'
		}
	}

	if ((key === 'apikey' || key === 'x-api-key') && !hasTemplateVariable(value) && looksLikeJwt(value)) {
		return '{{API_KEY}}'
	}

	return value
}

export function getHeaders(headerList: any): { key: string; value: string }[] {
	if (!Array.isArray(headerList)) return []

	const headers: { key: string; value: string }[] = []
	for (const header of headerList) {
		if (!header || header.disabled) continue
		const key = String(header.key ?? '').trim()
		if (!key) continue

		const lowerKey = key.toLowerCase()
		if (STRIPPED_REQUEST_HEADER_KEYS.has(lowerKey) || lowerKey.startsWith('sec-')) {
			continue
		}

		headers.push({
			key,
			value: normalizeCapturedHeaderValue(key, String(header.value ?? '')),
		})
	}

	return headers
}

export function getRawBody(requestBody: any): string | null {
	if (!requestBody || typeof requestBody !== 'object') return null
	if (requestBody.mode === 'raw') {
		return String(requestBody.raw ?? '')
	}
	return null
}

export function collectPostmanTestScript(item: any): string {
	const events = Array.isArray(item?.event) ? item.event : []
	const chunks: string[] = []

	for (const event of events) {
		if (!event || event.listen !== 'test') continue
		const exec = event.script?.exec
		if (!Array.isArray(exec)) continue
		chunks.push(exec.join('\n'))
	}

	return chunks.join('\n')
}

export function injectCollectionPlaceholders(value: unknown): string {
	let output = String(value ?? '')

	for (const replacement of collectionLiteralReplacements.get()) {
		if (!replacement.value) continue
		output = output.split(replacement.value).join(replacement.token)
	}

	return output
}

export function parseAssertionLines(scriptText: unknown): { needsJson: boolean; assertions: string[] } {
	const script = String(scriptText ?? '')
	const assertions: string[] = []
	const seen = new Set<string>()
	let needsJson = false

	const add = (line: string) => {
		const normalized = String(line ?? '').trim()
		if (!normalized || seen.has(normalized)) return
		seen.add(normalized)
		assertions.push(normalized)
	}

	for (const match of script.matchAll(/pm\.response\.to\.have\.status\(\s*(\d{3})\s*\)/g)) {
		add(`ResponseValidator.expectStatus(response, ${match[1]});`)
	}

	for (const match of script.matchAll(/pm\.expect\(\s*\[([^\]]+)\]\s*\)\.to\.include\(\s*pm\.response\.code\s*\)/g)) {
		const rawList = String(match[1] ?? '')
		const parsed: string[] = []

		for (const token of rawList.split(',')) {
			const value = token.trim()
			if (!value) continue
			if (/^-?\d+(\.\d+)?$/.test(value)) {
				parsed.push(value)
			} else if (/^['"].*['"]$/.test(value)) {
				parsed.push(value)
			} else {
				parsed.push(JSON.stringify(value))
			}
		}

		if (parsed.length > 0) {
			add(`ResponseValidator.expectStatus(response, [${parsed.join(', ')}]);`)
		}
	}

	for (const match of script.matchAll(/pm\.expect\(\s*jsonData((?:\.[A-Za-z_$][\w$]*)+)\s*\)\.to\.eql\(\s*([^)]+?)\s*\)/g)) {
		needsJson = true
		const target = toOptionalChain(match[1])
		const expected = normalizeExpectedLiteral(match[2])
		add(`expect(${target}).toEqual(${expected});`)
	}

	for (const match of script.matchAll(/pm\.expect\(\s*typeof\s+jsonData((?:\.[A-Za-z_$][\w$]*)+)\s*\)\.to\.eql\(\s*(['"][^'"]+['"])\s*\)/g)) {
		needsJson = true
		const target = toOptionalChain(match[1])
		add(`expect(typeof ${target}).toBe(${match[2]});`)
	}

	for (const match of script.matchAll(/pm\.expect\(\s*jsonData\s*\)\.to\.have\.property\(\s*(['"][^'"]+['"])\s*\)/g)) {
		needsJson = true
		add(`expect(jsonData ?? {}).toHaveProperty(${match[1]});`)
	}

	for (const match of script.matchAll(/pm\.expect\(\s*jsonData((?:\.[A-Za-z_$][\w$]*)+)\s*\)\.to\.have\.property\(\s*(['"][^'"]+['"])\s*\)/g)) {
		needsJson = true
		const target = toOptionalChain(match[1])
		add(`expect(${target} ?? {}).toHaveProperty(${match[2]});`)
	}

	for (const _match of script.matchAll(/pm\.expect\(\s*jsonData\s*\)\.to\.be\.an\(\s*['"]object['"]\s*\)/g)) {
		needsJson = true
		add('ResponseValidator.expectObject(jsonData);')
	}

	return { needsJson, assertions }
}

export function parsePostmanAssertions(scriptText: unknown): { needsJson: boolean; assertions: string[] } {
	const script = String(scriptText ?? '')
	const conditionalBlocks: string[] = []
	let needsJson = false

	const conditionalRegex = /if\s*\(\s*pm\.response\.code\s*===\s*(\d{3})\s*\)\s*\{([\s\S]*?)\}(?:\s*else\s*\{([\s\S]*?)\})?/g

	const remainingScript = script.replace(conditionalRegex, (_full, statusCode, thenBlock, elseBlock) => {
		const thenParsed = parseAssertionLines(thenBlock)
		const elseParsed = elseBlock ? parseAssertionLines(elseBlock) : { needsJson: false, assertions: [] }

		needsJson = needsJson || thenParsed.needsJson || elseParsed.needsJson

		const filteredThen = thenParsed.assertions.filter((line) => line !== `ResponseValidator.expectStatus(response, ${statusCode});`)
		const filteredElse = elseParsed.assertions

		conditionalBlocks.push(`if (response.status() === ${statusCode}) {`)
		for (const line of filteredThen) {
			conditionalBlocks.push(`  ${line}`)
		}
		if (filteredElse.length > 0) {
			conditionalBlocks.push('} else {')
			for (const line of filteredElse) {
				conditionalBlocks.push(`  ${line}`)
			}
		}
		conditionalBlocks.push('}')

		return '\n'
	})

	const baseParsed = parseAssertionLines(remainingScript)
	needsJson = needsJson || baseParsed.needsJson

	const assertions = [...baseParsed.assertions, ...conditionalBlocks]
	if (assertions.length === 0) {
		assertions.push('ResponseValidator.expectOk(response);')
	}

	return { needsJson, assertions }
}

export function extractTemplateVariableNames(value: unknown): string[] {
	const input = String(value ?? '')
	const names: string[] = []
	const regex = /\{\{\s*([^}]+?)\s*\}\}/g

	for (const match of input.matchAll(regex)) {
		const rawName = String(match[1] ?? '').trim()
		if (!rawName) continue
		names.push(rawName)
	}

	return names
}

export function collectRequiredEnvNames(requestItems: any[]): string[] {
	const required = new Set<string>()

	for (const item of requestItems) {
		const request = item?.request ?? {}
		const assignedEnvNames = new Set(
			collectPreRequestVariableAssignments(item)
				.map((assignment) => String(assignment.envName ?? '').trim())
				.filter(Boolean),
		)

		const candidateValues = [getUrlString(request.url)]
		for (const header of getHeaders(request.header)) {
			candidateValues.push(String(header.value ?? ''))
		}

		const rawBody = getRawBody(request.body)
		if (rawBody !== null) {
			candidateValues.push(rawBody)
		}

		for (const value of candidateValues) {
			const templateText = injectCollectionPlaceholders(value)
			for (const variableName of extractTemplateVariableNames(templateText)) {
				const envName = resolveTemplateEnvName(variableName)
				if (!envName || assignedEnvNames.has(envName)) continue
				required.add(envName)
			}
		}
	}

	return Array.from(required).sort((a, b) => a.localeCompare(b))
}

export function tryParseJsonValue(rawText: unknown): AnyRecord | unknown[] | null {
	const text = String(rawText ?? '').trim()
	if (!text) return null

	try {
		const parsed = JSON.parse(text)
		if (parsed && typeof parsed === 'object') {
			return parsed as AnyRecord | unknown[]
		}
	} catch {
		return null
	}

	return null
}

export function extractCollectionVariables(collection: any): { rawKey: string; envName: string; value: string }[] {
	const variableItems = Array.isArray(collection?.variable) ? collection.variable : []
	const extracted: { rawKey: string; envName: string; value: string }[] = []
	const seenEnvNames = new Set<string>()

	for (const item of variableItems) {
		const rawKey = String(item?.key ?? '').trim()
		if (!rawKey) continue

		const envName = toTestEnvName(rawKey)
		if (!envName || seenEnvNames.has(envName)) continue

		seenEnvNames.add(envName)
		extracted.push({
			rawKey,
			envName,
			value: String(item?.value ?? ''),
		})
	}

	return extracted
}

export function indexCollectionVariables(collectionVariables: { rawKey: string; envName: string; value?: string }[]): void {
	collectionEnvNameByKey.clear()
	collectionEnvNameByLowerKey.clear()
	_ctx.collectionLiteralReplacements.length = 0

	for (const variable of collectionVariables) {
		collectionEnvNameByKey.set(variable.rawKey, variable.envName)
		collectionEnvNameByLowerKey.set(variable.rawKey.toLowerCase(), variable.envName)
		discoveredEnvVars.add(variable.envName)
	}

	const literalCandidates = collectionVariables
		.filter((variable) => String(variable.value ?? '').length > 0)
		.sort((a, b) => String(b.value ?? '').length - String(a.value ?? '').length)

	for (const variable of literalCandidates) {
		_ctx.collectionLiteralReplacements.push({
			value: String(variable.value ?? ''),
			token: `{{${variable.rawKey}}}`,
		})
	}
}

export function parseEnvKeys(envText: unknown): Set<string> {
	const keys = new Set<string>()
	const lines = String(envText ?? '').split(/\r?\n/g)

	for (const line of lines) {
		const trimmed = line.trim()
		if (!trimmed || trimmed.startsWith('#')) continue

		const match = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/)
		if (match?.[1]) {
			keys.add(match[1])
		}
	}

	return keys
}

export function parseEnvMap(envText: unknown): Map<string, string> {
	const map = new Map<string, string>()
	const lines = String(envText ?? '').split(/\r?\n/g)

	for (const line of lines) {
		const trimmed = line.trim()
		if (!trimmed || trimmed.startsWith('#')) continue

		const eqIdx = trimmed.indexOf('=')
		if (eqIdx < 1) continue

		const key = trimmed.slice(0, eqIdx).replace(/^export\s+/, '').trim()
		if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue

		map.set(key, trimmed.slice(eqIdx + 1))
	}

	return map
}

export function decodeEnvValue(rawValue: unknown): string {
	const value = String(rawValue ?? '').trim()
	if (!value) return ''

	// Double-quoted strings: use JSON.parse for proper escape sequence handling
	if (value.startsWith('"') && value.endsWith('"')) {
		try {
			return JSON.parse(value)
		} catch {
			return value.slice(1, -1)
		}
	}

	// Single-quoted strings: JSON.parse would always throw, so handle manually.
	// Unescape \' and \\ sequences that are valid in .env single-quoted values.
	if (value.startsWith("'") && value.endsWith("'")) {
		return value.slice(1, -1).replace(/\\'/g, "'").replace(/\\\\/g, '\\')
	}

	return value
}

export function isMissingOrPlaceholder(value: unknown): boolean {
	const normalized = String(value ?? '').trim().toUpperCase()
	if (!normalized) return true
	return normalized.includes('CHANGE_ME')
}

export function isKnownDummyUuid(value: unknown): boolean {
	const normalized = String(value ?? '').trim().toLowerCase()
	if (!normalized) return false
	return KNOWN_DUMMY_UUIDS.has(normalized)
}

export function isStaticFixtureValue(_rawKeyOrEnvName: unknown, value: unknown): boolean {
	if (isMissingOrPlaceholder(value)) return true

	return isKnownDummyUuid(value)
}
