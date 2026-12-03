#!/bin/bash
# Записывает токен бота заявок на сервер. Токен не показывается на экране, не сохраняется на этом компьютере
# и не попадает в историю команд: он вводится здесь и уходит на сервер по SSH через стандартный ввод.
#   bash wellness/tools/set-bot-token.sh
# После записи служба заявок перезапускается, а скрипт печатает имя бота и команду /setup для группы.
set -euo pipefail
VPS="${VPS_USER:-root}@${VPS_HOST:-62.238.59.42}"
printf 'Токен бота из @BotFather (ввод не отображается): '; IFS= read -rs TOKEN; echo
[[ "$TOKEN" =~ ^[0-9]{6,12}:[A-Za-z0-9_-]{30,}$ ]] || { echo "Это не похоже на токен бота: он выглядит как 123456789:AA…"; exit 1; }
printf '%s\n' "$TOKEN" | ssh -o BatchMode=yes -o ConnectTimeout=20 "$VPS" 'set -e; IFS= read -r T; O=/opt/erkak-wellness; umask 077; touch "$O/.env"
  grep -v -E "^#? *TELEGRAM_BOT_TOKEN" "$O/.env" > "$O/.env.tmp" || true; printf "TELEGRAM_BOT_TOKEN=%s\n" "$T" >> "$O/.env.tmp"; mv "$O/.env.tmp" "$O/.env"; chmod 600 "$O/.env"
  systemctl restart erkak-wellness; sleep 2
  if grep -q tg-info "$O/leads.mjs"; then set -a; . "$O/.env"; set +a; cd "$O" && /usr/bin/node leads.mjs tg-info
  else echo "Токен записан. На сервере ещё старая версия сервиса заявок: сначала ./deploy.sh wellness."; fi'
unset TOKEN
