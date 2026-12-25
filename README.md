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
git clone https://github.com/BaruOhn/badger.git
cd badger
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

## Použité zdroje a licence

- **Ikony kategorií** – [Solar Icons](https://solar-icons.vercel.app/) od 480 Design, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), barvy upraveny podle palety aplikace.
- **Ikony rozhraní** – [Lucide](https://lucide.dev/), licence ISC.
- **Písmo** – [Nunito](https://fonts.google.com/specimen/Nunito), SIL Open Font License.
- **Tipy a průvodci** – vlastní texty podle webu [Peníze na útěku](https://www.penizenauteku.cz/), který provozuje Česká národní banka.
