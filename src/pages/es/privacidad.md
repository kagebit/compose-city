---
layout: ../../layouts/Legal.astro
title: Privacidad
description: Qué hace Compose City con tu compose y con tu visita, en hechos.
lang: es
page: privacy
---

**Responsable y contacto de privacidad:** kagebit · `privacy@kagebit.qzz.io` (para avisos de seguridad, usa [GitHub Security Advisories](https://github.com/kagebit/compose-city/security/advisories/new)).

## Tu compose no sale del navegador

Compose City lee el compose que pegas, o el ejemplo que eliges, **en tu navegador**. El análisis, la nota, los hallazgos, el arreglo y la ciudad se ejecutan en tu máquina. El archivo no se sube, ni se guarda, ni se registra en ningún sitio.

No es solo una promesa: la política de seguridad de contenido (CSP) de la página fija `connect-src 'none'`, que impide a la página hacer cualquier petición de red (fetch, beacon o socket) una vez cargada. La prueba de navegador del proyecto comprueba que ninguna petición lleva el archivo.

## Enlaces para compartir

Un enlace para compartir lleva tu compose dentro del propio enlace, después del `#` (`#c=…`). Los navegadores nunca envían esa parte de un enlace al servidor, así que el sitio que sirve la página no la recibe. Pero **cualquiera que tenga el enlace puede leer el archivo**: va comprimido, no cifrado. Por eso Compose City se niega a crear un enlace si el archivo parece contener una contraseña, un token u otro secreto, o si no lo puede leer.

## La tarjeta para compartir

La imagen de 1200 × 630 se dibuja en tu navegador y se guarda en tu dispositivo. No se sube.

## Qué guarda el sitio

Nada. Ni cookies, ni `localStorage`, ni analítica, ni seguimiento, ni scripts de terceros. Las fuentes las sirve el propio sitio. Mira [Cookies y almacenamiento](/es/cookies/).

## Alojamiento

Esta web estática se aloja en **Cloudflare Pages** (Cloudflare, Inc.). Cloudflare trata metadatos técnicos habituales de conexión (dirección IP, ruta pedida, agente de usuario y datos TLS) para servir las páginas, mitigar ataques DDoS/rastreadores y aplicar cabeceras de seguridad según su propia política de privacidad. Esos registros nunca contienen tu compose, que se queda estrictamente en tu navegador como se explica arriba. Una pequeña Cloudflare Pages Function rechaza además rastreadores de IA conocidos y herramientas de copiado sin guardar ningún registro personal.

## Alcance

Esta página cubre la web de Compose City. kage (la herramienta de terminal) y pulse tienen sus propias políticas.
