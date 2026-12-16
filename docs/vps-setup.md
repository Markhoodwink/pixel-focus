# Настройка VPS для сервера синхронизации PixelFocus

Пошаговая разовая настройка Ubuntu 24.04 (1 ГБ RAM, Node.js 22) для домена `https://focus.mark-kun.ru`.

## 1. Подготовка директории и переменных окружения

```bash
sudo mkdir -p /opt/pixel-focus
sudo chown -R $USER:$USER /opt/pixel-focus
git clone <URL_ВАШЕГО_РЕПОЗИТОРИЯ> /opt/pixel-focus
cd /opt/pixel-focus
```

Создайте файл `/opt/pixel-focus/server/.env`:

```env
NODE_ENV=production
HOST=127.0.0.1
PORT=3010
SYNC_TOKEN=сгенерируйте_длинный_случайный_токен
DATA_FILE=/opt/pixel-focus/server/data/runtime/store.json
```

Сгенерировать надёжный токен можно командой:

```bash
openssl rand -hex 32
```

Убедитесь, что в директории `/opt/pixel-focus/server/data/runtime` есть права на запись у пользователя, под которым запускается PM2.

## 2. Первичная сборка и запуск через PM2

На сервере с 1 ГБ RAM используйте `--omit=dev` для продакшен-установки после сборки или соберите `shared` и `server` без нативных компиляторов (нативные C++-зависимости в `server/` не используются):

```bash
cd /opt/pixel-focus
npm ci
npm run build --workspace=@pixel-focus/shared
npm run build --workspace=@pixel-focus/server
```

Запуск процесса через PM2 с жёстким лимитом памяти `200M`:

```bash
cd /opt/pixel-focus/server
set -a && source .env && set +a
pm2 start dist/index.js --name pixel-focus --max-memory-restart 200M
pm2 save
pm2 startup
```

## 3. Скрипт автообновления `/usr/local/bin/update-focus`

Скрипт перед `git pull --ff-only origin main` выполняет `git reset --hard HEAD`, чтобы безопасно сбросить случайный дрейф отслеживаемых файлов (например, `package-lock.json` после `npm install`) без затрагивания игнорируемых `.env` и `server/data/runtime/`.

Создайте скрипт `/usr/local/bin/update-focus` (укажите фактический путь репозитория на сервере, например `/var/www/pixel-focus` или `/opt/pixel-focus`):

```bash
sudo tee /usr/local/bin/update-focus > /dev/null <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

cd /var/www/pixel-focus
git reset --hard HEAD
git pull --ff-only origin main
npm ci --workspaces --include-workspace-root
npm run build --workspace=@pixel-focus/shared
npm run build --workspace=@pixel-focus/server

cd /var/www/pixel-focus/server
set -a
source .env
set +a

if pm2 describe pixel-focus > /dev/null 2>&1; then
  pm2 restart pixel-focus --update-env
else
  pm2 start dist/index.js --name pixel-focus --max-memory-restart 200M
fi
pm2 save
EOF

sudo chmod +x /usr/local/bin/update-focus
```

## 4. Конфигурация Nginx (`focus.mark-kun.ru`)

Создайте файл `/etc/nginx/sites-available/focus.mark-kun.ru`:

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 80;
    server_name focus.mark-kun.ru;

    location / {
        proxy_pass http://127.0.0.1:3010;
        proxy_http_version 1.1;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }
}
```

Активируйте конфиг и выпустите TLS-сертификат Let's Encrypt:

```bash
sudo ln -s /etc/nginx/sites-available/focus.mark-kun.ru /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d focus.mark-kun.ru
```

## 5. Секреты GitHub Actions

В настройках репозитория (`Settings → Secrets and variables → Actions`) добавьте:
- `VPS_HOST` — IP-адрес или домен VPS
- `VPS_USER` — имя пользователя SSH
- `VPS_SSH_KEY` — приватный SSH-ключ для доступа к VPS

После настройки каждый пуш в ветку `main` автоматически:
1. Прогонит тесты, проверку типов, линтер и сборку всех воркспейсов.
2. Сбросит возможный дрейф отслеживаемых файлов на VPS (`git -C /var/www/pixel-focus reset --hard HEAD`), обновит сервер через `/usr/local/bin/update-focus` и проверит `https://focus.mark-kun.ru/api/health`.
3. Соберёт и протестирует Android APK (`PixelFocus-v<версия>-android.apk`) и портативный Windows EXE (`PixelFocus-v<версия>-win-portable.exe`).
4. Опубликует GitHub Release с описанием изменений на русском языке и отправит уведомление в `https://ntfy.sh/agent_work` со ссылкой на релиз (или приоритетное оповещение при ошибке).
