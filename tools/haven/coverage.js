// Audit the human-maintained checklist. Trace coverage cannot establish game quality.
import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(import.meta.url)
const root = resolve(dirname(script), '../..')
const masterPath = resolve(root, 'RHYTHM_HAVEN_MASTER_SPEC.md')
const checklistPath = resolve(root, 'docs/haven/ACCEPTANCE_CRITERIA.md')
const normalize = text => text.replace(/\r\n?/g, '\n')
const slug = title => title.toLowerCase().replace(/[.,]/g, '').replaceAll(' ', '-')
const sourceLink = / · \[(L(\d+)(?:-L(\d+))?)\]\(\.\.\/\.\.\/RHYTHM_HAVEN_MASTER_SPEC\.md\?plain=1#\1\)$/
const evidenceLink = / · \[evidence\]\(([^)]+)\)$/
const listEntry = /^(?:- |\d+\. |Space \+ )/

function validEvidence(href) {
  const filename = href.split('#')[0]
  if (!filename || isAbsolute(filename)) return false
  const path = resolve(dirname(checklistPath), filename)
  const local = relative(root, path)
  return !isAbsolute(local) && !local.startsWith('..') && path !== checklistPath && path !== masterPath
    && statSync(path, { throwIfNoEntry: false })?.isFile()
}

// Index source lines from 1 to match the links GitHub renders in plain mode.
function indexSource(spec, errors) {
  const lines = ['', ...spec.split('\n')]
  const titles = ['Project charter']
  const body = new Map()
  let section = 0
  for (const [number, text] of lines.entries()) {
    if (!text.trim() || /^=+$/.test(text)) continue
    const title = /^(\d+)\. (.+)$/.exec(text)
    if (title && /^=+$/.test(lines[number - 1])) {
      section = Number(title[1])
      if (section !== titles.length) errors.push('Master section out of sequence at L' + number)
      titles.push(title[2])
    } else {
      body.set(number, section)
    }
  }
  return { titles, lines, body }
}

export function audit(master, checklist) {
  const errors = []
  const spec = normalize(master)
  const hash = createHash('sha256').update(spec).digest('hex')
  const rows = normalize(checklist).split('\n')
  if (!rows.includes('Master SHA-256 (UTF-8 with LF) `' + hash + '`')) {
    errors.push('Master changed. Review affected checks and update the digest to ' + hash)
  }

  const { titles, lines, body } = indexSource(spec, errors)
  const sections = titles.map((title, id) => ({ id, title, open: 0, cited: 0 }))
  const steering = { open: 0, cited: 0 }
  const covered = new Set()
  const anchors = new Set(rows.filter(line => line.startsWith('## ')).map(line => slug(line.slice(3))))
  let current = -1
  let previousEnd = 0
  let listItems = 0
  const evidenceGuides = new Set()
  const crossReferences = new Set()
  for (const [index, row] of rows.entries()) {
    const fail = msg => errors.push('Checklist L' + (index + 1) + ' — ' + msg)
    for (const [, anchor] of row.matchAll(/\]\(#([^)]+)\)/g)) {
      if (!anchors.has(anchor)) fail('Missing section link target #' + anchor)
    }
    const heading = /^## (\d+)\. (.+)$/.exec(row)
    if (heading) {
      const id = Number(heading[1])
      if (id !== current + 1 || titles[id]?.toLowerCase() !== heading[2].toLowerCase()) {
        fail('Section mismatch ' + heading[0])
      }
      current = id
      continue
    }

    if (/^\*\*Evidence needed\*\* — \S/.test(row)) evidenceGuides.add(current)
    if (/^\*\*Related\*\* · \[§\d+\]\(#/.test(row)) crossReferences.add(current)

    const proof = evidenceLink.exec(row)
    const line = proof ? row.slice(0, proof.index) : row
    const task = /^- \[([ xX])\] (.+)$/.exec(line)
    const music = task?.[2].startsWith('MUSIC-1 · ')
    if (task) {
      const section = music ? steering : sections[current]
      if (!section) {
        fail('Check outside a recognized section')
        continue
      }
      if (task[1] === ' ') section.open++
      else if (!proof || !validEvidence(proof[1])) fail('Checked item needs a local evidence file')
      else section.cited++
      if (music) continue
    }

    const source = sourceLink.exec(line)
    if (!source) {
      if (task || row.includes('RHYTHM_HAVEN_MASTER_SPEC.md?') || /^- \[[ xX]\]/.test(row)) {
        fail('Missing or malformed master link')
      }
      continue
    }
    const [, range, first, last = first] = source
    const start = Number(first)
    const end = Number(last)
    if (start <= previousEnd || end < start || body.get(start) !== current || body.get(end) !== current) {
      fail('Out of order, overlapping or wrong section for ' + range)
      continue
    }
    previousEnd = end
    for (let n = start; n <= end; n++) {
      if (body.has(n)) covered.add(n)
      if (!listEntry.test(lines[n])) continue
      listItems++
      const label = lines[n].replace(/^- /, '')
      if (start !== end || task?.[2].split(' · ')[0] !== label) {
        fail('Give L' + n + ' its own checkbox labeled ' + label)
      }
    }

    if (!task) {
      const passage = lines.slice(start, end + 1).join(' ')
      const listTitle = !passage.includes('  ') && /^(\*\*.+\*\*|### .+) · /.test(line) && /^[^:]+:$/.test(passage)
      const phase = /^### Phase (\d+) · /.exec(line)
      const phaseTitle = phase && start === end && passage.startsWith('PHASE ' + phase[1] + ' - ')
      if (!listTitle && !phaseTitle) {
        fail('Expected checkbox or group title at ' + range)
      }
    } else if (!line.slice(6, source.index).trim()) {
      fail('Empty criterion at ' + range)
    }
  }
  for (const section of sections) {
    if (!evidenceGuides.has(section.id)) errors.push('No evidence guidance for ' + section.title)
    if (!crossReferences.has(section.id)) errors.push('No related sections for ' + section.title)
    if (!section.open && !section.cited) errors.push('No checks for ' + section.title)
  }
  if (steering.open + steering.cited !== 1) errors.push('Expected exactly one MUSIC-1 check')
  const gaps = [...body.keys()].filter(n => !covered.has(n))
  if (gaps.length) errors.push('Unmapped master lines ' + gaps.map(n => 'L' + n).join(', '))
  const open = sections.reduce((sum, s) => sum + s.open, steering.open)
  const cited = sections.reduce((sum, s) => sum + s.cited, steering.cited)
  return { hash, mapped: covered.size, lines: body.size, listItems, open, cited, sections, steering, errors }
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  const args = process.argv.slice(2)
  if (args.some(arg => !['--strict', '--json'].includes(arg))) {
    console.error('Usage  node tools/haven/coverage.js [--json] [--strict]')
    process.exitCode = 2
  } else {
    const result = audit(readFileSync(masterPath, 'utf8'), readFileSync(checklistPath, 'utf8'))
    const { mapped, lines, listItems, sections, open, cited, errors } = result
    if (args.includes('--json')) console.log(JSON.stringify(result, null, 2))
    else {
      console.log('Charter and ' + (sections.length - 1) + ' sections · ' + mapped + '/' + lines
        + ' content lines mapped · ' + listItems + ' list entries · ' + open + ' open · ' + cited + ' with evidence')
      for (const error of errors) console.error(error)
    }
    if (errors.length || (args.includes('--strict') && open)) process.exitCode = 1
  }
}
