param([Parameter(Mandatory)][ValidateSet('dev','test')][string]$Action, [switch]$Probe)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Set-Location $PSScriptRoot
npm ci
if ($Action -eq 'test') {
    npm test -- sessionStore.test.ts
} elseif ($Probe) {
    node --input-type=module -e 'import {createServer} from "vite"; const app = await createServer({server:{host:"localhost",strictPort:true}}); await app.listen(); try {if (!(await fetch("http://localhost:5173")).ok) process.exitCode=1} finally {await app.close()}'
} else {
    npm run dev -- --host localhost --strictPort
}
