# Banana Clicker

Mobilní klikací hra vytvořená pomocí Ionic a Angularu. Hráč získává banány klikáním, nakupuje vylepšení s pasivním výnosem a sleduje, jak reálná venkovní teplota ovlivňuje jejich produkci.

## Funkce

- Klikání na banán a počítání skóre.
- Obchod s vylepšeními: pěstitelské rukavice, banánovník, sad, farma, důl a továrna.
- Automatický výnos banánů z koupených produkčních vylepšení.
- Stránka předpovědi načítá aktuální teplotu z Open-Meteo. Používá polohu zařízení přes Capacitor Geolocation; pokud se polohu nepodaří zjistit nebo vyprší časový limit, použije souřadnice Zlína.
- Teplotní násobitel upravuje výnos vylepšení v rozsahu 0,5× až 2×.
- Postup se ukládá lokálně a synchronizuje s Firestore pod anonymním Firebase účtem.
- Responzivní rozhraní navržené pro mobilní zařízení.

## Použité technologie

- **Ionic**, **Angular** a **TypeScript** – uživatelské rozhraní a aplikační logika.
- **Capacitor** – běh aplikace jako nativní mobilní aplikace; plugin **`@capacitor/geolocation`** pro polohu.
- **Firebase Authentication** – anonymní přihlášení; **Cloud Firestore** – synchronizace herního postupu.
- **Open-Meteo API** – aktuální teplota podle souřadnic.
- **SCSS** – styly.
- **Vitest** – unit testy; **Playwright** – end-to-end testy.

## Předpoklady

- Nainstalovaný Node.js a npm.
- Pro Android aplikaci také Android Studio a Android SDK.
- Pro cloudovou synchronizaci musí být ve Firebase projektu povolené anonymní přihlášení a vytvořená Firestore databáze. Konfigurace Firebase je v `src/environments/environment.ts` a `src/environments/environment.prod.ts`.

## Instalace a spuštění

V kořenové složce projektu:

```bash
npm install
npm start
```

Vývojový server vypíše lokální adresu, obvykle `http://localhost:4200`.

## Sestavení a testy

```bash
npm run build
npm test
npm run check
```

Produkční webové sestavení se vytvoří ve složce `www`.

## Spuštění na Androidu

Po instalaci závislostí sestavte webovou část a synchronizujte ji do nativního projektu:

```bash
npm run build
npx cap sync android
npx cap open android
```

Projekt se otevře v Android Studiu, odkud jej lze spustit na emulátoru nebo připojeném zařízení.

## Rozdělení práce

### Daniel Matúšů

- Založení projektu a Git repozitáře.
- Návrh a implementace klikací hry, skóre a ukládání postupu.
- Implementace navigace a stránek hlavní obrazovky, vylepšení a předpovědi.
- Návrh obchodu a implementace vylepšení včetně pasivní produkce.
- Lokální ukládání a synchronizace hry s Firebase Authentication a Cloud Firestore.
- Integrace Open-Meteo API, získávání polohy přes Capacitor Geolocation a záložní polohy ve Zlíně.
- Výpočet teplotního násobitele výnosů a zobrazení stavu počasí.
- Vizuální úpravy aplikace, včetně barevné palety a mobilní navigace.
- Příprava a úpravy testů a konfigurace projektu.

### Ondřej Kurtin

- Spolupráce na úpravách kódu, ladění chyb a doplňování dílčích detailů napříč komponentami.
- Testování herní logiky, ukládání postupu, synchronizace a chování při výpadcích či chybách.
- Ověřování běhu aplikace ve webovém i mobilním prostředí Android a kontrola sestavení před odevzdáním.

