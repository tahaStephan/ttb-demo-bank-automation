import * as fs from 'node:fs'
import * as path from 'node:path'

import { generationSettings } from './config'
import { resetContext } from './context'
import { discoveredEnvVars } from './context'

import {
	extractCollectionVariables,
	indexCollectionVariables,
	toImportSpecifier,
	parseEnvMap,
	decodeEnvValue,
	isStaticFixtureValue,
} from './parser'

import { writeApiTestHelpers } from './faker'

import { parseSwaggerConstraints } from './swagger'

import {
	isFolder,
	isRequestNode,
	buildSpecFileContent,
	injectDynamicStatusAsserts,
} from './generator-blocks'

import {
	fail,
	toPosixPath,
	parseCliArgs,
	normalizeTestDirForConfig,
	syncPlaywrightConfig,
	ensureTsConfig,
	ensurePackageJson,
	syncCollectionVariablesToEnv,
	writeSpecFile,
	processFolder,
	maybeBootstrapAdminAuth,
} from './cli'

;(async () => {
	resetContext()

	const cliOptions = parseCliArgs(process.argv.slice(2))
	generationSettings.runtimeStatusMode = cliOptions.runtimeStatusMode
	generationSettings.adminIdRefresh = cliOptions.adminIdRefresh

	const inputArg = cliOptions.inputFile
	const swaggerArg = String(cliOptions.swaggerPath ?? '').trim()

	const inputPath = path.resolve(process.cwd(), inputArg)
	if (!fs.existsSync(inputPath)) {
		fail(`Girdi dosyasi bulunamadi: ${inputPath}`)
	}

	let collection: any
	try {
		const raw = fs.readFileSync(inputPath, 'utf8')
		let parsed: any = JSON.parse(raw)

		if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].request && parsed[0].response) {
			console.log(`[BILGI] Harvester JSON formati tespit edildi. ${parsed.length} log kaydi otomatik olarak Postman formatina cevriliyor...`)

			collection = {
				info: { name: 'Generated from Harvester Logs' },
				item: parsed.map((entry: any) => {
					const method = entry.request.method
					const rawUrl = entry.request.normalizedUrl || entry.request.url
					let urlPath: string[] = []
					try {
						const urlObj = new URL(rawUrl.replace('{{BASE_URL}}', 'http://localhost'))
						urlPath = urlObj.pathname.split('/').filter(Boolean)
					} catch {
						urlPath = rawUrl.replace('{{BASE_URL}}', '').split('?')[0].split('/').filter(Boolean)
					}

					const statusCode = entry.response.status
					let scenarioLabel = 'Success'
					if (statusCode === 401) scenarioLabel = 'Auth Failure'
					else if (statusCode === 403) scenarioLabel = 'Forbidden'
					else if (statusCode === 404) scenarioLabel = 'Not Found'
					else if (statusCode === 400) scenarioLabel = 'Bad Request'
					else if (statusCode >= 500) scenarioLabel = 'Server Error'

					return {
						name: `${method} /${urlPath.join('/')} [${scenarioLabel}]`,
						request: {
							method,
							url: { raw: rawUrl, host: ['{{BASE_URL}}'], path: urlPath },
							header: Object.entries(entry.request.headers || {}).map(([k, v]) => ({ key: k, value: v })),
							body: entry.request.body
								? { mode: 'raw', raw: entry.request.body, options: { raw: { language: 'json' } } }
								: undefined,
						},
						response: [
							{
								code: statusCode,
								status: entry.response.statusText || String(statusCode),
								header: Object.entries(entry.response.headers || {}).map(([k, v]) => ({ key: k, value: v })),
								body: entry.response.body,
							},
						],
						event: [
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
						],
					}
				}),
			}
		} else {
			collection = parsed
		}
	} catch (error) {
		fail(`JSON dosyasi okunamadi veya ayristirilamadi: ${error instanceof Error ? error.message : String(error)}`)
	}

	if (!collection || !Array.isArray(collection.item)) {
		fail('Gecersiz Postman koleksiyonu: ust seviyede "item" dizisi bulunamadi')
	}

	collection.item.forEach(injectDynamicStatusAsserts)

	if (swaggerArg) {
		const swaggerPath = path.resolve(process.cwd(), swaggerArg)
		if (!fs.existsSync(swaggerPath)) {
			fail(`Swagger dosyasi bulunamadi: ${swaggerPath}`)
		}

		let swaggerData: unknown = null
		try {
			swaggerData = JSON.parse(fs.readFileSync(swaggerPath, 'utf8'))
		} catch (error) {
			fail(`Swagger/OpenAPI JSON dosyasi okunamadi veya ayristirilamadi: ${error instanceof Error ? error.message : String(error)}`)
		}

		// [BUG-FIX] parseSwaggerConstraints dahili olarak global swaggerConstraintsLookup'ı
		// dolduruyor ama bu dışarıdan görünmüyordu. Artık dönen referansı import edip
		// doğrulama yapıyoruz — eğer global Map boş kalırsa kullanıcı uyarılır.
		const { constraintsLookup, responseStatusLookup } = parseSwaggerConstraints(swaggerData)
		if (constraintsLookup.size === 0) {
			console.warn('[UYARI] Swagger dosyasi parse edildi ancak hicbir endpoint kisiti bulunamadi. Dosya formati kontrol edin (OpenAPI 3.x bekleniyor).')
		} else {
			console.log(`[BILGI] Swagger kisitlari yuklendi: ${constraintsLookup.size} endpoint, ${responseStatusLookup.size} status mapping bulundu`)
		}
	}

	const collectionVariables = extractCollectionVariables(collection)
	indexCollectionVariables(collectionVariables)
	syncCollectionVariablesToEnv(collectionVariables, process.cwd())

	const outputRoot = path.resolve(process.cwd(), cliOptions.outDir)
	fs.mkdirSync(outputRoot, { recursive: true })

	const rawTestDirForConfig = normalizeTestDirForConfig(process.cwd(), outputRoot, cliOptions.outDir)
	const outputRootRelative = toPosixPath(path.relative(process.cwd(), outputRoot))
	const parentOfOutput = outputRootRelative.includes('/')
		? './' + outputRootRelative.split('/').slice(0, -1).join('/')
		: rawTestDirForConfig
	const testDirForConfig = parentOfOutput

	const playwrightConfigSync = syncPlaywrightConfig(process.cwd(), testDirForConfig)
	const tsConfigSync = ensureTsConfig(process.cwd(), outputRoot)
	const packageJsonSync = ensurePackageJson(process.cwd(), testDirForConfig)
	const helperFilePath = writeApiTestHelpers(outputRoot)

	console.log(`[BILGI] playwright.config.ts ${playwrightConfigSync.action}: testDir=${testDirForConfig}`)
	console.log(`[BILGI] tsconfig.json ${tsConfigSync.action}`)
	console.log(`[BILGI] package.json ${packageJsonSync.action}`)
	console.log(`[BILGI] Yardimci dosya uretildi: ${path.relative(process.cwd(), helperFilePath)}`)

	const writtenFiles: string[] = []

	const rootRequests: any[] = []
	for (const topLevelItem of collection.item) {
		if (isFolder(topLevelItem)) {
			processFolder(topLevelItem, [], [], outputRoot, helperFilePath, writtenFiles)
			continue
		}
		if (isRequestNode(topLevelItem)) {
			rootRequests.push(topLevelItem)
		}
	}

	if (rootRequests.length > 0) {
		const rootSpecPath = path.join(outputRoot, 'root.spec.ts')
		const helperImportPath = toImportSpecifier(rootSpecPath, helperFilePath)
		const rootContent = buildSpecFileContent('root', rootRequests, ['root'], helperImportPath)
		writeSpecFile(rootSpecPath, rootContent, writtenFiles)
	}

	console.log(`[BILGI] ${writtenFiles.length} adet spec dosyasi ${outputRoot} altinda uretildi`)
	for (const filePath of writtenFiles) {
		console.log(`- ${path.relative(process.cwd(), filePath)}`)
	}

	await maybeBootstrapAdminAuth({ collection, collectionVariables, projectRoot: process.cwd(), cliOptions })

	if (discoveredEnvVars.size > 0) {
		console.log('\n🚀 [BILGI] Ghost Engine icin .env Yapilandirmasi Gerekiyor:')
		console.log('Testlerin sorunsuz kosmasi icin su degiskenlerin .env dosyanizda tanimli oldugundan emin olun:')
		const sortedVars = Array.from(discoveredEnvVars).sort((a, b) => a.localeCompare(b))
		for (const envName of sortedVars) {
			console.log(`  [ ] ${envName}`)
		}
		console.log('\n💡 Ipucu: Eksik degiskenleri .env dosyasina ekleyip gecerli degerler atayarak test verilerini kisisellestirebilirsiniz.')
	}

	console.log(`\n✅ [BASARILI] Postman JSON icinden ${collectionVariables.length} adet degisken okundu ve test kodlarina entegre edildi.`)

	const envPath = path.resolve(process.cwd(), '.env')
	const envTextAfterBootstrap = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : ''
	const envMapAfterBootstrap = parseEnvMap(envTextAfterBootstrap)

	const appendedVars: string[] = []
	for (const envName of Array.from(discoveredEnvVars)) {
		if (!envMapAfterBootstrap.has(envName)) {
			appendedVars.push(`${envName}=CHANGE_ME`)
			envMapAfterBootstrap.set(envName, 'CHANGE_ME')
		}
	}
	if (appendedVars.length > 0) {
		const prefix = envTextAfterBootstrap && !envTextAfterBootstrap.endsWith('\n') ? '\n' : ''
		fs.appendFileSync(envPath, prefix + appendedVars.join('\n') + '\n', 'utf8')
		console.log(`\n[BILGI] Eksik degiskenler otomatik olarak .env dosyaniza eklendi (lutfen CHANGE_ME degerlerini guncelleyin).`)
	}

	const allChangeMeVariables = new Set([
		...collectionVariables.map(v => v.envName),
		...Array.from(discoveredEnvVars)
	])

	const missingOrChangeMe = Array.from(allChangeMeVariables).filter((envName) => {
		const val = decodeEnvValue(envMapAfterBootstrap.get(envName) ?? '')
		return isStaticFixtureValue(envName, val) || !val
	})

	if (missingOrChangeMe.length > 0) {
		console.log(`\n[UYARI] Lutfen .env dosyasindaki su degiskenleri gecerli bilgilerinizle guncelleyin: \n- ${missingOrChangeMe.join('\n- ')}`)
	}
})().catch((error) => {
	fail(error instanceof Error ? error.message : String(error))
})
