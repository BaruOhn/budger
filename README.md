# Budger

Webová aplikace pro správu osobních financí. Vznikla jako diplomová práce na Univerzitě Palackého v Olomouci.

Budger eviduje příjmy a výdaje, hlídá rozpočty, sleduje spoření a s pomocí maskota jezevce vysvětluje základy hospodaření s penězi.

- **Transakce** – ruční zápis i import výpisu z banky (Air Bank, Česká spořitelna, ČSOB, univerzální CSV) s návrhem kategorií a štítků
- **Rozpočty** – měsíční limity celkem i po kategoriích, převod do dalšího měsíce
- **Spoření** – cíle, pravidelné vklady a odhad, kdy se cíl splní
- **Pravidelné platby** – nájem, předplatné nebo výplata se zapisují samy
- **Historie** – porovnání let, měsíců a kategorií
- **Sdílené peněženky** – pozvání dalších členů QR kódem
- **Průvodce a tipy** – základy hospodaření podle webu ČNB Peníze na útěku
- **Asistent** – odpovědi nad vlastními daty (volitelné, potřebuje jazykový model)

## Rychlé spuštění

Potřebuješ [Docker](https://docs.docker.com/get-started/get-docker/) s Docker Compose 2.24 nebo novějším a připojení k internetu pro první sestavení. Nic dalšího se neinstaluje ani nenastavuje.

```bash
git clone https://github.com/BaruOhn/budger.git
cd budger
docker compose up --build
```

První sestavení trvá několik minut. Až se u služby `app` objeví `Ready`, otevři:

| Co                 | Adresa                  |
| ------------------ | ----------------------- |
| Aplikace           | <http://localhost:3000> |
| Testovací schránka | <http://localhost:8025> |

### Demo účty

Při prvním spuštění se vytvoří dva účty s ukázkovými daty:

| Účet                          | E-mail           | Heslo        |
| ----------------------------- | ---------------- | ------------ |
| Demo Uživatel (hlavní ukázka) | `test@budger.cz` | `Test123456` |
| Jana Nováková                 | `jana@budger.cz` | `Test123456` |

Demo Uživatel má soukromou peněženku a s Janou sdílí peněženku Společná domácnost. Ve sdílené peněžence jsou záznamy obou s jejich avatary a po prvním přihlášení karta novinek se změnami, které Jana udělala v posledních dnech. Peněženky přepíná nabídka pod logem. Celá ukázková data vrátí do původního stavu `DEMO_SEED_RESET=true` v `.env`.

### Obnova hesla bez poštovního serveru

E-maily aplikace zachytí testovací schránka [Mailpit](https://mailpit.axllent.org/), nikam se neodesílají. Zadej na přihlášení **Nepamatuješ si heslo?** a e-mail s odkazem otevři na <http://localhost:8025>.

## Nastavení

Všechny hodnoty jsou nepovinné. Kdo chce něco změnit, zkopíruje vzor a upraví ho; význam každé proměnné je popsaný přímo v něm.

```bash
cp .env.example .env
```

| Proměnné                                         | K čemu jsou                           | Bez nastavení                       |
| ------------------------------------------------ | ------------------------------------- | ----------------------------------- |
| `APP_PORT`, `AUTH_URL`                           | port a veřejná adresa aplikace        | `http://localhost:3000`             |
| `AUTH_SECRET`                                    | klíč, kterým se podepisuje přihlášení | vygeneruje se při prvním spuštění   |
| `POSTGRES_*`                                     | přihlášení k databázi a její port     | `budger` / `budger`, port 5433      |
| `DEMO_SEED`, `DEMO_USER_*`, `DEMO_PARTNER_EMAIL` | demo účty                             | vytvoří se                          |
| `SMTP_*`, `MAIL_FROM`                            | odesílání e-mailů                     | testovací schránka Mailpit          |
| `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`          | jazykový model asistenta              | asistent je vypnutý, zbytek funguje |

### Asistent

Asistent funguje s každou službou, která nabízí rozhraní OpenAI Chat Completions – s modelem na vlastním počítači i s placeným poskytovatelem. Příklad s [Ollamou](https://ollama.com/) na stejném počítači:

```bash
ollama pull gemma3:4b
```

Do `.env` přidej:

```ini
AI_BASE_URL=http://host.docker.internal:11434/v1
AI_MODEL=gemma3:4b
```

Na Linuxu musí Ollama naslouchat i mimo `localhost` (proměnná `OLLAMA_HOST=0.0.0.0`).

Modelu se s otázkou posílá souhrn peněženky: součty, rozpočty, cíle, pravidelné platby a opakované poznámky výdajů. U externího poskytovatele tato data opouštějí tvůj počítač.

## Nasazení na server

Na veřejném serveru běží stejné kontejnery jako lokálně. HTTPS zajišťuje [Caddy](https://caddyserver.com/) a sám obnovuje certifikát od Let's Encrypt. Aplikace pak není dostupná jinak než přes něj.

Potřeba je linuxový server s Dockerem (Compose 2.24 nebo novější), veřejná IP adresa, otevřené porty 80 a 443 a doménové jméno, které na tuto adresu míří.

```bash
git clone <adresa repozitáře> budger
cd budger
cp .env.server.example .env
```

V `.env` doplň `DOMAIN`, `POSTGRES_PASSWORD` a případně klíč a model pro asistenta. Pak aplikaci spusť:

```bash
docker compose up -d --build
```

Demo účet se na serveru nezakládá. Bez nastaveného SMTP zachytí e-maily obnovy hesla Mailpit, který je dostupný jen ze serveru; ze svého počítače ho otevřeš přes SSH tunel a adresu <http://localhost:8025>:

```bash
ssh -L 8025:localhost:8025 uzivatel@server
```

**Aktualizace** na novou verzi z repozitáře:

```bash
git pull
docker compose up -d --build
```

Po každém sestavení zůstane na disku předchozí verze a mezipaměť Dockeru. Až nová verze běží, ukliď je; databáze ani běžící aplikace se úklid nedotkne:

```bash
docker image prune -f
docker builder prune -f --filter until=168h
```

První příkaz smaže nepoužívané obrazy beze jména, druhý mezipaměť nepoužitou déle než týden. Platí pro celý Docker na serveru, nejen pro Budger.

**Záloha a obnova** databáze (jméno uživatele a databáze podle `.env`, výchozí je `budger`):

```bash
docker compose exec database pg_dump -U budger budger > zaloha.sql
```

```bash
docker compose exec -T database psql -U budger budger < zaloha.sql
```

## Lokální vývoj

Pro úpravy kódu se aplikace spouští mimo Docker a v Dockeru běží jen databáze a testovací schránka. Potřebuješ [Node.js](https://nodejs.org/) 26 (verze je v `.nvmrc`) a Docker.

1. Nainstaluj závislosti a vytvoř si `.env` ze vzoru:

   ```bash
   npm ci
   cp .env.example .env
   ```

2. V `.env` doplň `AUTH_SECRET`, mimo Docker se sám nevygeneruje. Hodnotu vytvoří příkaz `openssl rand -base64 32`. Aby e-maily z obnovy hesla zachytil Mailpit, nastav `SMTP_HOST=localhost` a `SMTP_PORT=1025`.

3. Spusť databázi a testovací schránku:

   ```bash
   docker compose up -d database mailpit
   ```

4. Vygeneruj klienta Prismy (verze 7 ho při instalaci sama nevytvoří), nahraj do databáze schéma a demo data:

   ```bash
   npx prisma generate
   npx prisma migrate deploy
   npx prisma db seed
   ```

5. Spusť vývojový server:

   ```bash
   npm run dev
   ```

Aplikace běží na <http://localhost:3000>. Kontejner `app` z rychlého spuštění používá stejný port, případně ho zastav příkazem `docker compose stop app`. Asistent s Ollamou se mimo Docker připojuje na `AI_BASE_URL=http://localhost:11434/v1`.

| Příkaz                                      | K čemu je                                    |
| ------------------------------------------- | -------------------------------------------- |
| `npm test`                                  | testy logiky                                 |
| `npm run lint`                              | kontrola kódu (ESLint)                       |
| `npm run format:check`                      | kontrola formátování (Prettier)              |
| `npx tsc --noEmit`                          | kontrola typů                                |
| `npx prisma migrate dev --name popis-zmeny` | nová migrace po změně `prisma/schema.prisma` |

## Použité zdroje a licence

- **Ikony kategorií** – [Solar Icons](https://solar-icons.vercel.app/) od 480 Design, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), barvy upraveny podle palety aplikace.
- **Ikony rozhraní** – [Lucide](https://lucide.dev/), licence ISC.
- **Písmo** – [Nunito](https://fonts.google.com/specimen/Nunito), SIL Open Font License.
- **Tipy a průvodci** – vlastní texty podle webu [Peníze na útěku](https://www.penizenauteku.cz/), který provozuje Česká národní banka.
