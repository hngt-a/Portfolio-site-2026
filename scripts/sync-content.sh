#!/bin/bash
# vault の Site/ と、Studio の縮小済み画像を、サイトのリポジトリに写す（正本は vault と Studio）
set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
rsync -a --delete --exclude '.DS_Store' --exclude 'README.md' "$HOME/brain/Site/" "$REPO/content/"
rsync -a --delete --exclude '.DS_Store' "$HOME/Studio/Works/_site-images-web/" "$REPO/public/site-images/"
