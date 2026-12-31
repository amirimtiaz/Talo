import { spawnSync } from 'node:child_process'
import { cpSync, rmSync } from 'node:fs'
const result = spawnSync(process.execPath, ['build.mjs'], { cwd: 'lab', stdio: 'inherit' })
if (result.status !== 0) process.exit(1)
rmSync('public/talo', { force: true, recursive: true })
cpSync('lab/dist', 'public/talo', { recursive: true })
rmSync('public/talo/index.html')
