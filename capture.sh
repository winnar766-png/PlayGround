#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"

printf '[timing] capture browser workflow\n' >&2
/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { readFileSync, mkdirSync, statSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { performance } from 'node:perf_hooks'

const mark = (label, start) => console.log(`[timing] ${label}: ${Math.round(performance.now() - start)} ms`)
const url = process.env.CAPTURE_URL
const output = resolve(process.env.CAPTURE_DIR)
const project = resolve(process.cwd())
if (output === project || output.startsWith(project + '/')) throw new Error('CAPTURE_DIR must be outside the project directory.')
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()
mkdirSync(output, { recursive: true })
let browser
let exitCode = 1
try {
  let started = performance.now()
  try { browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }) }
  catch (error) { error.exitCode = 75; throw error }
  mark('browser launch', started)

  for (const [view, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    started = performance.now()
    let page
    try { page = await browser.newPage({ viewport: { width, height } }) }
    catch (error) { error.exitCode = 75; throw error }
    const pageErrors = []
    page.on('pageerror', error => pageErrors.push(error.message))
    let response
    try { response = await page.goto(url, { waitUntil: 'load', timeout: 45000 }) }
    catch (error) { error.exitCode = 75; throw error }
    mark(`${view} navigation`, started)
    if (!response || !response.ok()) {
      const status = response?.status()
      const error = new Error(`Preview returned HTTP ${status ?? 'no response'} for ${url}`)
      error.exitCode = !status || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1
      throw error
    }

    started = performance.now()
    try {
      await page.waitForFunction(() => {
        const canvas = document.querySelector('#game canvas')
        const title = document.querySelector('.brand b')
        if (!canvas || !title) return false
        const box = canvas.getBoundingClientRect()
        const style = getComputedStyle(canvas)
        return box.width > 0 && box.height > 0 && style.display !== 'none' && style.visibility !== 'hidden'
          && title.getBoundingClientRect().width > 0
      }, { timeout: 30000 })
      await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 10000 })
      await page.waitForTimeout(1000)
    } catch (error) {
      error.exitCode = 1
      error.message = `Rendered game was not visible in ${view} view: ${error.message}`
      throw error
    }
    if (pageErrors.length) {
      const error = new Error(`Browser runtime errors in ${view} view: ${pageErrors.join('; ')}`)
      error.exitCode = 1
      throw error
    }
    mark(`${view} render readiness`, started)

    started = performance.now()
    const file = join(output, `final-${view}.png`)
    try { await page.screenshot({ path: file, timeout: 30000 }) }
    catch (error) { error.exitCode = 75; throw error }
    const size = statSync(file).size
    if (size < 1024) throw new Error(`${file} is unexpectedly small (${size} bytes).`)
    mark(`${view} screenshot`, started)
    await page.close()
  }
  exitCode = 0
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  if (browser) {
    const started = performance.now()
    try { await browser.close() }
    catch (error) { console.error(error); if (exitCode === 0) exitCode = 75 }
    mark('browser close', started)
  }
}
process.exitCode = exitCode
NODE
