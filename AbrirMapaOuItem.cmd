@echo off
setlocal
pushd "%~dp0"
node ".\tools\pick.mjs"
if errorlevel 1 pause
popd
