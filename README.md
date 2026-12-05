# Dentclub — Klinik Yönetim Uygulaması

Dentclub Diş Polikliniği için randevu, hasta kaydı, anamnez, diş şeması, tedavi planı, onam, seans, laboratuvar, ödeme takibi ve hatırlatmaları tek yerde toplayan web + mobil uygulama.

- İş takibi: Jira projesi **DENT** (enigma-01.atlassian.net)
- Kapsam: "Dentclub Diş Polikliniği Uygulaması – Kapsam, Roller, Ekranlar ve Plan" dokümanı
- Çalışma kuralları: [CONTRIBUTING.md](CONTRIBUTING.md)

## Yapı

| Klasör | İçerik |
|---|---|
| `apps/web` | Klinik web paneli (Vite + React; `pnpm --filter @dentclub/web build:demo` örnek verili önizleme üretir) |
| `apps/api` | API (NestJS, Drizzle ORM, PostgreSQL) |
| `apps/mobile` | Hekim ve hasta mobil uygulamaları (React Native, DENT-13) |
| `packages/shared` | Ortak tipler, roller ve yetki matrisi |

## Kurulum

Gerekenler: Node.js 22+, pnpm 10, Docker (ya da yerel PostgreSQL 16).

```bash
pnpm install
docker compose up -d                        # PostgreSQL
cp apps/api/.env.example apps/api/.env      # JWT_SECRET ve yönetici bilgilerini değiştirin
pnpm --filter @dentclub/api db:migrate      # tabloları oluşturur
pnpm --filter @dentclub/api db:seed         # ünitler, işlem süreleri, ilk yönetici
pnpm dev                                    # web: http://localhost:3000  api: http://localhost:4000/api
```

## Komutlar

| Komut | Açıklama |
|---|---|
| `pnpm dev` | Tüm uygulamaları geliştirme modunda çalıştırır |
| `pnpm test` | Testler (API testleri için PostgreSQL açık olmalı) |
| `pnpm typecheck` | Tip kontrolü |
| `pnpm build` | Üretim derlemesi |

## API

| Uç nokta | Açıklama |
|---|---|
| `GET /api/health` | Servis ve veritabanı durumu (giriş gerekmez) |
| `POST /api/auth/login` | `{ email, password }` → `{ token, user }` |
| `GET /api/auth/me` | Oturumdaki kullanıcı, rolü ve yetkileri |
