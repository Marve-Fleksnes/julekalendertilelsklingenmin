# Julekalender 🎄 – slik setter du den opp

Kalenderen kjører gratis på GitHub Pages. Alle bilder og tekster krypteres på PC-en din før de lastes opp, så ingen kan se dem, selv om repoet er offentlig. Hver luke låses opp med en egen nøkkel som GitHub legger ut automatisk hver morgen rett før kl. 06:00.

## Hva ligger i mappa

| Fil / mappe | Hva det er |
|---|---|
| `index.html` | Kalenderen hun ser |
| `admin.html` | Verkstedet ditt: endre tekster og bilder, forhåndsvis og publiser |
| `assets/` | Kode, fonter, klistremerker og modellbilder (ingen private bilder) |
| `data/` | Lages når du publiserer. Bare krypterte filer |
| `workflow/julekalender.yml` | GitHub-jobben som publiserer siden og legger ut dagens nøkkel. **Må flyttes til `.github/workflows/`** (se steg 2) |
| `KJOR-MEG-FORST.bat` | Dobbeltklikk for å flytte GitHub-jobben på plass |
| `verktoy/lag-nokler.mjs` | Skriptet jobben kjører for å lage nøklene |

## Oppsett (én gang, ca. 15 minutter)

1. **Lag et nytt repo** på github.com. Gi det et navn som er vanskelig å gjette, f.eks. `jul-26-nusse`. Velg **Public** (gratis Pages krever det; alt privat er kryptert).
2. **Flytt GitHub-jobben på plass:** dobbeltklikk `KJOR-MEG-FORST.bat` i mappa. Den flytter `workflow\julekalender.yml` til `.github\workflows\julekalender.yml` (jeg fikk ikke lov til å skrive i `.github`-mappa direkte). Du kan også flytte fila selv.

   **Last så opp filene** fra `E:\Julekalender`. Enklest med git i en terminal:
   ```
   cd /d E:\Julekalender
   git init -b main
   git add .
   git commit -m "Julekalender"
   git remote add origin https://github.com/BRUKERNAVN/REPONAVN.git
   git push -u origin main
   ```
   GitHub Desktop går like fint. Laster du opp i nettleseren, pass på at mappa `.github` blir med. (Alternativ: på GitHub, *Add file* → *Create new file*, skriv navnet `.github/workflows/julekalender.yml` og lim inn innholdet fra `workflow/julekalender.yml`.)
3. **Slå på Pages:** repoet → *Settings* → *Pages* → *Build and deployment* → *Source*: **GitHub Actions**.
4. **Legg inn admin-passordet som hemmelighet:** *Settings* → *Secrets and variables* → *Actions* → *New repository secret*.
   - Name: `ADMIN_PASSORD`
   - Secret: et langt passord du finner på (f.eks. fire tilfeldige ord). **Skriv det ned.** Det er også passordet til admin-siden.
5. **Kjør jobben:** fanen *Actions* → *Publiser julekalender* → *Run workflow*. Vent på grønn hake (ca. 1 minutt). Siden ligger nå på `https://BRUKERNAVN.github.io/REPONAVN/`.
6. **Lag en GitHub-token** (så admin kan publisere for deg): profilbildet ditt → *Settings* → *Developer settings* → *Personal access tokens* → *Fine-grained tokens* → *Generate new token*.
   - Expiration: f.eks. 90 dager (så den varer gjennom julen)
   - Repository access: *Only select repositories* → repoet ditt
   - Permissions → Repository permissions → **Contents: Read and write**
   - Kopier tokenen.
7. **Åpne admin:** `https://BRUKERNAVN.github.io/REPONAVN/admin.html` og logg inn med:
   - admin-passordet (helt likt hemmeligheten)
   - koden hun skal bruke (velg gjerne et ord eller en setning, ikke bare 4–6 tall)
   - brukernavn, repo-navn og token
8. Kalenderen fylles med **modellbilder og modelltekster**. Bytt dem ut (klikk eller dra bilder inn), og trykk **Publiser endringer**. Etter 1–2 minutter er det ute.
9. Gå til fanen **Sjekk oppsettet** → *Kjør sjekk*. Alt skal ha grønn hake.
10. **Gi henne lenken** (uten `admin.html`) og koden, eller bare hintet. Tips: legg siden til på hjemskjermen på mobilen hennes.

## Til daglig

- Du kan endre alt når som helst i admin og trykke **Publiser endringer**, også luker hun allerede har åpnet.
- **Forhåndsvis kalenderen** åpner kalenderen slik hun ser den. I den gule linja øverst velger du hvilken dato du vil late som det er.
- **Forhåndsvis luke N** åpner rett den luka med alle effektene.
- Bilder: JPG eller PNG. HEIC fra iPhone virker i Safari, men i Chrome/Edge må du lagre bildet som JPG først. Bildene krympes automatisk.
- Klistremerker: velg dem per luke, eller la kalenderen velge tilfeldig.
- Kjærlighetslappene finner du under *Tekster og kode* (én per linje). De gjemmer seg bak treet, i snøen, på gavelappen, i stjerna, bak hjertet på skiltet, i lapper som popper opp, og på hver lukeside.

## Slik virker låsen

- Hver luke krypteres med sin egen nøkkel **og** koden hennes.
- Nøkkelen til hver luke er i tillegg **tidslåst med drand**. drand er et offentlig «tidsfyr» drevet av League of Entropy (Cloudflare, universiteter m.fl.), som publiserer en ny signatur hvert 3. sekund. Luke-nøkkelen kan bare låses opp med signaturen for kl. 06:00 den dagen, og den finnes ikke før klokka faktisk er 06:00. Ingen kan åpne luka tidligere, uansett klokke eller kodekunnskaper.
- Tidslåsen (`tidslas.json`) lages på nytt hver gang du publiserer. Etter det trengs **ingen GitHub-jobb om morgenen**: mobilen hennes henter drand-signaturen selv kl. 06:00.
- GitHub-jobbens morgenkjøringer er nå bare en ekstra reserve. De kan godt bli forsinket eller droppet.
- Siden bruker **GitHubs klokke**, ikke mobilen hennes, til nedtellingen.
- Det kreves 4 trykk for å åpne en luke. Gamle luker kan åpnes når som helst.

## Hvis noe går galt

- **Luka viser ⏳ etter kl. 06:00:** Mobilen får ikke kontakt med drand (prøver fire servere, hvert 5. sekund). Sjekk nettet, og last siden på nytt. Nødløsning: *Actions* → *Publiser julekalender* → *Run workflow* legger ut dagens nøkkel direkte.
- **Kjør «Sjekk oppsettet» i admin** etter hver publisering. Den viser om tidslåsen er på plass for alle 24 luker.
- **«Sjekk oppsettet» sier at hemmeligheten ikke stemmer:** oppdater `ADMIN_PASSORD` i GitHub og kjør jobben på nytt.
- **Hun har glemt koden:** si den til henne, eller bytt den under *Tekster og kode* og publiser.
- **Tokenen er utløpt:** lag en ny og logg inn på nytt i admin.
- **Glemt admin-passordet:** innholdet kan ikke låses opp uten det. Da må du slette mappa `data/` i repoet, lage nytt passord og legge inn bildene på nytt.
- **Bytte admin-passord:** oppdater `ADMIN_PASSORD` i GitHub *først*, bytt så i admin og publiser.

## Endre år eller klokkeslett

Året (2026) og klokkeslettet (05:00 UTC = 06:00 norsk vintertid) står både i `assets/krypto.js` og `verktoy/lag-nokler.mjs`, og tidspunktene for jobben står i `.github/workflows/julekalender.yml`. Endre alle tre likt, og gjør det før du publiserer.
