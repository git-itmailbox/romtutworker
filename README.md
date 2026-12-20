# Vocab Push

Около 5 пушей в день на iPhone: русское слово, по тапу румынский перевод.

- Страничка (PWA): `docs/`, опубликована на https://git-itmailbox.github.io/romtutworker/
- Отправщик: `sender/send.js`, запускается через launchd каждые 10 минут с 9:00 до 21:00 (Europe/Warsaw) и шлёт пуш с вероятностью 1/15.

## Добавить слова

Дописать в `sender/words.json` строки вида `{"ru": "...", "ro": "..."}`. Перезапуск не нужен.
Шаблон заголовка, тело пуша и вероятность лежат в `sender/config.json`.

## Отправить пуш сейчас

```bash
~/.nvm/versions/node/v22.22.2/bin/node sender/send.js --force
```

## Протухшая подписка

В `sender/push.log` появится строка `SUBSCRIPTION EXPIRED`. Открыть приложение на iPhone, нажать
Allow notifications, затем Copy и заменить содержимое `sender/subscription.json`.

## Логи

- `sender/push.log`: отправленные пуши и ошибки (пропуски не пишутся).
- `sender/launchd.log`: stdout и stderr от launchd.

## Расписание

Файл `launchd/com.romtutworker.vocabpush.plist`, установлен в `~/Library/LaunchAgents/`.

```bash
launchctl bootout gui/$(id -u)/com.romtutworker.vocabpush
```

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.romtutworker.vocabpush.plist
```

Первая команда останавливает, вторая запускает снова. Если Node обновится через nvm, поправить путь к node в plist.

## Секреты

`sender/vapid.json` (приватный VAPID-ключ) и `sender/subscription.json` не в git. Потеряли vapid.json:
сгенерировать новые ключи, обновить публичный ключ в `docs/index.html` и заново подписать телефон.

## Контейнер (Mac или Dell)

Альтернатива launchd: тот же `send.js` в режиме `--loop` внутри Docker. Он просыпается каждые 10 минут
и применяет те же правила (окно 9:00–21:00 по Варшаве, вероятность из `config.json`).
Данные (`vapid.json`, `subscription.json`, `words.json`, `config.json`, лог) в образ не входят и
подключаются томом из папки `sender/`.

**Запускать только на одной машине**, иначе пуши придут дважды. На Mac сначала остановить launchd:

```bash
launchctl bootout gui/$(id -u)/com.romtutworker.vocabpush
```

Запуск из корня репозитория (на Dell нужно склонировать репозиторий и скопировать туда
`sender/vapid.json` и `sender/subscription.json`):

```bash
docker compose up -d --build
```

```bash
docker compose logs -f
```

```bash
docker compose run --rm vocabpush node send.js --force
```

```bash
docker compose down
```

Образ собирается под архитектуру машины (arm64 на Mac, amd64 на Dell), поэтому собирать его на той машине, где он работает.
