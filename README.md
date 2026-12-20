# Vocab Push

Около 5 пушей в день на iPhone: русское слово, по тапу румынский перевод.

- Страничка (PWA): `docs/`, опубликована на https://git-itmailbox.github.io/romtutworker/
- Отправщик: `sender/send.js` в Docker-контейнере. Каждые 10 минут с 9:00 до 21:00 (Europe/Warsaw)
  бросает кубик и с вероятностью 1/15 шлёт пуш. Расписание живёт только внутри контейнера:
  контейнер остановлен, значит ничего не запускается.

## Управление (из корня репозитория)

```bash
docker compose up -d --build
```

```bash
docker compose stop
```

```bash
docker compose logs -f
```

```bash
docker compose run --rm vocabpush node send.js --force
```

- `up -d --build`: запустить (или пересобрать после правки `send.js`).
- `stop`: остановить, пуши прекращаются полностью. `up -d` возобновляет.
- `logs -f`: лог отправок.
- `run --rm ... --force`: отправить пуш прямо сейчас.

Политика `restart: unless-stopped`: контейнер сам поднимается вместе с Docker Desktop, если его не
остановили вручную. Docker Desktop должен быть запущен, иначе пушей нет.

**Запускать только на одной машине** (Mac или Dell), иначе пуши придут дважды. На другой машине:
склонировать репозиторий, положить в `sender/` файлы `vapid.json` и `subscription.json` (их нет в git),
выполнить `docker compose up -d --build`. Образ собирается под архитектуру машины.

## Добавить слова

Дописать в `sender/words.json` строки вида `{"ru": "...", "ro": "..."}`. Перезапуск не нужен,
файл читается при каждой попытке (папка `sender/` подключена в контейнер как `/data`).
Шаблон заголовка, тело пуша и вероятность лежат в `sender/config.json`.

## Протухшая подписка

В логе появится строка `SUBSCRIPTION EXPIRED`. Открыть приложение на iPhone, нажать
Allow notifications, затем Copy и заменить содержимое `sender/subscription.json`.

## Логи

`sender/push.log` и `docker compose logs`: отправленные пуши и ошибки (пропуски не пишутся).

## Без Docker

`node sender/send.js` делает одну попытку (кубик и окно времени), `--loop` работает бесконечно.
Можно повесить первый вариант на cron, launchd или systemd-таймер раз в 10 минут.

## Секреты

`sender/vapid.json` (приватный VAPID-ключ) и `sender/subscription.json` не в git и не в образе. Потеряли vapid.json:
сгенерировать новые ключи, обновить публичный ключ в `docs/index.html` и заново подписать телефон.
