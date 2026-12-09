@echo off
title PitchLeaf - Full Stack Launcher
color 0A

echo.
echo  ██████╗ ██╗████████╗ ██████╗██╗  ██╗██╗     ███████╗ █████╗ ███████╗
echo  ██╔══██╗██║╚══██╔══╝██╔════╝██║  ██║██║     ██╔════╝██╔══██╗██╔════╝
echo  ██████╔╝██║   ██║   ██║     ███████║██║     █████╗  ███████║█████╗
echo  ██╔═══╝ ██║   ██║   ██║     ██╔══██║██║     ██╔══╝  ██╔══██║██╔══╝
echo  ██║     ██║   ██║   ╚██████╗██║  ██║███████╗███████╗██║  ██║██║
echo  ╚═╝     ╚═╝   ╚═╝    ╚═════╝╚═╝  ╚═╝╚══════╝╚══════╝╚═╝  ╚═╝╚═╝
echo.
echo            Local LLM Edition  ^|  Full Stack Launcher
echo  ================================================================
echo.

set ROOT=%~dp0
set BACKENDDIR=%ROOT%backend
set WEBDIR=%ROOT%pitchleaf-web
set COMPOSEFILE=%ROOT%docker-compose.yml

:: ================================================================
:: STEP 1 — Check Docker is installed and running
:: ================================================================
echo  [STEP 1/6]  Checking Docker Desktop...

docker info >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo.
    echo  [ERROR] Docker is NOT running or not installed.
    echo          Please start Docker Desktop and try again.
    echo.
    pause
    exit /b 1
)
echo            [OK] Docker is running.
echo.

:: ================================================================
:: STEP 2 — Setup verification: Node modules & SQLite DB
:: ================================================================
echo  [STEP 2/6]  Verifying frontend dependencies and database...

if not exist "%WEBDIR%\node_modules" (
    echo            [!] node_modules missing. Running npm install...
    cd /d "%WEBDIR%"
    call npm install
    if %ERRORLEVEL% neq 0 (
        echo.
        echo  [ERROR] Package install failed. Check your network or package.json.
        echo.
        pause
        exit /b 1
    )
    echo            [OK] Dependencies installed.
) else (
    echo            [OK] node_modules already present.
)

if not exist "%WEBDIR%\prisma\dev.db" (
    echo            [!] SQLite database not found. Running prisma db push...
    cd /d "%WEBDIR%"
    call npx prisma db push
    if %ERRORLEVEL% neq 0 (
        echo.
        echo  [ERROR] Prisma db push failed.
        echo.
        pause
        exit /b 1
    )
    echo            [OK] Database initialized at prisma\dev.db
) else (
    echo            [OK] SQLite database already exists.
)
echo.

:: ================================================================
:: STEP 3 — Start Ollama via Docker (ONLY Ollama runs in Docker)
:: ================================================================
echo  [STEP 3/6]  Starting Ollama container via Docker...
cd /d "%ROOT%"

docker-compose ps --services --filter "status=running" 2>nul | findstr "ollama" >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo            [OK] Ollama container is ALREADY running.
) else (
    echo            Starting Ollama container in background...
    docker-compose up -d ollama
    echo            [OK] Ollama container started.
)
echo.

:: Wait for Ollama to be ready on port 11434
echo            Waiting for Ollama to respond on port 11434...
set /a o_attempts=0
:ollama_wait
    timeout /t 2 /nobreak >nul
    set /a o_attempts+=1
    curl -s http://localhost:11434/api/tags >nul 2>&1
    if %ERRORLEVEL% == 0 goto ollama_ready
    if %o_attempts% geq 20 (
        echo  [WARNING] Ollama container took longer than expected to start.
        goto check_model
    )
    echo            Still waiting for Ollama... (%o_attempts%/20)
    goto ollama_wait

:ollama_ready
echo            [OK] Ollama is active on port 11434.
echo.

:check_model
:: Check and pull qwen in Ollama
echo            Checking Ollama for model 'qwen2.5:7b'...
curl -s http://localhost:11434/api/tags | findstr "qwen" >nul 2>&1
if %ERRORLEVEL% == 0 goto model_ready

echo.
echo  [INFO] Pulling 'qwen2.5:7b' inside the Ollama Docker container...
echo         This will take a few minutes depending on your internet (~4.7 GB).
echo.
docker-compose exec ollama ollama pull qwen2.5:7b
echo            [OK] Model 'qwen2.5:7b' pulled successfully.
goto model_done

:model_ready
echo            [OK] Model 'qwen2.5:7b' is ready in Ollama!

:model_done
echo.

:: ================================================================
:: STEP 4 — Start Python FastAPI Backend locally (NO Docker)
:: ================================================================
echo  [STEP 4/6]  Starting FastAPI backend locally...

netstat -ano | findstr ":8000 " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo            [OK] Backend already running on port 8000.
    goto start_frontend
)

:: Find python / venv
set PYTHON_CMD=python
if exist "%BACKENDDIR%\.venv\Scripts\python.exe" (
    set PYTHON_CMD=%BACKENDDIR%\.venv\Scripts\python.exe
) else if exist "%ROOT%venv\Scripts\python.exe" (
    set PYTHON_CMD=%ROOT%venv\Scripts\python.exe
)

cd /d "%BACKENDDIR%"
start "PitchLeaf  ^|  FastAPI Backend" cmd /k ""%PYTHON_CMD%" -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

echo            Waiting for FastAPI backend on port 8000...
set /a b_attempts=0
:backend_wait
    timeout /t 2 /nobreak >nul
    set /a b_attempts+=1
    curl -s http://localhost:8000/health >nul 2>&1
    if %ERRORLEVEL% == 0 goto backend_ready
    if %b_attempts% geq 20 (
        echo  [WARNING] FastAPI backend not responding yet.
        goto start_frontend
    )
    echo            Still waiting for backend... (%b_attempts%/20)
    goto backend_wait

:backend_ready
echo            [OK] FastAPI backend is UP at http://localhost:8000
echo.

:: ================================================================
:: STEP 5 — Start Next.js Frontend locally (NO Docker)
:: ================================================================
:start_frontend
echo  [STEP 5/6]  Starting PitchLeaf web frontend...

netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo            [OK] Frontend already running on port 3000.
    goto open_browser
)

cd /d "%WEBDIR%"
start "PitchLeaf  ^|  Next.js Dev Server" cmd /k "node dev.js"

echo            Waiting for frontend on port 3000...
set /a f_attempts=0
:frontend_wait
    timeout /t 2 /nobreak >nul
    set /a f_attempts+=1
    netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>&1
    if %ERRORLEVEL% == 0 goto frontend_ready
    if %f_attempts% geq 20 (
        echo  [WARNING] Frontend taking longer to start. Check terminal.
        goto open_browser
    )
    echo            Still waiting for frontend... (%f_attempts%/20)
    goto frontend_wait

:frontend_ready
echo            [OK] Frontend is UP at http://localhost:3000 and http://192.168.29.94:3000
echo.

:: ================================================================
:: STEP 6 — Open browser
:: ================================================================
:open_browser
echo  [STEP 6/6]  Opening PitchLeaf in your browser...
start http://localhost:3000
echo.
echo  ================================================================
echo   PitchLeaf is LIVE on Localhost and Network!
echo.
echo   Local Frontend  (Next.js)   -->  http://localhost:3000
echo   Network Address (Wi-Fi)     -->  http://192.168.29.94:3000
echo   Backend API     (FastAPI)   -->  http://localhost:8000 (0.0.0.0:8000)
echo   API Docs        (Swagger)   -->  http://localhost:8000/docs
echo   Ollama          (Docker)    -->  http://localhost:11434
echo.
echo   To stop Ollama:       docker-compose down
echo  ================================================================
echo.
pause
exit /b 0
