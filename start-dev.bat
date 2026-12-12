@echo off
setlocal
echo ==================================================
echo  LedgerGlass - Frontend ^& Backend Dev Launcher
echo ==================================================

where docker >nul 2>&1
if %ERRORLEVEL%==0 (
  docker info >nul 2>&1
  if %ERRORLEVEL%==0 (
    echo [Backend] Docker detected. Starting Supabase Edge Functions in this terminal...
    start /B "" cmd /c "npx supabase functions serve --workdir backend --env-file .env.local"
  ) else (
    echo [Backend] Docker Desktop is not running. Frontend will use your linked remote Supabase backend.
  )
) else (
  echo [Backend] Using your linked remote Supabase backend.
)

echo [Frontend] Starting Vite dev server on http://localhost:5173 ...
npm --prefix frontend run dev
