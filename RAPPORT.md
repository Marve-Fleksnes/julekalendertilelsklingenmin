# Rapport: julekalenderen

**Laget:** en julekalender med 24 luker (`index.html`) og et verksted der du redigerer den (`admin.html`). Alt er på norsk og klart til å lastes opp til GitHub. Steg-for-steg-oppsett står i **LES-MEG.md**.

## Det hun opplever
- En kode-lapp første gang (hint valgfritt). Mobilen husker koden etterpå.
- Forsiden: 24 luker spredt over en julescene (inspirert av myadvent), med et tegnet juletre, snø, små trehus, gaver og mange klistremerker. Det er dine klistremerker og egne jeg har tegnet: saks, trådsnelle, knapper, washi-tape, flettet julekurv, husskisse, vinkelhake med passer og trehus. Det skal passe til fiklingen og arkitektur-interessen hennes.
- En nedtelling til neste luke. Dagens luke gløder og har lappen «I dag!».
- Hver luke må trykkes **4 ganger**. Den rister mer og mer, det kommer gnister, bjellelyd og vibrasjon. Fjerde trykk svinger døra opp med 3D-effekt, og konfetti eksploderer og regner over skjermen. Så blurres bakgrunnen, og en scrapbook-side kommer fram: to polaroider med tape, en stor og lettlest tekst, en sydd stikkekant og mange klistremerker.
- Julaften har en ekstra stor finale: banneret «God jul!», tre konfetti-eksplosjoner og en konvolutt med et langt brev.
- De 8 kjærlighetsmeldingene dine står ordrett og gjemmer seg rundt på siden: en brettet lapp ved treet, skrift i snøen, en gavelapp, stjerna i toppen, et hjerte bak skiltet, lapper som popper opp og en post-it på hver lukeside.
- Adressen endrer seg aldri. Det finnes ingen `/1` eller `/2`. Tilbake-knappen på mobilen lukker luka.

## Privat og låst – slik løste jeg det på GitHub Pages
- GitHub Pages har ingen server, så **alt krypteres i admin** (AES-256) før det lastes opp. I repoet ligger bare uleselige `.bin`-filer.
- Hver luke har sin **egen nøkkel**. En GitHub Action legger ut dagens nøkkel hver morgen mellom kl. 05:07 og 05:52, og siden holder luka låst til **kl. 06:00 etter GitHubs klokke**. Å stille klokka på mobilen hjelper ikke, og luker fram i tid kan ikke åpnes, for nøkkelen finnes ikke ennå.
- For å se innholdet trengs både dagens nøkkel og koden hennes. Fremmede som finner lenken ser ingenting.

## Det du må gjøre (ca. 15 min, se LES-MEG.md)
1. Dobbeltklikk **KJOR-MEG-FORST.bat**. Den flytter GitHub-jobben inn i `.github\workflows\`, siden jeg ikke fikk lov til å skrive der. Lag så et offentlig repo med et navn som er vanskelig å gjette, og last opp mappa.
2. Sett *Settings → Pages → Source* til **GitHub Actions**.
3. Legg inn hemmeligheten `ADMIN_PASSORD` (= admin-passordet ditt).
4. Lag en fine-grained token med **Contents: Read and write**.
5. Åpne `…github.io/REPO/admin.html`, logg inn, bytt ut modellbildene og -tekstene, trykk **Publiser**, og kjør **Sjekk oppsettet**.

## Greit å vite
- **Testet her:** krypteringen virker likt i nettleseren og i GitHub-skriptet. Jeg testet låsing etter serverklokka, 4-trykks-åpning, finalen med brev, kodeskjerm, mobil og PC. Admin er testet fra innlogging til opplasting av bilde, publisering og ny innlasting, men mot en falsk GitHub-API. Mot ekte GitHub og på en ekte iPhone har jeg ikke fått testet. Kjør «Sjekk oppsettet» og forhåndsvis på mobilen før 1. desember.
- **GitHub kan være treg om morgenen.** Er dagens luke ikke klar, viser den ⏳. Da kan du trykke *Run workflow* under *Actions* fra mobilen. Det er lagt inn flere reserve-kjøringer også.
- Nøkkelen ligger ute i inntil en knapp time før kl. 06:00. En veldig teknisk person kan i teorien titte på dagens luke litt tidlig via utviklerverktøy. Vanlige trykk kan ikke det.
- Hintet til koden er ikke kryptert. Velg en kode som er et ord eller en setning, ikke bare en dato.
- Hvilke luker som er åpnet huskes per enhet. Åpner hun på en ny mobil, må hun trykke 4 ganger igjen.
- HEIC-bilder fra iPhone må lagres som JPG når du bruker Chrome eller Edge.
- Jeg brukte **ikke** pngtree-ikonarket, fordi det har vannmerke over hele bildet. De andre arkene klippet jeg opp til 50 enkle klistremerker. Bunnteksten krediterer Freepik.
- Det står 2026 hardkodet. Neste år må det endres i tre filer (se LES-MEG.md).
- Admin-passordet kan ikke gjenopprettes. Skriv det ned.
