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
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const config_1 = require("./config");
const context_1 = require("./context");
const context_2 = require("./context");
const parser_1 = require("./parser");
const faker_1 = require("./faker");
const swagger_1 = require("./swagger");
const generator_blocks_1 = require("./generator-blocks");
const cli_1 = require("./cli");
(async () => {
    (0, context_1.resetContext)();
    const cliOptions = (0, cli_1.parseCliArgs)(process.argv.slice(2));
    config_1.generationSettings.runtimeStatusMode = cliOptions.runtimeStatusMode;
    config_1.generationSettings.adminIdRefresh = cliOptions.adminIdRefresh;
    const inputArg = cliOptions.inputFile;
    const swaggerArg = String(cliOptions.swaggerPath ?? '').trim();
    const inputPath = path.resolve(process.cwd(), inputArg);
    if (!fs.existsSync(inputPath)) {
        (0, cli_1.fail)(`Girdi dosyasi bulunamadi: ${inputPath}`);
    }
    let collection;
    try {
        const raw = fs.readFileSync(inputPath, 'utf8');
        let parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].request && parsed[0].response) {
            console.log(`[BILGI] Harvester JSON formati tespit edildi. ${parsed.length} log kaydi otomatik olarak Postman formatina cevriliyor...`);
            collection = {
                info: { name: 'Generated from Harvester Logs' },
                item: parsed.map((entry) => {
                    const method = entry.request.method;
                    const rawUrl = entry.request.normalizedUrl || entry.request.url;
                    let urlPath = [];
                    try {
                        const urlObj = new URL(rawUrl.replace('{{BASE_URL}}', 'http://localhost'));
                        urlPath = urlObj.pathname.split('/').filter(Boolean);
                    }
                    catch {
                        urlPath = rawUrl.replace('{{BASE_URL}}', '').split('?')[0].split('/').filter(Boolean);
                    }
                    const statusCode = entry.response.status;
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
                    };
                }),
            };
        }
        else {
            collection = parsed;
        }
    }
    catch (error) {
        (0, cli_1.fail)(`JSON dosyasi okunamadi veya ayristirilamadi: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (!collection || !Array.isArray(collection.item)) {
        (0, cli_1.fail)('Gecersiz Postman koleksiyonu: ust seviyede "item" dizisi bulunamadi');
    }
    collection.item.forEach(generator_blocks_1.injectDynamicStatusAsserts);
    if (swaggerArg) {
        const swaggerPath = path.resolve(process.cwd(), swaggerArg);
        if (!fs.existsSync(swaggerPath)) {
            (0, cli_1.fail)(`Swagger dosyasi bulunamadi: ${swaggerPath}`);
        }
        let swaggerData = null;
        try {
            swaggerData = JSON.parse(fs.readFileSync(swaggerPath, 'utf8'));
        }
        catch (error) {
            (0, cli_1.fail)(`Swagger/OpenAPI JSON dosyasi okunamadi veya ayristirilamadi: ${error instanceof Error ? error.message : String(error)}`);
        }
        // [BUG-FIX] parseSwaggerConstraints dahili olarak global swaggerConstraintsLookup'ı
        // dolduruyor ama bu dışarıdan görünmüyordu. Artık dönen referansı import edip
        // doğrulama yapıyoruz — eğer global Map boş kalırsa kullanıcı uyarılır.
        const { constraintsLookup, responseStatusLookup } = (0, swagger_1.parseSwaggerConstraints)(swaggerData);
        if (constraintsLookup.size === 0) {
            console.warn('[UYARI] Swagger dosyasi parse edildi ancak hicbir endpoint kisiti bulunamadi. Dosya formati kontrol edin (OpenAPI 3.x bekleniyor).');
        }
        else {
            console.log(`[BILGI] Swagger kisitlari yuklendi: ${constraintsLookup.size} endpoint, ${responseStatusLookup.size} status mapping bulundu`);
        }
    }
    const collectionVariables = (0, parser_1.extractCollectionVariables)(collection);
    (0, parser_1.indexCollectionVariables)(collectionVariables);
    (0, cli_1.syncCollectionVariablesToEnv)(collectionVariables, process.cwd());
    const outputRoot = path.resolve(process.cwd(), cliOptions.outDir);
    fs.mkdirSync(outputRoot, { recursive: true });
    const rawTestDirForConfig = (0, cli_1.normalizeTestDirForConfig)(process.cwd(), outputRoot, cliOptions.outDir);
    const outputRootRelative = (0, cli_1.toPosixPath)(path.relative(process.cwd(), outputRoot));
    const parentOfOutput = outputRootRelative.includes('/')
        ? './' + outputRootRelative.split('/').slice(0, -1).join('/')
        : rawTestDirForConfig;
    const testDirForConfig = parentOfOutput;
    const playwrightConfigSync = (0, cli_1.syncPlaywrightConfig)(process.cwd(), testDirForConfig);
    const tsConfigSync = (0, cli_1.ensureTsConfig)(process.cwd(), outputRoot);
    const packageJsonSync = (0, cli_1.ensurePackageJson)(process.cwd(), testDirForConfig);
    const helperFilePath = (0, faker_1.writeApiTestHelpers)(outputRoot);
    console.log(`[BILGI] playwright.config.ts ${playwrightConfigSync.action}: testDir=${testDirForConfig}`);
    console.log(`[BILGI] tsconfig.json ${tsConfigSync.action}`);
    console.log(`[BILGI] package.json ${packageJsonSync.action}`);
    console.log(`[BILGI] Yardimci dosya uretildi: ${path.relative(process.cwd(), helperFilePath)}`);
    const writtenFiles = [];
    const rootRequests = [];
    for (const topLevelItem of collection.item) {
        if ((0, generator_blocks_1.isFolder)(topLevelItem)) {
            (0, cli_1.processFolder)(topLevelItem, [], [], outputRoot, helperFilePath, writtenFiles);
            continue;
        }
        if ((0, generator_blocks_1.isRequestNode)(topLevelItem)) {
            rootRequests.push(topLevelItem);
        }
    }
    if (rootRequests.length > 0) {
        const rootSpecPath = path.join(outputRoot, 'root.spec.ts');
        const helperImportPath = (0, parser_1.toImportSpecifier)(rootSpecPath, helperFilePath);
        const rootContent = (0, generator_blocks_1.buildSpecFileContent)('root', rootRequests, ['root'], helperImportPath);
        (0, cli_1.writeSpecFile)(rootSpecPath, rootContent, writtenFiles);
    }
    console.log(`[BILGI] ${writtenFiles.length} adet spec dosyasi ${outputRoot} altinda uretildi`);
    for (const filePath of writtenFiles) {
        console.log(`- ${path.relative(process.cwd(), filePath)}`);
    }
    await (0, cli_1.maybeBootstrapAdminAuth)({ collection, collectionVariables, projectRoot: process.cwd(), cliOptions });
    if (context_2.discoveredEnvVars.size > 0) {
        console.log('\n🚀 [BILGI] Ghost Engine icin .env Yapilandirmasi Gerekiyor:');
        console.log('Testlerin sorunsuz kosmasi icin su degiskenlerin .env dosyanizda tanimli oldugundan emin olun:');
        const sortedVars = Array.from(context_2.discoveredEnvVars).sort((a, b) => a.localeCompare(b));
        for (const envName of sortedVars) {
            console.log(`  [ ] ${envName}`);
        }
        console.log('\n💡 Ipucu: Eksik degiskenleri .env dosyasina ekleyip gecerli degerler atayarak test verilerini kisisellestirebilirsiniz.');
    }
    console.log(`\n✅ [BASARILI] Postman JSON icinden ${collectionVariables.length} adet degisken okundu ve test kodlarina entegre edildi.`);
    const envPath = path.resolve(process.cwd(), '.env');
    const envTextAfterBootstrap = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    const envMapAfterBootstrap = (0, parser_1.parseEnvMap)(envTextAfterBootstrap);
    const appendedVars = [];
    for (const envName of Array.from(context_2.discoveredEnvVars)) {
        if (!envMapAfterBootstrap.has(envName)) {
            appendedVars.push(`${envName}=CHANGE_ME`);
            envMapAfterBootstrap.set(envName, 'CHANGE_ME');
        }
    }
    if (appendedVars.length > 0) {
        const prefix = envTextAfterBootstrap && !envTextAfterBootstrap.endsWith('\n') ? '\n' : '';
        fs.appendFileSync(envPath, prefix + appendedVars.join('\n') + '\n', 'utf8');
        console.log(`\n[BILGI] Eksik degiskenler otomatik olarak .env dosyaniza eklendi (lutfen CHANGE_ME degerlerini guncelleyin).`);
    }
    const allChangeMeVariables = new Set([
        ...collectionVariables.map(v => v.envName),
        ...Array.from(context_2.discoveredEnvVars)
    ]);
    const missingOrChangeMe = Array.from(allChangeMeVariables).filter((envName) => {
        const val = (0, parser_1.decodeEnvValue)(envMapAfterBootstrap.get(envName) ?? '');
        return (0, parser_1.isStaticFixtureValue)(envName, val) || !val;
    });
    if (missingOrChangeMe.length > 0) {
        console.log(`\n[UYARI] Lutfen .env dosyasindaki su degiskenleri gecerli bilgilerinizle guncelleyin: \n- ${missingOrChangeMe.join('\n- ')}`);
    }
})().catch((error) => {
    (0, cli_1.fail)(error instanceof Error ? error.message : String(error));
});
