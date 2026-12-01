// FarmaScudo – compila l'app Android (dist/installers/FarmaScudo.apk).
// Copia nell'app le schermate (app/) come versione interna per l'uso senza centro di controllo.
// Strumenti: Android SDK in ~/Android/Sdk, JDK 17+ (JAVA_HOME o ~/.local/share/fs-tools/jdk21), Gradle (~/.local/share/fs-tools/gradle-*).
import { execFileSync } from 'node:child_process';
import { cpSync, rmSync, mkdirSync, existsSync, readdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const AND = join(ROOT, 'android');
const TOOLS = join(homedir(), '.local/share/fs-tools');
execFileSync(process.execPath, [join(ROOT, 'scripts/build.mjs')], { stdio: 'inherit' });

const www = join(AND, 'app/src/main/assets/www');
rmSync(www, { recursive: true, force: true }); mkdirSync(www, { recursive: true });
cpSync(join(ROOT, 'app'), www, { recursive: true, filter: s => !/\/(sw\.js|manifest\.webmanifest)$/.test(s) });

const sdk = process.env.ANDROID_HOME || join(homedir(), 'Android/Sdk');
writeFileSync(join(AND, 'local.properties'), `sdk.dir=${sdk}\n`);
const javaHome = process.env.JAVA_HOME && existsSync(process.env.JAVA_HOME) ? process.env.JAVA_HOME : join(TOOLS, 'jdk21');
const gradleDir = existsSync(TOOLS) ? readdirSync(TOOLS).find(d => d.startsWith('gradle-')) : null;
const gradle = gradleDir ? join(TOOLS, gradleDir, 'bin/gradle') : 'gradle';
execFileSync(gradle, ['--no-daemon', '-q', 'assembleRelease'], { cwd: AND, stdio: 'inherit', env: { ...process.env, JAVA_HOME: javaHome, ANDROID_HOME: sdk } });

const out = join(ROOT, 'dist/installers'); mkdirSync(out, { recursive: true });
copyFileSync(join(AND, 'app/build/outputs/apk/release/app-release.apk'), join(out, 'FarmaScudo.apk'));
console.log('✓ dist/installers/FarmaScudo.apk');
