@echo off
chcp 65001 >nul
title Circuit Line - Web & Android APK Guncelleyici

:menu
cls
echo ========================================================
echo      CIRCUIT LINE - TEK TIKLA WEB & APK GUNCELLEYICI
echo ========================================================
echo.
echo   [1] Web surumunu GitHub Pages'e guncelle (git push)
echo   [2] Android Release APK senkronize et ve derle
echo   [3] IKISINI BIRDEN guncelle (Web + Android APK)
echo   [4] Cikis
echo.
set /p secim="Seciminiz (1-4): "

if "%secim%"=="1" goto deploy_web
if "%secim%"=="2" goto build_apk
if "%secim%"=="3" goto deploy_both
if "%secim%"=="4" exit /b 0
goto menu

:deploy_web
call :do_web
pause
goto menu

:build_apk
call :do_apk
pause
goto menu

:deploy_both
call :do_web
if errorlevel 1 (
  echo [UYARI] Web guncellemesi tamamlanamadi, APK derlemeye geciliyor...
)
call :do_apk
pause
goto menu

:do_web
echo.
echo --- [WEB] GitHub Pages Guncelleniyor ---
cd /d "D:\Circuit Line Game Files"
git add index.html style.css game.js manifest.json assets/ .github/ .gitignore guncelle_web_ve_apk.bat
git diff --cached --quiet
if not errorlevel 1 (
  echo Degisiklik bulunamadi, yine de push kontrol ediliyor...
  goto :do_web_push
)
set "msg="
set /p msg="Commit mesaji (bos birakilirsa 'Update Circuit Line'): "
if "%msg%"=="" set "msg=Update Circuit Line"
git commit -m "%msg%"
if errorlevel 1 (
  echo [HATA] Git commit basarisiz oldu!
  exit /b 1
)
:do_web_push
git push -u origin main
if errorlevel 1 (
  echo [HATA] GitHub'a gonderilemedi. GitHub girisi veya repo olusturulmasi gerekebilir.
  exit /b 1
)
echo [TAMAM] GitHub Pages yaklasik 30 saniye icinde guncellenecek:
echo         https://ardaahs.github.io/circuit-line/
exit /b 0

:do_apk
echo.
echo --- [ANDROID] Capacitor Sync & Release APK Derleniyor ---
powershell -ExecutionPolicy Bypass -File "D:\CircuitLineApp\sync-web.ps1"
if errorlevel 1 (
  echo [HATA] sync-web.ps1 basarisiz!
  exit /b 1
)
cd /d "D:\CircuitLineApp\android"
call gradlew.bat assembleRelease
if errorlevel 1 (
  echo [HATA] Gradle assembleRelease basarisiz!
  exit /b 1
)
echo.
echo [TAMAM] Yeni imzali Release APK hazir:
echo         D:\CircuitLineApp\android\app\build\outputs\apk\release\app-release.apk
exit /b 0
