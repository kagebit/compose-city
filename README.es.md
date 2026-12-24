# Compose City

> Mira tu docker-compose.yml como lo ve un atacante. · [English](README.md)

[![Vídeo: el compose se convierte en una ciudad, cae la noche, los puertos abiertos brillan en rojo y pasan a verde uno a uno, de la nota F a la A](docs/media/demo-es.webp)](docs/media/demo-es.mp4)

<sub>14 s. Haz clic para abrir el vídeo con sonido.</sub>

**Estado: v1.3.3, etiquetada en local. Sin publicar todavía.**

Pega un archivo compose y Compose City lo dibuja como una pequeña ciudad isométrica: un edificio por servicio y una puerta por puerto publicado. Enciende el **Modo Intruso** y la ciudad se apaga; solo quedan encendidas las puertas que Docker abrió saltándose tu firewall. Recibes la misma nota, de la A a la F, que la herramienta de línea de comandos [kage](https://github.com/kagebit/kage) (privado por ahora), y el arreglo para copiar.

La página empieza con un homelab de ejemplo dibujado como una ciudad de día. Al bajar cae la noche y solo queda encendido lo que ve un atacante: los puertos que Docker publicó saltándose UFW. Después llega la salida real de kage y la nota sube de F a A con cada arreglo. Cada aviso y cada nota de la página son el resultado real de kage.

![Página de Compose City: el homelab de ejemplo dibujado como una ciudad de día, con Kage dormido en un tejado](docs/media/readme-hero-es.png)

Todo funciona en tu navegador. El archivo nunca se sube.

## Demo
Todavía no está alojada. Ejecútala en local (abajo).

## Ejecutarla
```
npm install
npm run sync      # copia y valida el rules.yaml de una copia de kage en ../kage
npm run dev
```
Tests: `npm test` (Vitest: parser, reglas, paridad con kage, arreglo, compartir, ciudad) y `npm run e2e` (Playwright con el `chromium` de Debian; en otro sistema, define `CHROME_PATH`).

## Arquitectura
```mermaid
flowchart LR
  rules[rules.yaml de kage] -- npm run sync --> json[src/rules/rules.json]
  editor[textarea] --> scan[src/lib: leer, reglas, nota]
  json --> scan
  scan --> report[informe + arreglo + compartir + tarjeta]
  scan --> layout[src/scene/layout.ts] --> city[src/scene/city.ts, Three.js]
```
- `src/lib/` es una traducción a TypeScript del parser y las reglas de kage. `test/parity.test.ts` la compara con resultados grabados del binario kagectl (`scripts/gen-parity.sh`).
- La ciudad solo se carga en pantallas de 768 px o más, cuando la página ya se puede usar, y solo se redibuja mientras algo se mueve.
- Kage es el sprite SVG canónico colocado sobre el lienzo; nunca se redibuja en 3D.

## Seguridad y privacidad
Avisa de vulnerabilidades como indica [`SECURITY.md`](SECURITY.md).

- Sin servidor, sin analítica, sin recursos de terceros. La política de seguridad de la página fija `connect-src 'none'`: la página no puede hacer ninguna petición de red.
- Los enlaces para compartir guardan el archivo en el fragmento de la URL (`#c=…`), que los navegadores nunca envían a un servidor. Quien tenga el enlace puede leer el archivo: compártelo como compartirías el archivo.
- Los errores de lectura nunca citan el archivo. El texto pegado solo llega a la página como texto, nunca como marcado.

## Límites
- La sección del móvil simula los avisos de kage por Telegram; el guardián está hecho, pero kage aún no está publicado, y la sección lo dice.
- Los puertos en sintaxis larga (`target:` / `published:`) se avisan, pero el arreglo solo reescribe los de sintaxis corta; los otros se listan para cambiarlos a mano.
- El sitio no está desplegado en ningún sitio.

## Proyectos de kagebit
- [kage](https://github.com/kagebit/kage): guardián de línea de comandos para hosts con Docker (privado por ahora).
- [pulse](https://github.com/kagebit/pulse): ¿está caída para todos o solo para mí? (privado por ahora).
- [portfolio](https://github.com/kagebit/portfolio): la web de kagebit (privado por ahora).
- [selfhosted-n8n-ai-stack](https://github.com/kagebit/selfhosted-n8n-ai-stack): stack de IA local en un solo compose (público).

## Licencia
MIT. Ver [`LICENSE`](LICENSE) y [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). Los nombres y la mascota no quedan cubiertos por la licencia ([`TRADEMARKS.md`](TRADEMARKS.md)). Atribución: [`NOTICE`](NOTICE).
