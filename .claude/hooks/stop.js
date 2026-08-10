const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const projectDir = path.resolve(__dirname, '..', '..')
const logFile = path.join(projectDir, '.claude', 'ralph.log')
function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`
  fs.appendFileSync(logFile, line)
}

try {
  log(`hook triggered, cwd=${process.cwd()}, projectDir=${projectDir}`)
  const configFile = path.join(projectDir, '.claude', 'ralph.config.json')
  const config = JSON.parse(fs.readFileSync(configFile, 'utf8'))

  if (!config.active) {
    log('inactive - exiting')
    process.exit(0)
  }

  const counterFile = path.join(projectDir, '.claude', 'ralph.iterations.json')
  let counter = { count: 0, phaseIndex: 0, stage: 'coding' }
  if (fs.existsSync(counterFile)) {
    counter = JSON.parse(fs.readFileSync(counterFile, 'utf8'))
  }
  if (!counter.stage) counter.stage = 'coding'

  const phase = config.phases
    ? config.phases[counter.phaseIndex]
    : { milestone: config.milestone, branch: config.branch }

  if (!phase) {
    console.log('🎉 Все фазы завершены.')
    log('Все фазы завершены.')
    process.exit(0)
  }

  if (counter.count >= config.maxIterations) {
    console.log(`⛔ Лимит итераций (${config.maxIterations}) достигнут.`)
    log(`Лимит итераций (${config.maxIterations}) достигнут для фазы ${counter.phaseIndex + 1} (${phase.milestone}).`)
    fs.writeFileSync(counterFile, JSON.stringify({ count: 0, phaseIndex: counter.phaseIndex }))
    process.exit(0)
  }

  const issues = JSON.parse(
    execSync(
      `gh issue list --milestone "${phase.milestone}" --state open --json number,title`,
      { cwd: projectDir },
    ).toString(),
  )

  if (issues.length > 0) {
    counter.count++
    fs.writeFileSync(counterFile, JSON.stringify(counter))

    const next = issues[0]
    console.log(
      `🔄 Фаза ${counter.phaseIndex + 1} — Итерация ${counter.count}/${config.maxIterations} — Issue #${next.number}: ${next.title}`,
    )
    console.log(`📋 Осталось: ${issues.length}`)
    log(`Фаза ${counter.phaseIndex + 1} — Итерация ${counter.count}/${config.maxIterations} — старт Issue #${next.number}: ${next.title} (осталось ${issues.length}).`)

    const prompt = config.prompt
      .replace('{milestone}', phase.milestone)
      .replace('{branch}', phase.branch)

    execSync(`claude -p "${prompt}" --max-turns ${config.maxTurns}`, { stdio: 'inherit', cwd: projectDir })
    log(`Фаза ${counter.phaseIndex + 1} — Итерация ${counter.count} завершена успешно.`)
  } else {
    if (counter.stage !== 'coding') {
      log(`Фаза ${counter.phaseIndex + 1} уже в процессе завершения (stage=${counter.stage}) — повторный запуск пропущен.`)
      process.exit(0)
    }

    console.log(`✅ Фаза ${counter.phaseIndex + 1} завершена. Создаём PR...`)
    log(`Фаза ${counter.phaseIndex + 1} (${phase.milestone}) завершена — создаём PR.`)
    counter.stage = 'pr-pending'
    fs.writeFileSync(counterFile, JSON.stringify(counter))
    execSync(
      `claude -p "Создай PR из ветки ${phase.branch} в main с названием 'feat: ${phase.milestone}'." --model claude-opus-4-7 --max-turns 10`,
      { stdio: 'inherit', cwd: projectDir },
    )

    console.log('🔍 Ревью Opus 4.7...')
    log('Запуск code review (Opus 4.7).')
    counter.stage = 'review-pending'
    fs.writeFileSync(counterFile, JSON.stringify(counter))
    execSync(
      `claude -p "Найди последний открытый PR и проведи детальное code review. Проверь архитектуру, безопасность, производительность и соответствие PRD. Оставь комментарии в PR через gh cli." --model claude-opus-4-7 --max-turns ${config.maxTurns}`,
      { stdio: 'inherit', cwd: projectDir },
    )

    counter.phaseIndex++
    counter.count = 0
    counter.stage = 'coding'
    fs.writeFileSync(counterFile, JSON.stringify(counter))

    const nextPhase = config.phases ? config.phases[counter.phaseIndex] : null
    if (!nextPhase) {
      console.log('🎉 Все фазы завершены!')
      log('Все фазы завершены.')
      process.exit(0)
    }

    console.log(`➡️ Фаза ${counter.phaseIndex + 1}: ${nextPhase.milestone}`)
    log(`Переход к фазе ${counter.phaseIndex + 1}: ${nextPhase.milestone}.`)
    const prompt = config.prompt
      .replace('{milestone}', nextPhase.milestone)
      .replace('{branch}', nextPhase.branch)

    execSync(`claude -p "${prompt}" --max-turns ${config.maxTurns}`, { stdio: 'inherit', cwd: projectDir })
    log(`Фаза ${counter.phaseIndex + 1} — Итерация 1 завершена успешно.`)
  }
} catch (err) {
  log(`ОШИБКА: ${err.message}\n${err.stack}`)
  console.error(`❌ Ralph Stop hook xatolik bilan tugadi: ${err.message}. Batafsil: ${logFile}`)
  process.exit(1)
}