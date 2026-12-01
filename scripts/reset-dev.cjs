const path = require('node:path')
const { spawn } = require('node:child_process')
const readline = require('node:readline/promises')

const projectDirectory = path.resolve(__dirname, '..')

async function main() {
  console.log('')
  console.log('======================================')
  console.log(' Touren Manager - ENTWICKLUNGS-RESET')
  console.log('======================================')
  console.log('')
  console.log('Folgende Daten werden zurückgesetzt:')
  console.log('- Lokales Profil und Einstellungen')
  console.log('- Gespeicherte Expeditionen und Planungsdaten')
  console.log('- Electron Local Storage und IndexedDB')
  console.log('')

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  const answer = await rl.question('Zum Bestätigen RESET eingeben: ')
  rl.close()

  if (answer.trim() !== 'RESET') {
    console.log('Abgebrochen. Es wurden keine Daten gelöscht.')
    return
  }

  console.log('Starte die frische Electron-Entwicklungsumgebung ...')

  const command = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  const child = spawn(command, ['run', 'dev:desktop'], {
    cwd: projectDirectory,
    stdio: 'inherit',
    env: {
      ...process.env,
      TOUR_MANAGER_RESET_ELECTRON_STORAGE: '1',
    },
    shell: process.platform === 'win32',
  })

  child.on('error', (error) => {
    console.error('Start fehlgeschlagen:', error)
    process.exitCode = 1
  })

  child.on('exit', (code) => {
    process.exitCode = code ?? 1
  })
}

main().catch((error) => {
  console.error('Reset fehlgeschlagen:', error)
  process.exitCode = 1
})