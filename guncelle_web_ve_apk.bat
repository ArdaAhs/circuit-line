@echo off
chcp 65001 >nul
title Circuit Line - 3 Platform Guncelleyici (Web + Android APK + iOS IPA)

:menu
cls
echo ====================================================================
echo     CIRCUIT LINE - TEK TIKLA WEB + ANDROID APK + iOS IPA GUNCELLEYICI
echo ====================================================================
echo.
echo   [1] Web + iOS .ipa Guncelle (GitHub Push -> Pages + Cloud iOS Build)
echo   [2] Sadece Android Release APK Derle (Capacitor Sync + Gradle)
echo   [3] HEPSINI GUNCELLE (Android APK + Web + iOS .ipa)
echo   [4] Son iOS .ipa Dosyasini Bilgisayara Indir (ios-builds\)
echo   [5] Cikis
echo.
set "secim="
set /p secim="Seciminiz (1-5): "

if "%secim%"=="1" goto deploy_web_ios
if "%secim%"=="2" goto build_apk
if "%secim%"=="3" goto deploy_all
if "%secim%"=="4" goto download_ipa_only
if "%secim%"=="5" exit /b 0
goto menu

:deploy_web_ios
call :do_push_web_and_ios
pause
goto menu

:build_apk
call :do_apk
pause
goto menu

:deploy_all
call :do_apk
if errorlevel 1 (
  echo [UYARI] Android APK derlemesinde hata olustu, yine de GitHub push deneniyor...
)
call :do_push_web_and_ios
if errorlevel 1 (
  pause
  goto menu
)
echo.
echo [INFO] Bulut macOS iOS .ipa derlemesi GitHub Actions uzerinde baslatildi (~2-4 dk).
echo        Direkt indirme linki (her guncellemede otomatik yenilenir):
echo        https://github.com/ArdaAhs/circuit-line/releases/download/latest-ios/CircuitLine-iOS.ipa
echo.
set "dl_now="
set /p dl_now="Bulut derlemesi bitince CircuitLine-iOS.ipa otomatik indirilsin mi? (E/H): "
if /i "%dl_now%"=="E" call :do_wait_and_download_ipa
pause
goto menu

:download_ipa_only
call :do_download_ipa_direct
pause
goto menu

:do_push_web_and_ios
echo.
echo --- [WEB + iOS] GitHub'a Gonderiliyor (Pages + macOS .ipa Build) ---
cd /d "D:\Circuit Line Game Files"
git add index.html style.css haptics.js game.js manifest.json assets/ package.json package-lock.json capacitor.config.json ios/ .github/ .gitignore guncelle_web_ve_apk.bat
git diff --cached --quiet
if not errorlevel 1 (
  echo Degisiklik bulunamadi, yine de push kontrol ediliyor...
  goto :do_git_push
)
set "msg="
set /p msg="Commit mesaji (bos birakilirsa otomatik tarihli mesaj): "
if "%msg%"=="" set "msg=Update Circuit Line (%date% %time:~0,5%)"
git commit -m "%msg%"
if errorlevel 1 (
  echo [HATA] Git commit basarisiz oldu!
  exit /b 1
)
:do_git_push
git push -u origin main
if errorlevel 1 (
  echo [HATA] GitHub'a gonderilemedi. Internet veya GitHub girisini kontrol edin.
  exit /b 1
)
echo.
echo [TAMAM] GitHub'a basariyla gonderildi!
echo   - Web (GitHub Pages ~30 sn):  https://ardaahs.github.io/circuit-line/
echo   - iOS .ipa (~2-4 dk):         https://github.com/ArdaAhs/circuit-line/releases/download/latest-ios/CircuitLine-iOS.ipa
echo   - Derleme Takibi:             https://github.com/ArdaAhs/circuit-line/actions
exit /b 0

:do_apk
echo.
echo --- [ANDROID] Capacitor Sync & Imzali Release APK Derleniyor ---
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
echo [TAMAM] Yeni imzali Android Release APK hazir:
echo         D:\CircuitLineApp\android\app\build\outputs\apk\release\app-release.apk
exit /b 0

:do_wait_and_download_ipa
echo.
echo --- [iOS] GitHub Actions macOS derlemesi bekleniyor ---
where gh >nul 2>&1
if not errorlevel 1 (
  gh run watch --repo ArdaAhs/circuit-line --exit-status
) else (
  powershell -NoProfile -Command "$ErrorActionPreference='Stop'; Start-Sleep -Seconds 8; for($i=0;$i -lt 40;$i++){ $runs=(Invoke-RestMethod -Headers @{'User-Agent'='CircuitLineUpdater'} 'https://api.github.com/repos/ArdaAhs/circuit-line/actions/workflows/build-ios-ipa.yml/runs?per_page=1').workflow_runs; if($runs.Count -gt 0){ $r=$runs[0]; Write-Host ('  Durum: ' + $r.status + ' / ' + $r.conclusion); if($r.status -eq 'completed'){ if($r.conclusion -eq 'success'){ exit 0 } else { exit 1 } } } Start-Sleep -Seconds 15 }; exit 1"
)
if errorlevel 1 (
  echo [UYARI] Otomatik bekleme zaman asimina ugradi veya derleme hata verdi.
  echo         Kontrol: https://github.com/ArdaAhs/circuit-line/actions
  exit /b 1
)
call :do_download_ipa_direct
exit /b %errorlevel%

:do_download_ipa_direct
echo.
echo --- [iOS] CircuitLine-iOS.ipa Indiriliyor ---
if not exist "D:\Circuit Line Game Files\ios-builds" mkdir "D:\Circuit Line Game Files\ios-builds"
powershell -NoProfile -Command "Invoke-WebRequest -Uri 'https://github.com/ArdaAhs/circuit-line/releases/download/latest-ios/CircuitLine-iOS.ipa' -OutFile 'D:\Circuit Line Game Files\ios-builds\CircuitLine-iOS.ipa'"
if errorlevel 1 (
  echo [HATA] .ipa indirilemedi. Release henuz hazir degilse 1-2 dk sonra tekrar deneyin:
  echo        https://github.com/ArdaAhs/circuit-line/releases/download/latest-ios/CircuitLine-iOS.ipa
  exit /b 1
)
echo [TAMAM] CircuitLine-iOS.ipa indirildi:
echo         D:\Circuit Line Game Files\ios-builds\CircuitLine-iOS.ipa
exit /b 0
