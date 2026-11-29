# E5-02 · Аудит npm

На базе `a350242` полный `npm audit` и аудит с `--omit=dev` сообщили по три high-записи. Все относятся к одной цепочке `prisma@7.10.1 → @prisma/config@7.10.1 → effect@3.20.0`. В исходниках web, API и скриптах нет собственных импортов Effect и передачи входных данных запроса в шаблоны Effect. Аудит пакетов фиксирует версию зависимости. Он сам по себе не устанавливает достижимость проблемы через HTTP. [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw)

`@prisma/config` закрепляет Effect на `3.20.0`. Адресный npm override обновляет только Effect под `@prisma/config` до `3.22.1`. Версии Prisma и API Prisma Client сохраняются. Lockfile пересчитан командой `npm update effect --package-lock-only --ignore-scripts --no-audit`. После неё `npm audit --omit=dev` сообщил 0 предупреждений. Критерии совместимости включают чистую установку, генерацию Prisma Client, миграции, сборку и серверные проверки.
