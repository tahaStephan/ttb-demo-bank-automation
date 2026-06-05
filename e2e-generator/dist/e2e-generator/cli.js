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
exports.fail = fail;
exports.toPosixPath = toPosixPath;
exports.getScriptInvocation = getScriptInvocation;
exports.printHelp = printHelp;
exports.parseCliArgs = parseCliArgs;
exports.normalizeTestDirForConfig = normalizeTestDirForConfig;
exports.syncPlaywrightConfig = syncPlaywrightConfig;
exports.ensureTsConfig = ensureTsConfig;
exports.ensurePackageJson = ensurePackageJson;
exports.detectCredentialShape = detectCredentialShape;
exports.findCollectionVariableByPattern = findCollectionVariableByPattern;
exports.findEnvValueByPattern = findEnvValueByPattern;
exports.maybeBootstrapAdminAuth = maybeBootstrapAdminAuth;
exports.warnIfEnvNotGitIgnored = warnIfEnvNotGitIgnored;
exports.escapeRegex = escapeRegex;
exports.upsertEnvValues = upsertEnvValues;
exports.normalizeYesNoInput = normalizeYesNoInput;
exports.askLine = askLine;
exports.askPassword = askPassword;
exports.formatEnvValue = formatEnvValue;
exports.syncCollectionVariablesToEnv = syncCollectionVariablesToEnv;
exports.writeSpecFile = writeSpecFile;
exports.processFolder = processFolder;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const readline = __importStar(require("node:readline/promises"));
const node_child_process_1 = require("node:child_process");
const parser_1 = require("./parser");
const generator_blocks_1 = require("./generator-blocks");
function fail(message) {
    console.error(`[HATA] ${message}`);
    process.exit(1);
}
function toPosixPath(value) {
    return String(value ?? '').replace(/\\/g, '/');
}
function getScriptInvocation() {
    const scriptArg = process.argv[1];
    if (!scriptArg) {
        return 'node generate-tests.js';
    }
    const absoluteScriptPath = path.resolve(scriptArg);
    const relativeScriptPath = path.relative(process.cwd(), absoluteScriptPath);
    const normalizedScriptPath = toPosixPath(relativeScriptPath || path.basename(absoluteScriptPath));
    return `node ${normalizedScriptPath}`;
}
function printHelp() {
    console.log(`Kullanim: ${getScriptInvocation()} <postman_collection.json> [secenekler]`);
    console.log('');
    console.log('Secenekler:');
    console.log('  --out-dir <klasor>     Uretilen testlerin cikti klasoru (varsayilan: ./tests)');
    console.log('  --swagger <dosya>      Swagger/OpenAPI JSON dosya yolu (istege bagli)');
    console.log('  --runtime-status-mode <strict|adaptive>');
    console.log('                          Otomatik uretilen negatif testler icin durum profili (varsayilan: adaptive)');
    console.log('  --auth-bootstrap       Istege bagli etkilesimli auth bootstrapi etkinlestirir (varsayilan: kapali)');
    console.log('  --no-auth-bootstrap    Auth bootstrapi acikca devre disi birakir');
    console.log('  --admin-id-refresh     Uretilen testlerde test oncesi reservation id yenileme hookunu etkinlestirir (varsayilan)');
    console.log('  --no-admin-id-refresh  Uretilen testlerde test oncesi reservation id yenileme hookunu devre disi birakir');
    console.log('  --help                 Bu yardim ekranini gosterir');
}
function parseCliArgs(argv) {
    const options = {
        inputFile: '',
        outDir: './tests',
        swaggerPath: '',
        authBootstrapMode: 'never',
        runtimeStatusMode: 'adaptive',
        adminIdRefresh: true,
    };
    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        if (arg === undefined)
            continue;
        if (arg === '--help' || arg === '-h') {
            printHelp();
            process.exit(0);
        }
        if (arg === '--auth-bootstrap') {
            options.authBootstrapMode = 'always';
            continue;
        }
        if (arg === '--no-auth-bootstrap') {
            options.authBootstrapMode = 'never';
            continue;
        }
        if (arg === '--admin-id-refresh') {
            options.adminIdRefresh = true;
            continue;
        }
        if (arg === '--no-admin-id-refresh') {
            options.adminIdRefresh = false;
            continue;
        }
        if (arg === '--runtime-status-mode') {
            const value = String(argv[i + 1] ?? '').trim().toLowerCase();
            if (!value) {
                fail('--runtime-status-mode parametresi bir deger gerektirir.');
            }
            if (!['strict', 'adaptive'].includes(value)) {
                fail('--runtime-status-mode yalnizca strict veya adaptive olabilir.');
            }
            options.runtimeStatusMode = value;
            i += 1;
            continue;
        }
        if (arg.startsWith('--runtime-status-mode=')) {
            const value = arg.slice('--runtime-status-mode='.length).trim().toLowerCase();
            if (!value) {
                fail('--runtime-status-mode= parametresi bir deger gerektirir.');
            }
            if (!['strict', 'adaptive'].includes(value)) {
                fail('--runtime-status-mode yalnizca strict veya adaptive olabilir.');
            }
            options.runtimeStatusMode = value;
            continue;
        }
        if (arg === '--out-dir') {
            const value = argv[i + 1];
            if (!value) {
                fail('--out-dir parametresi bir deger gerektirir.');
            }
            options.outDir = String(value).trim();
            i += 1;
            continue;
        }
        if (arg === '--swagger') {
            const value = argv[i + 1];
            if (!value) {
                fail('--swagger parametresi bir dosya yolu gerektirir.');
            }
            options.swaggerPath = String(value).trim();
            i += 1;
            continue;
        }
        if (arg.startsWith('--out-dir=')) {
            options.outDir = arg.slice('--out-dir='.length).trim();
            if (!options.outDir) {
                fail('--out-dir= parametresi bir deger gerektirir.');
            }
            continue;
        }
        if (arg.startsWith('--swagger=')) {
            options.swaggerPath = arg.slice('--swagger='.length).trim();
            if (!options.swaggerPath) {
                fail('--swagger= parametresi bir dosya yolu gerektirir.');
            }
            continue;
        }
        if (arg.startsWith('--')) {
            fail(`Bilinmeyen arguman: ${arg}`);
        }
        if (!options.inputFile) {
            options.inputFile = arg;
            continue;
        }
        fail(`Beklenmeyen ek arguman: ${arg}`);
    }
    if (!options.inputFile) {
        fail(`Girdi dosyasi eksik. Kullanim: ${getScriptInvocation()} <postman_collection.json>`);
    }
    return options;
}
function normalizeTestDirForConfig(projectRoot, outputRoot, outDirArg) {
    const rawOutDir = String(outDirArg ?? '').trim();
    if (rawOutDir) {
        if (path.isAbsolute(rawOutDir)) {
            const relative = path.relative(projectRoot, outputRoot);
            const normalizedRelative = toPosixPath(relative || '.');
            if (!normalizedRelative.startsWith('..') && normalizedRelative !== '') {
                if (normalizedRelative === '.')
                    return '.';
                return normalizedRelative.startsWith('.') ? normalizedRelative : `./${normalizedRelative}`;
            }
            return toPosixPath(outputRoot);
        }
        const normalizedRaw = toPosixPath(rawOutDir);
        if (normalizedRaw === '.')
            return '.';
        if (normalizedRaw.startsWith('./') || normalizedRaw.startsWith('../'))
            return normalizedRaw;
        return `./${normalizedRaw}`;
    }
    const fallbackRelative = toPosixPath(path.relative(projectRoot, outputRoot) || '.');
    if (fallbackRelative === '.')
        return '.';
    return fallbackRelative.startsWith('.') ? fallbackRelative : `./${fallbackRelative}`;
}
function syncPlaywrightConfig(projectRoot, testDirValue) {
    const configPath = path.resolve(projectRoot, 'playwright.config.ts');
    const escapedTestDir = String(testDirValue ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r?\n/g, '')
        .replace(/[\x00-\x1f\x7f]/g, '');
    const testDirLine = `  testDir: '${escapedTestDir}',`;
    if (!fs.existsSync(configPath)) {
        const template = [
            "import { defineConfig, devices } from '@playwright/test';",
            "import dotenv from 'dotenv';",
            '',
            'dotenv.config();',
            '',
            'export default defineConfig({',
            testDirLine,
            '  fullyParallel: true,',
            '  forbidOnly: !!process.env.CI,',
            '  retries: process.env.CI ? 2 : 0,',
            '  workers: process.env.CI ? 1 : undefined,',
            '  reporter: process.env.CI',
            "    ? [['github'], ['list'], ['html', { open: 'never' }]]",
            "    : [['list'], ['html', { open: 'never' }]],",
            '  use: {',
            "    trace: 'on-first-retry',",
            '  },',
            '  projects: [',
            '    {',
            `      name: '${process.env.PW_PROJECT_NAME || 'chromium'}',`,
            `      use: { ...devices['${process.env.PW_DEVICE_NAME || 'Desktop Chrome'}'] },`,
            '    },',
            '  ],',
            '});',
            '',
        ].join('\n');
        fs.writeFileSync(configPath, template, 'utf8');
        return { configPath, action: 'created' };
    }
    const current = fs.readFileSync(configPath, 'utf8');
    const testDirPattern = /^(\s*)testDir\s*:\s*['"`].*?['"`]\s*,?\s*$/m;
    if (testDirPattern.test(current)) {
        const next = current.replace(testDirPattern, (_line, indent) => `${indent || '  '}testDir: '${escapedTestDir}',`);
        if (next !== current) {
            const backupPath = `${configPath}.bak`;
            fs.writeFileSync(backupPath, current, 'utf8');
            fs.writeFileSync(configPath, next, 'utf8');
            try {
                fs.unlinkSync(backupPath);
            }
            catch (error) {
                if (error?.code !== 'ENOENT') {
                    console.warn(`[UYARI] Gecici yedek dosyasi temizlenemedi: ${backupPath}`);
                }
            }
            return { configPath, action: 'updated' };
        }
        return { configPath, action: 'unchanged' };
    }
    const defineConfigPattern = /export\s+default\s+defineConfig\(\s*\{/;
    if (defineConfigPattern.test(current)) {
        const backupPath = `${configPath}.bak`;
        fs.writeFileSync(backupPath, current, 'utf8');
        const next = current.replace(defineConfigPattern, (match) => `${match}\n${testDirLine}`);
        fs.writeFileSync(configPath, next, 'utf8');
        try {
            fs.unlinkSync(backupPath);
        }
        catch (error) {
            if (error?.code !== 'ENOENT') {
                console.warn(`[UYARI] Gecici yedek dosyasi temizlenemedi: ${backupPath}`);
            }
        }
        return { configPath, action: 'updated' };
    }
    fail('playwright.config.ts bulundu ama defineConfig kalibi tespit edilemedi; testDir senkronize edilemedi.');
}
function ensureTsConfig(projectRoot, outputRoot) {
    const tsConfigPath = path.resolve(projectRoot, 'tsconfig.json');
    if (fs.existsSync(tsConfigPath)) {
        return { tsConfigPath, action: 'unchanged' };
    }
    const relativeOutput = toPosixPath(path.relative(projectRoot, outputRoot) || '.');
    const helperAliasTarget = relativeOutput === '.' ? 'helpers/*' : `${relativeOutput}/helpers/*`;
    const testsAliasTarget = relativeOutput === '.' ? '*' : `${relativeOutput}/*`;
    const includeTests = relativeOutput === '.' ? '**/*.ts' : `${relativeOutput}/**/*.ts`;
    const template = {
        compilerOptions: {
            target: 'ES2022',
            module: 'commonjs',
            moduleResolution: 'node',
            lib: ['ES2022', 'DOM'],
            strict: true,
            skipLibCheck: true,
            esModuleInterop: true,
            resolveJsonModule: true,
            noEmit: true,
            types: ['node', '@playwright/test'],
            baseUrl: '.',
            paths: {
                '@helpers/*': [helperAliasTarget],
                '@tests/*': [testsAliasTarget],
            },
        },
        include: [includeTests, 'playwright.config.ts'],
    };
    fs.writeFileSync(tsConfigPath, `${JSON.stringify(template, null, 2)}\n`, 'utf8');
    return { tsConfigPath, action: 'created' };
}
function ensurePackageJson(projectRoot, testDirValue) {
    const packageJsonPath = path.resolve(projectRoot, 'package.json');
    if (fs.existsSync(packageJsonPath)) {
        return { packageJsonPath, action: 'unchanged' };
    }
    const normalizedTestDir = toPosixPath(String(testDirValue ?? '').trim() || './tests');
    const testGeneratedScript = normalizedTestDir === '.'
        ? 'playwright test'
        : `playwright test ${normalizedTestDir}`;
    const template = {
        name: 'playwright-api-tests',
        private: true,
        version: '1.0.0',
        scripts: {
            test: 'playwright test',
            'test:ui': 'playwright test --ui',
            'test:headed': 'playwright test --headed',
            'test:ci': 'playwright test --reporter=list,github',
            'test:generated': testGeneratedScript,
            'generate:tests': `node ${toPosixPath(path.relative(process.cwd(), process.argv[1] || 'generate-tests.js'))} <postman_collection.json> --out-dir ${normalizedTestDir} --runtime-status-mode adaptive`,
        },
        devDependencies: {
            '@faker-js/faker': process.env.PEER_DEP_FAKER || '^9.0.3',
            '@playwright/test': process.env.PEER_DEP_PLAYWRIGHT || '^1.54.0',
            dotenv: process.env.PEER_DEP_DOTENV || '^16.4.5',
            typescript: process.env.PEER_DEP_TS || '^5.6.3',
            zod: process.env.PEER_DEP_ZOD || '^4.3.6',
        },
    };
    fs.writeFileSync(packageJsonPath, `${JSON.stringify(template, null, 2)}\n`, 'utf8');
    return { packageJsonPath, action: 'created' };
}
function detectCredentialShape(collection, collectionVariables) {
    const requests = (0, generator_blocks_1.collectRequestNodes)(collection?.item ?? []);
    for (const node of requests) {
        const rawBody = (0, parser_1.getRawBody)(node?.request?.body);
        if (!rawBody)
            continue;
        const parsedBody = (0, generator_blocks_1.tryParseRawJson)(rawBody);
        if (!parsedBody)
            continue;
        const bodyKeys = Object.keys(parsedBody);
        if (bodyKeys.length === 0)
            continue;
        const passwordKey = bodyKeys.find((key) => /(password|pass|pwd|sifre|şifre)/i.test(key));
        if (!passwordKey)
            continue;
        const emailKey = bodyKeys.find((key) => /email/i.test(key));
        if (emailKey) {
            return { identifierMode: 'email', identifierKey: emailKey, passwordKey };
        }
        const usernameKey = bodyKeys.find((key) => /(username|user_name|userName|user|login)/i.test(key));
        if (usernameKey) {
            return { identifierMode: 'username', identifierKey: usernameKey, passwordKey };
        }
        const fallbackIdentifierKey = bodyKeys.find((key) => key !== passwordKey);
        if (fallbackIdentifierKey) {
            return { identifierMode: 'identifier', identifierKey: fallbackIdentifierKey, passwordKey };
        }
    }
    const rawKeys = collectionVariables.map((item) => String(item.rawKey ?? '').toLowerCase());
    if (rawKeys.some((key) => key.includes('email'))) {
        return { identifierMode: 'email', identifierKey: 'email', passwordKey: 'password' };
    }
    if (rawKeys.some((key) => key.includes('username') || key === 'user' || key.includes('login'))) {
        return { identifierMode: 'username', identifierKey: 'username', passwordKey: 'password' };
    }
    return { identifierMode: 'identifier', identifierKey: 'emailOrUsername', passwordKey: 'password' };
}
function findCollectionVariableByPattern(collectionVariables, pattern) {
    for (const variable of collectionVariables) {
        const rawKey = String(variable.rawKey ?? '').trim();
        const envName = String(variable.envName ?? '').trim();
        if (pattern.test(rawKey) || pattern.test(envName)) {
            return variable;
        }
    }
    return null;
}
function findEnvValueByPattern(envMap, pattern) {
    for (const [key, rawValue] of envMap.entries()) {
        if (!pattern.test(key))
            continue;
        const decoded = (0, parser_1.decodeEnvValue)(rawValue);
        if (!decoded)
            continue;
        return decoded;
    }
    return '';
}
async function maybeBootstrapAdminAuth(options) {
    const { collection, collectionVariables, projectRoot, cliOptions } = options;
    if (cliOptions.authBootstrapMode !== 'always') {
        return;
    }
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
        console.log('[UYARI] Etkilesimli terminal bulunamadi, auth bootstrap atlandi.');
        return;
    }
    const envPath = path.resolve(projectRoot, '.env');
    const envText = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    const envMap = (0, parser_1.parseEnvMap)(envText);
    const credentialShape = detectCredentialShape(collection, collectionVariables);
    const tokenVariable = findCollectionVariableByPattern(collectionVariables, /(token|jwt|bearer)/i);
    const resourceIdVariable = findCollectionVariableByPattern(collectionVariables, /id$/i);
    const baseUrlVariable = findCollectionVariableByPattern(collectionVariables, /(base|api).*url|url.*(base|api)/i);
    const loginPathVariable = findCollectionVariableByPattern(collectionVariables, /(login|signin|auth).*path|path.*(login|signin|auth)/i);
    const tokenEnvKey = tokenVariable?.envName || 'TEST_AUTH_TOKEN';
    const resourceIdEnvKey = resourceIdVariable?.envName || 'TEST_RESOURCE_ID';
    const identifierEnvKey = (0, parser_1.toTestEnvName)(credentialShape.identifierKey) || 'TEST_AUTH_IDENTIFIER';
    const passwordEnvKey = (0, parser_1.toTestEnvName)(credentialShape.passwordKey) || 'TEST_AUTH_PASSWORD';
    const loginPathEnvKey = loginPathVariable?.envName || 'TEST_AUTH_LOGIN_PATH';
    const rawToken = envMap.get(tokenEnvKey);
    const existingToken = rawToken
        ? (0, parser_1.decodeEnvValue)(rawToken)
        : (findEnvValueByPattern(envMap, /(TOKEN|JWT|BEARER)/i) ?? '');
    const rawResourceId = envMap.get(resourceIdEnvKey);
    const existingResourceId = rawResourceId
        ? (0, parser_1.decodeEnvValue)(rawResourceId)
        : (findEnvValueByPattern(envMap, /(^|_)ID$/i) ?? '');
    const identifierLabel = `Auth identifier (${credentialShape.identifierKey})`;
    const passwordLabel = `Auth password (${credentialShape.passwordKey})`;
    const rawIdentifier = envMap.get(identifierEnvKey);
    const existingIdentifier = rawIdentifier
        ? (0, parser_1.decodeEnvValue)(rawIdentifier)
        : (findEnvValueByPattern(envMap, /(EMAIL|USERNAME|IDENTIFIER|LOGIN)/i) ?? '');
    const rawPassword = envMap.get(passwordEnvKey);
    const existingPassword = rawPassword
        ? (0, parser_1.decodeEnvValue)(rawPassword)
        : (findEnvValueByPattern(envMap, /(PASSWORD|PASS|PWD|SIFRE|ŞIFRE)/i) ?? '');
    const baseUrlDefault = (0, parser_1.decodeEnvValue)(envMap.get('BASE_URL')
        ?? envMap.get('PLAYWRIGHT_BASE_URL')
        ?? envMap.get(baseUrlVariable?.envName ?? '')
        ?? '') || String(baseUrlVariable?.value ?? '').trim();
    const loginPathDefault = (0, parser_1.decodeEnvValue)(envMap.get(loginPathEnvKey) ?? '')
        || String(loginPathVariable?.value ?? '').trim();
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });
    try {
        const confirmAnswer = await rl.question('Auth degerleri etkilesimli olarak .env dosyasina yazilsin mi? [Y/n]: ');
        const shouldRunBootstrap = normalizeYesNoInput(confirmAnswer, true);
        if (!shouldRunBootstrap) {
            console.log('[BILGI] Auth bootstrap kullanici tercihiyle atlandi.');
            return;
        }
        const token = await askLine(rl, `Auth token (${tokenEnvKey})`, existingToken);
        const resourceId = await askLine(rl, `Resource id (${resourceIdEnvKey})`, existingResourceId);
        const identifier = await askLine(rl, identifierLabel, existingIdentifier);
        if (existingPassword) {
            console.log('[BILGI] .env dosyasinda mevcut bir sifre var. Degistirmek istemiyorsaniz bos birakip (Enter) gecebilirsiniz.');
        }
        const password = await askPassword(passwordLabel, rl);
        const baseUrl = await askLine(rl, 'Base URL', baseUrlDefault);
        const loginPath = await askLine(rl, `Login path (${loginPathEnvKey})`, loginPathDefault);
        const updates = {};
        if (token && !(0, parser_1.isMissingOrPlaceholder)(token)) {
            updates[tokenEnvKey] = token;
        }
        if (resourceId && !(0, parser_1.isMissingOrPlaceholder)(resourceId)) {
            updates[resourceIdEnvKey] = resourceId;
        }
        if (identifier && !(0, parser_1.isMissingOrPlaceholder)(identifier)) {
            updates[identifierEnvKey] = identifier;
        }
        if (password && !(0, parser_1.isMissingOrPlaceholder)(password)) {
            updates[passwordEnvKey] = password;
        }
        if (baseUrl && !(0, parser_1.isMissingOrPlaceholder)(baseUrl)) {
            updates['BASE_URL'] = baseUrl;
        }
        if (loginPath && !(0, parser_1.isMissingOrPlaceholder)(loginPath)) {
            updates[loginPathEnvKey] = loginPath;
        }
        const dynamicIdentifierEnvName = (0, parser_1.toTestEnvName)(credentialShape.identifierKey);
        if (identifier && dynamicIdentifierEnvName && !updates[dynamicIdentifierEnvName]) {
            updates[dynamicIdentifierEnvName] = identifier;
        }
        if (Object.keys(updates).length === 0) {
            console.log('[UYARI] Yazilacak gecerli auth degeri bulunamadi, auth bootstrap atlandi.');
            return;
        }
        warnIfEnvNotGitIgnored(envPath, path.dirname(envPath));
        upsertEnvValues(envPath, updates);
        const updatedKeys = Object.keys(updates).sort((a, b) => a.localeCompare(b));
        console.log(`[BILGI] Auth bootstrap tamamlandi. .env guncellendi: ${updatedKeys.join(', ')}`);
    }
    finally {
        rl.close();
    }
}
function warnIfEnvNotGitIgnored(filePath, projectRoot) {
    try {
        (0, node_child_process_1.execFileSync)('git', ['-C', projectRoot, 'check-ignore', '-q', filePath], {
            stdio: ['ignore', 'ignore', 'ignore'],
        });
    }
    catch (err) {
        const isNotIgnored = err && err.status === 1;
        if (isNotIgnored) {
            console.warn('╔══════════════════════════════════════════════════════════════╗');
            console.warn('║  [GUVENLIK UYARISI] .env, .gitignore listesinde DEGIL!       ║');
            console.warn('║  Girdiginiz kimlik bilgileri yanlislikla git e aktarilabilir.║');
            console.warn('║  Devam etmeden once .gitignore dosyasina ".env" ekleyin.     ║');
            console.warn('╚══════════════════════════════════════════════════════════════╝');
        }
    }
}
function escapeRegex(value) {
    return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function upsertEnvValues(envPath, values) {
    const existingText = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    let nextText = existingText;
    for (const [key, rawValue] of Object.entries(values)) {
        const value = String(rawValue ?? '').trim();
        if (!value)
            continue;
        const line = `${key}=${formatEnvValue(value)}`;
        const pattern = new RegExp(`^${escapeRegex(key)}=.*$`, 'm');
        if (pattern.test(nextText)) {
            nextText = nextText.replace(pattern, line);
            continue;
        }
        if (nextText.length > 0 && !nextText.endsWith('\n')) {
            nextText += '\n';
        }
        nextText += `${line}\n`;
    }
    fs.writeFileSync(envPath, nextText, 'utf8');
}
function normalizeYesNoInput(input, defaultValue = true) {
    const value = String(input ?? '').trim().toLowerCase();
    if (!value)
        return defaultValue;
    if (['y', 'yes', 'e', 'evet'].includes(value))
        return true;
    if (['n', 'no', 'h', 'hayir', 'hayır'].includes(value))
        return false;
    return defaultValue;
}
async function askLine(rl, label, defaultValue = '') {
    const hint = defaultValue ? ` (${defaultValue})` : '';
    const answer = await rl.question(`${label}${hint}: `);
    const normalized = String(answer ?? '').trim();
    return normalized || defaultValue;
}
async function askPassword(label, rl = null) {
    if (!process.stdin.isTTY) {
        if (rl && typeof rl.question === 'function') {
            const answer = await rl.question(`${label}: `);
            return String(answer ?? '').trim();
        }
        return '';
    }
    return new Promise((resolve) => {
        process.stdout.write(`${label}: `);
        let value = '';
        const onData = (chunk) => {
            const ch = chunk.toString();
            if (ch === '\r' || ch === '\n') {
                process.stdin.setRawMode(false);
                process.stdin.pause();
                process.stdin.removeListener('data', onData);
                process.stdout.write('\n');
                resolve(value);
            }
            else if (ch === '\u0003') {
                process.stdin.setRawMode(false);
                process.stdin.pause();
                process.exit(1);
            }
            else if (ch === '\u007f' || ch === '\b') {
                if (value.length > 0)
                    value = value.slice(0, -1);
            }
            else {
                value += ch;
            }
        };
        process.stdin.setRawMode(true);
        process.stdin.resume();
        process.stdin.on('data', onData);
    });
}
function formatEnvValue(value) {
    const raw = String(value ?? '');
    if (!raw)
        return '';
    if (/^[A-Za-z0-9_./:@-]+$/.test(raw)) {
        return raw;
    }
    return JSON.stringify(raw);
}
function syncCollectionVariablesToEnv(collectionVariables, projectRoot) {
    const envPath = path.resolve(projectRoot, '.env');
    const envExists = fs.existsSync(envPath);
    const currentText = envExists ? fs.readFileSync(envPath, 'utf8') : '';
    const existingKeys = (0, parser_1.parseEnvKeys)(currentText);
    const linesToAppend = [];
    for (const variable of collectionVariables) {
        if (existingKeys.has(variable.envName))
            continue;
        if ((0, parser_1.isStaticFixtureValue)(variable.rawKey, variable.value))
            continue;
        let val = variable.value ?? '';
        const nameUpper = variable.envName.toUpperCase();
        if (nameUpper.includes('TOKEN') ||
            nameUpper.includes('PASSWORD') ||
            nameUpper.includes('SECRET') ||
            nameUpper.includes('TCKN') ||
            nameUpper.includes('USERNAME') ||
            nameUpper.includes('SWIFT')) {
            val = 'CHANGE_ME';
        }
        linesToAppend.push(`${variable.envName}=${formatEnvValue(val)}`);
    }
    if (!envExists) {
        const initialText = linesToAppend.length > 0
            ? `${linesToAppend.join('\n')}\n`
            : '';
        fs.writeFileSync(envPath, initialText, 'utf8');
        return { envPath, appendedCount: linesToAppend.length };
    }
    if (linesToAppend.length === 0) {
        return { envPath, appendedCount: 0 };
    }
    let separator = '';
    if (currentText.length > 0) {
        if (currentText.endsWith('\n\n')) {
            separator = '';
        }
        else if (currentText.endsWith('\n')) {
            separator = '\n';
        }
        else {
            separator = '\n\n';
        }
    }
    const appendText = `${separator}${linesToAppend.join('\n')}\n`;
    fs.appendFileSync(envPath, appendText, 'utf8');
    return { envPath, appendedCount: linesToAppend.length };
}
function writeSpecFile(filePath, content, writtenFiles) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, 'utf8');
    writtenFiles.push(filePath);
}
function processFolder(folderNode, parentFileSegments, parentLabels, outputRoot, helperFilePath, writtenFiles, depth = 0) {
    const MAX_FOLDER_DEPTH = Math.max(1, parseInt(process.env.MAX_FOLDER_DEPTH ?? '', 10) || 20);
    if (depth >= MAX_FOLDER_DEPTH) {
        const pathStr = parentFileSegments.join('/');
        console.warn(`[UYARI] Maksimum klasor derinligine (${MAX_FOLDER_DEPTH}) "${pathStr}" noktasinda ulasildi - alt klasorler atlandi.`);
        return;
    }
    const folderName = String(folderNode?.name ?? 'unnamed-folder').trim() || 'unnamed-folder';
    const fileSegments = [...parentFileSegments, (0, parser_1.sanitizeFileSegment)(folderName)];
    const labels = [...parentLabels, folderName];
    const directRequests = [];
    const childFolders = [];
    const children = Array.isArray(folderNode?.item) ? folderNode.item : [];
    for (const child of children) {
        if ((0, generator_blocks_1.isFolder)(child)) {
            childFolders.push(child);
            continue;
        }
        if ((0, generator_blocks_1.isRequestNode)(child)) {
            directRequests.push(child);
        }
    }
    if (directRequests.length > 0) {
        const dir = path.join(outputRoot, ...fileSegments.slice(0, -1));
        const filePath = path.join(dir, `${fileSegments[fileSegments.length - 1]}.spec.ts`);
        const helperImportPath = (0, parser_1.toImportSpecifier)(filePath, helperFilePath);
        const content = (0, generator_blocks_1.buildSpecFileContent)(folderName, directRequests, labels, helperImportPath);
        writeSpecFile(filePath, content, writtenFiles);
    }
    for (const childFolder of childFolders) {
        processFolder(childFolder, fileSegments, labels, outputRoot, helperFilePath, writtenFiles, depth + 1);
    }
}
