const esbuild = require('esbuild')
const fs = require('fs')
const path = require('path')

const watch = process.argv.includes('--watch')
const root = path.join(__dirname, '..')
const distDir = path.join(root, 'xTable')
const packageJsonPath = path.join(root, 'package.json')

const buildOptions = {
  entryPoints: [path.join(root, 'index.ts')],
  bundle: true,
  format: 'iife',
  globalName: 'xTable',
  outfile: path.join(distDir, 'xTable.js'),
  target: 'es2018',
  sourcemap: true,
  loader: {
    '.css': 'text',
  },
  footer: {
    js: 'if (xTable && xTable.default) { xTable = xTable.default; } if (typeof globalThis !== "undefined" && globalThis.xTable) { globalThis.xGridV2 = globalThis.xTable; }',
  },
}

function copyAssets() {

  fs.mkdirSync(distDir, { recursive: true })
  fs.mkdirSync(path.join(distDir, 'examples'), { recursive: true })
  fs.copyFileSync(path.join(root, 'index.css'), path.join(distDir, 'xTable.css'))
  fs.copyFileSync(path.join(root, 'print.css'), path.join(distDir, 'print.css'))
  fs.copyFileSync(path.join(root, 'index.d.ts'), path.join(distDir, 'index.d.ts'))
  fs.copyFileSync(path.join(root, 'index.ts'), path.join(distDir, 'index.ts'))
  fs.copyFileSync(path.join(root, 'examples/index.html'), path.join(distDir, 'examples/index.html'))
}

function bumpPatchVersion() {
  const rawPackageJson = fs.readFileSync(packageJsonPath, 'utf8')
  const packageJson = JSON.parse(rawPackageJson)
  const currentVersion = String(packageJson.version || '0.0.0')
  const [major, minor, patch] = currentVersion.split('.').map(Number)

  if ([major, minor, patch].some((part) => Number.isNaN(part))) {
    throw new Error(`Versao invalida no package.json: ${currentVersion}`)
  }

  const nextVersion = `${major}.${minor}.${patch + 1}`
  packageJson.version = nextVersion

  fs.writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`, 'utf8')
  return nextVersion
}

async function run() {
  if (!watch) {
    const nextVersion = bumpPatchVersion()
    console.log(`xTable: versao atualizada para ${nextVersion}`)
  }

  copyAssets()

  if (watch) {
    const ctx = await esbuild.context(buildOptions)
    await ctx.watch()
    console.log('xTable: watch em xTable/xTable.js')
    return
  }

  await esbuild.build(buildOptions)
  console.log('xTable: build concluído → xTable/xTable.js, xTable/xTable.css, xTable/index.d.ts')
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
