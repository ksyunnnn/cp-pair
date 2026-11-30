#!/bin/sh
# README の紹介の動く画像（docs/demo/pick-to-result.webp）を録り直す。手順は README の「紹介の動く画像の撮り直し方」。
#   npm run dev -- --port 5199   （別のターミナルで先に起動しておく）
#   sh scripts/demo.sh
# ブラウザは画面に出さない。録画の途中のファイルは .playwright-cli/demo/ に残る（追跡しない）。
# どのディレクトリから実行しても、リポジトリの直下で動く。
set -eu
cd "$(dirname "$0")/.."

CLI="npx -y @playwright/cli@latest"
WORK=.playwright-cli/demo
OUT=docs/demo/pick-to-result.webp

mkdir -p "$WORK"
rm -f "$WORK"/raw*.webm

# 途中で失敗しても、録画を止めてブラウザを閉じる。残ると、次の実行が古いブラウザにつながる。
# open は、開発サーバーにつながらないときも、ブラウザを開いたまま失敗する
RECORDING=0
cleanup() {
  if [ "$RECORDING" = 1 ]; then $CLI video-stop >/dev/null 2>&1 || true; fi
  $CLI close >/dev/null 2>&1 || true
}
trap cleanup EXIT

$CLI open http://localhost:5199/
$CLI resize 390 844
$CLI run-code --filename=scripts/demo-setup.js
$CLI video-start "$WORK/raw.webm" --size 390x844 --fps 25
RECORDING=1
$CLI run-code --filename=scripts/demo-record.js
$CLI video-stop
RECORDING=0
cleanup
trap - EXIT

sh scripts/demo-encode.sh "$WORK/raw.webm" "$OUT"
