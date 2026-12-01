# Повод

Сервис сайтов-приглашений. Владелец создаёт черновик и отправляет заявку. Администратор публикует приглашение, по которому гости отправляют RSVP.

## Локальная разработка на Windows

Нужны PowerShell, Git, Node.js **26.13.0**, npm **11.20.0** и запущенный Docker Desktop с Linux engine для PostgreSQL. Все команды ниже выполняются из корня репозитория.

```powershell
node --version
npm --version
npm ci
```

При первом запуске создайте настройки PostgreSQL и корневой файл доступа:

```powershell
node scripts/local-db.mjs init
node scripts/local-access-env.mjs
```

Если `infra/local/.env.local` уже существует, пропустите `init`. Скрипт доступа создаёт новый [корневой .env](.env) один раз и сохраняет существующий файл. Оба файла игнорируются Git. Docker и команды БД используют `infra/local/.env.local`. Если рабочие параметры PostgreSQL изменились, обновите соответствующие поля в корневом файле для подключения через WebStorm.

Запустите PostgreSQL, примените миграции и запустите API:

```powershell
node scripts/local-db.mjs up
node scripts/local-db.mjs check
npm run db:migrate:dev
npm run dev:api:database
```

В другом терминале запустите frontend:

```powershell
npm run dev:web
```

- [Сайт](http://127.0.0.1:3000/) и [вход](http://127.0.0.1:3000/login).
- [Swagger](http://127.0.0.1:3001/api/docs).
- `Invoke-RestMethod http://127.0.0.1:3001/health` проверяет процесс API. `Invoke-RestMethod http://127.0.0.1:3001/api/v1/templates` проверяет чтение каталога из PostgreSQL. При ошибке «База данных не настроена» проверьте, что API запущен через `npm run dev:api:database`.
- Порт PostgreSQL из `LOCAL_PG_PORT` предназначен для SQL-клиента. Подключение в WebStorm описано в [инструкции PostgreSQL](docs/operations/local-postgres.md).

### Доступы из корневого .env

| Где используются | Логин | Пароль |
| --- | --- | --- |
| Кабинет в локальной разработке | `LOCAL_APP_EMAIL` | `LOCAL_APP_PASSWORD` |
| PostgreSQL для разработки | `LOCAL_DEV_DB_USER` | `LOCAL_DEV_PASSWORD` |
| PostgreSQL для тестов | `LOCAL_TEST_DB_USER` | `LOCAL_TEST_PASSWORD` |
| HTTPS-шлюз локального стенда | `LOCAL_STAGE_USERNAME` | `LOCAL_STAGE_PASSWORD` |

В WebStorm задайте хост `LOCAL_DB_HOST`, порт `LOCAL_PG_PORT` и имя базы, совпадающее с именем соответствующей роли. Служебный пароль bootstrap остаётся в конфигурации Docker и для входа в приложение и WebStorm не нужен.

Значения `LOCAL_APP_EMAIL` и `LOCAL_APP_PASSWORD` предназначены для самостоятельной регистрации тестового пользователя. Откройте [регистрацию](http://127.0.0.1:3000/register), заполните форму и возьмите код из самого свежего подходящего JSON в каталоге `.local-mail` в корне. Повторный вход использует уже созданный аккаунт. Если у вас есть свой локальный аккаунт, можно записать его данные в эти поля. [Локальная почта и восстановление](docs/operations/web-identity.md)

Для входа в [админку](http://127.0.0.1:3000/admin/projects) сначала получите UUID своего подтверждённого аккаунта из поля `user.id` ответа `GET /api/v1/auth/session` в браузере с активной сессией. Назначьте роль, подставив UUID:

```powershell
node scripts/admin-role.mjs grant dev USER_UUID
```

Используйте те же email и пароль. Отзыв роли и проверка прав описаны в [инструкции администратора](docs/operations/admin-access.md).

### Фото, воркеры и проверки

Для фото настройте отдельное приватное S3-совместимое хранилище. В окружении API и воркера задайте `MEDIA_S3_ENDPOINT`, `MEDIA_S3_REGION`, `MEDIA_S3_BUCKET` и отдельные ключи SDK. Значения можно хранить в корневом `.env` и передать API и воркеру в их терминалах через `node --env-file=.env scripts/api-dev.mjs` и `node --env-file=.env scripts/photo-worker-dev.mjs` соответственно. Сначала выполните `npm run build --workspace @povod/api` для воркера. [Хранилище фото](docs/operations/photo-storage.md)

Воркер истечения публикаций запускается из сборки API. Для стандартной локальной БД его подключение можно получить без вывода строки подключения:

```powershell
npm run build --workspace @povod/api
$previousDatabaseUrl = $env:DATABASE_URL
$env:DATABASE_URL = node --input-type=module -e "import { localDatabaseUrl } from './scripts/local-database-url.mjs'; console.log(localDatabaseUrl('dev'))"
try { npm run worker:publication-expiry --workspace=@povod/api }
finally { $env:DATABASE_URL = $previousDatabaseUrl }
```

```powershell
npm run typecheck
npm run build
npm test
npm run db:migrate:test
npm run test:database
```

Для остановки web, API и воркеров нажмите Ctrl+C в соответствующих терминалах. `node scripts/local-db.mjs stop` останавливает PostgreSQL с сохранением данных.

## Закрытый dev-стенд на этом компьютере

Это **локальный HTTPS-стенд** для готового комплекта. Базовый режим проверяет главную, статику, закрытый вход и `/api/health`. Режим с отдельной временной PostgreSQL дополнительно открывает чтение каталога по `/api/v1/templates`. Для кабинета, публикаций, медиа, RSVP и почты используйте запуск разработки выше.

1. Используйте готовый Windows-комплект либо соберите новый на чистом коммите. Сохраните из результата `output`, `sha` и `manifestSha256`. Для чужого комплекта берите SHA и хеш из доверенного отчёта сборки.
2. Запустите шлюз с корневым `.env`. На Windows скрипт использует OpenSSL из Git for Windows по пути `C:/Program Files/Git/usr/bin/openssl.exe`.
3. Откройте напечатанный URL `https://127.0.0.1:<порт>/`. В диалоге браузера используйте поля `LOCAL_STAGE_USERNAME` и `LOCAL_STAGE_PASSWORD`. Сертификат временный и самоподписанный. Для проверки через CLI можно указать его путь из поля `certificate`.

```powershell
npm run artifact:create
$candidateDir = Read-Host 'output'
$candidateSha = Read-Host 'sha'
$candidateDigest = Read-Host 'manifestSha256'
node --env-file=.env scripts/artifact/local-stage.mjs --serve $candidateDir $candidateSha $candidateDigest
```

Для проверки каталога запустите Docker Desktop, проверьте `docker version` в этом терминале и наличие локального образа `postgres:17.12-bookworm`. Если Docker Desktop установлен, но команда не найдена, откройте новый терминал после перезапуска WebStorm. Затем выполните:

```powershell
node --env-file=.env scripts/artifact/local-stage.mjs --database --serve $candidateDir $candidateSha $candidateDigest
```

Откройте `/api/v1/templates` по адресу шлюза. Стенд применяет миграции из выбранного комплекта и даёт экземпляру API доступ только на чтение каталога. База разработки, её учётные данные и данные из неё при этом не используются.

`curl.exe --cacert <certificate> -u <username> <url>` запрашивает пароль интерактивно. Остановите стенд через Ctrl+C. Для учения с переключением версий нужны два комплекта. [Команда репетиции и ожидаемые статусы](docs/operations/local-stage.md)

[План выпуска](docs/operations/release-plan.md) · [Продукт и backlog](docs/product/README.md) · [Архитектура](docs/architecture/README.md) · [CI](docs/operations/ci.md) · [Правила проекта](AGENTS.md)
