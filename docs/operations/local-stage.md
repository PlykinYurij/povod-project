# Локальная HTTPS-репетиция закрытого dev · E1-03

[План выпуска](release-plan.md) · [Проверка комплектов](artifacts.md)

Из корня репозитория запустите команду с двумя уже собранными комплектами для текущей системы. Возьмите полные SHA и SHA-256 манифестов из доверенной записи сборки. На Windows используется OpenSSL из Git for Windows по пути `C:/Program Files/Git/usr/bin/openssl.exe`.

```powershell
node scripts/artifact/local-stage.mjs $candidateDir $candidateSha $candidateManifestSha256 $priorDir $priorSha $priorManifestSha256
```

Скрипт проверяет оба комплекта и разворачивает их локально. Он сам создаёт временный TLS-сертификат и одноразовые данные для шлюза. Запросы к `app.invite.localhost` и `demo.invite.localhost` идут напрямую на loopback без изменения DNS или системного хранилища сертификатов. Анонимные запросы на четыре контрольных маршрута получают 401. После аутентификации главная, CSS и same-origin `/api/health` получают 200, а платформенный маршрут `/account` на гостевом хосте получает 404 приложения. Затем тот же шлюз переключается на предыдущий комплект и проверяет те же маршруты. Результат выводится в JSON. В обычном завершении и при ошибке скрипт останавливает дочерние процессы и удаляет выделенный временный каталог.

Чтобы посмотреть демо локально, запустите один проверенный комплект:

```powershell
node --env-file=.env scripts/artifact/local-stage.mjs --serve $candidateDir $candidateSha $candidateManifestSha256
```

Шлюз использует `LOCAL_STAGE_USERNAME` и `LOCAL_STAGE_PASSWORD` из [корневого .env](../../README.md#доступы-из-корневого-env). После проверок скрипт печатает локальный HTTPS-адрес, имя пользователя и путь к сертификату. При запуске без настроек шлюз генерирует временные данные доступа и показывает их в терминале. Проверьте TLS через `curl.exe --cacert <certificate> -u <username> <url>`; curl запросит пароль. Закройте стенд через Ctrl+C. Браузер может показать предупреждение о самоподписанном сертификате.

## Каталог с отдельной PostgreSQL

При работающем Docker Desktop и локальном образе `postgres:17.12-bookworm` добавьте флаг `--database` перед остальными аргументами:

```powershell
node --env-file=.env scripts/artifact/local-stage.mjs --database --serve $candidateDir $candidateSha $candidateManifestSha256
node scripts/artifact/local-stage.mjs --database $candidateDir $candidateSha $candidateManifestSha256 $priorDir $priorSha $priorManifestSha256
```

Создаётся временная БД на свободном loopback-порту. SQL миграций читается из проверенного API-комплекта. Runtime-роль получает чтение трёх таблиц каталога. База и пароль создаются на один запуск; обычный PostgreSQL разработки не используется. По основному адресу шлюза `GET /api/v1/templates` возвращает каталог после входа и `401` для анонимного запроса. Для репетиции с двумя комплектами каждый получает свою БД, поэтому этот прогон не проверяет совместимость отката с одной мигрированной базой.

Прямые порты приложений доступны другим процессам на этом компьютере. Полная приёмка закрытого dev всё ещё требует тестовых медиа, воркеров, почты и сценария опубликованного приглашения с RSVP.
