/**
 * <input type="date" .../> → <DateInput .../>
 *
 * 보수적 변환:
 *   - rhf {...register(...)} 있는 파일은 건너뜀 (수동 변환 필요)
 *   - className / title / id / name 보존
 *   - value, onChange — (e) => fn(e.target.value...) → (v) => fn(v...)
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const ROOT = 'src'

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === '_archive') continue
    const p = path.join(dir, name)
    const s = statSync(p)
    if (s.isDirectory()) walk(p, acc)
    else if (name.endsWith('.tsx') || name.endsWith('.ts')) acc.push(p)
  }
  return acc
}

const files = walk(ROOT).filter((f) => {
  const c = readFileSync(f, 'utf8')
  return c.includes('type="date"')
})

let changedCount = 0
for (const f of files) {
  let src = readFileSync(f, 'utf8')
  // skip rhf files
  if (/\{\.\.\.register\(/.test(src) && /type="date"/.test(src)) {
    console.log('  skip (rhf register):', f)
    continue
  }
  const before = src
  const re = /<input\b([\s\S]*?)\/>/gms
  src = src.replace(re, (full, body) => {
    if (!/type="date"/.test(body)) return full
    let attrs = body
      .replace(/\btype="date"/g, '')
      .replace(/\blang="[^"]*"/g, '')
    // (e) => xxx(e.target.value || null) → (v) => xxx(v || null)
    attrs = attrs.replace(/\(\s*e\s*\)\s*=>\s*([^}]+?)e\.target\.value/g, '(v) => $1v')
    // 남은 e.target.value (예: ?:) 정리
    attrs = attrs.replace(/\be\.target\.value\b/g, 'v')
    // 빈 attrs 정리
    attrs = attrs.replace(/\s+\n/g, '\n').replace(/\n\s*\n/g, '\n')
    return `<DateInput${attrs}/>`
  })
  if (src === before) continue

  // import 추가
  if (/from\s+'@solto\/ui'/.test(src)) {
    if (!/\bDateInput\b/.test(src.match(/import\s*\{[^}]*\}\s*from\s+'@solto\/ui'/)?.[0] ?? '')) {
      src = src.replace(
        /(import\s*\{)([^}]*?)(\}\s*from\s+'@solto\/ui')/m,
        (_, head, mid, tail) => `${head}${mid.trimEnd()}, DateInput${tail}`,
      )
    }
  } else {
    // 새 import 추가
    src = `import { DateInput } from '@solto/ui'\n` + src
  }
  writeFileSync(f, src)
  changedCount++
  console.log('  ✓', f)
}
console.log('replaced files:', changedCount)
