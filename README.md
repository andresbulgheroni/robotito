# Robotito 🤖 — mi primer robot a control remoto

Guía completa para armar un robot de 4 ruedas manejado desde el celular por WiFi,
con **ESP32‑S3** y **MicroPython** (sin Arduino).

👉 **La guía está publicada como página web** (GitHub Pages): abrí el link en la sección *About* de este repositorio.

## Qué hay en este repositorio

| Carpeta / archivo | Qué es |
|---|---|
| `index.html`, `assets/` | La página web de la guía (paso a paso, materiales, diagramas, simulador). |
| `firmware/` | El código que va **dentro del robot**. Se copia entero al ESP32‑S3. |
| `firmware/config.py` | Pines, WiFi, velocidades y batería. Lo único que hace falta editar. |
| `firmware/www/index.html` | La app de control que se abre en el celular. |
| `firmware/lib/microdot/` | Librería [Microdot](https://github.com/miguelgrinberg/microdot) (MIT) para el servidor web y WebSockets. |

## Resumen rápido

1. Instalá MicroPython en el ESP32‑S3 (con Thonny).
2. Armá el robot siguiendo la tabla de conexiones de la guía.
3. Subí todo el contenido de `firmware/` a la raíz del ESP32.
4. Conectate a la red WiFi **Robotito** y entrá a `http://192.168.4.1`.

## Hardware (fase 1)

- ESP32‑S3‑DevKitC‑1 · 2 × TB6612FNG · chasis 4WD con 4 motores TT
- 2 × 18650 (2S, 7.4 V) · fusible · interruptor · buck a 5 V · diodo Schottky
- Divisor 100 kΩ / 33 kΩ para medir la batería

La lista completa con cantidades y precios estimados está en la guía.
