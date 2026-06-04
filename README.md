# Pronostic 2026

Aplicatie Next.js pentru un singur concurs de predictii dedicat Cupei Mondiale 2026.

## Stack

- Next.js 16 App Router, React 19, TypeScript si Tailwind CSS 4
- Componente UI in stil shadcn/ui
- PostgreSQL Neon si Prisma 6
- Better Auth cu email si parola
- Endpoint-ul public JSON ESPN si Vercel Cron
- Vitest pentru logica de business

## Configurare locala

1. Copiaza `.env.example` in `.env` si completeaza valorile.
2. Creeaza baza de date si aplica migrarea:

```bash
npx prisma migrate deploy
npm run prisma:seed
```

3. Porneste aplicatia:

```bash
npm run dev
```

Seed-ul initializeaza concursul. Daca `ADMIN_EMAIL` si `ADMIN_PASSWORD` sunt definite, creeaza si primul administrator.

## Variabile obligatorii

- `DATABASE_URL`: conexiunea PostgreSQL, preferabil URL-ul pooled oferit de Neon
- `DATABASE_URL_UNPOOLED`: conexiunea directa Neon folosita de migrarile Prisma
- `BETTER_AUTH_SECRET`: secret aleator de minimum 32 caractere
- `BETTER_AUTH_URL`: URL-ul aplicatiei
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`: contul administrator initial
- `CRON_SECRET`: protejeaza endpoint-ul `/api/cron/sync`

Pe Vercel, comanda `vercel-build` genereaza clientul Prisma, aplica migrarile,
ruleaza seed-ul idempotent si apoi construieste aplicatia. Cron-ul automat ruleaza
zilnic la `05:00 UTC`, compatibil cu planul Hobby; sincronizarea manuala ramane
disponibila permanent in panoul administratorului.

## Comenzi

```bash
npm run lint
npm test
npm run build
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

## Reguli implementate

- Inscriere publica numai inainte de deadline
- Campioana aleasa o singura data, inainte de startul turneului
- Predictii editabile pana la `kickoffUtc - 1 ora`
- 3 puncte pentru scor exact, 1 pentru rezultat corect, 10 pentru campioana
- Clasament cu egalitati si departajare dupa scoruri exacte si rezultate corecte
- Toate datele sunt stocate UTC si afisate in `Europe/Bucharest`
- Sincronizarea importa toate cele 104 meciuri World Cup din endpoint-ul public ESPN
- Rezultatele manuale nu sunt suprascrise de sincronizarea ESPN
