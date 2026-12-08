# =============================================================
#  Robotito v1 — programa principal
#  ESP32-S3 + MicroPython + control desde el celular (WebSocket)
#
#  Este archivo se ejecuta solo cada vez que el robot se prende.
#  Flujo:  celular --(WiFi)--> página web --(WebSocket)--> manejar()
# =============================================================
import asyncio
import json
import time

import config
import wifi
from robot import Robot
from bateria import Bateria
from microdot import Microdot, send_file
from microdot.websocket import with_websocket

robot = Robot(config)
bateria = Bateria(config.BATTERY_PIN, config.BATTERY_DIVIDER)

estado = {
    "ultimo_cmd": time.ticks_ms(),
    "clientes": 0,
    "bat_baja": False,
}

# ---------- LED de estado (opcional) ----------
led = None
if config.LED_RGB_PIN is not None:
    try:
        import neopixel
        from machine import Pin
        led = neopixel.NeoPixel(Pin(config.LED_RGB_PIN), 1)
    except Exception as e:
        print("Sin LED RGB:", e)


def color(r, g, b):
    if led:
        led[0] = (r, g, b)
        led.write()


# ---------- Servidor web ----------
app = Microdot()


@app.route("/")
async def inicio(request):
    return send_file("www/index.html")


@app.route("/ws")
@with_websocket
async def control(request, ws):
    estado["clientes"] += 1
    print("Control conectado")
    ultimo_envio = 0
    try:
        while True:
            msg = await ws.receive()
            try:
                d = json.loads(msg)
                x = float(d.get("x", 0))
                y = float(d.get("y", 0))
                s = float(d.get("s", 1))
            except (ValueError, TypeError, AttributeError):
                continue
            estado["ultimo_cmd"] = time.ticks_ms()
            robot.manejar(x, y, s)

            # telemetría 4 veces por segundo
            ahora = time.ticks_ms()
            if time.ticks_diff(ahora, ultimo_envio) > 250:
                ultimo_envio = ahora
                await ws.send(json.dumps({
                    "bat": round(bateria.voltios, 2),
                    "baja": estado["bat_baja"],
                    "bloq": robot.bloqueado,
                    "izq": round(robot.izq, 2),
                    "der": round(robot.der, 2),
                }))
    finally:
        estado["clientes"] -= 1
        robot.frenar()
        print("Control desconectado")


# ---------- Tareas de seguridad ----------
async def failsafe():
    """Si dejan de llegar comandos (se cortó el WiFi, se bloqueó el celu...), frena."""
    while True:
        if time.ticks_diff(time.ticks_ms(), estado["ultimo_cmd"]) > config.FAILSAFE_MS:
            if robot.izq or robot.der:
                print("Failsafe: no llegan comandos, freno")
            robot.frenar()
        await asyncio.sleep(0.1)


async def vigilar_bateria():
    segundos_bajo_corte = 0
    while True:
        v = bateria.leer()
        if v < config.BATTERY_ABSENT_V:
            # Sin batería (alimentado por USB): no bloqueamos nada.
            estado["bat_baja"] = False
            robot.bloqueado = False
        else:
            estado["bat_baja"] = v < config.BATTERY_LOW_V
            # 5 segundos seguidos bajo el corte -> bloqueo (evita falsas alarmas por picos)
            segundos_bajo_corte = segundos_bajo_corte + 1 if v < config.BATTERY_CUTOFF_V else 0
            if segundos_bajo_corte >= 5 and not robot.bloqueado:
                print("Batería críticamente baja (%.2f V): motores bloqueados" % v)
                robot.bloqueado = True
                robot.frenar()

        if robot.bloqueado:
            color(40, 0, 0)        # rojo: batería agotada
        elif estado["bat_baja"]:
            color(40, 20, 0)       # naranja: cargá pronto
        elif estado["clientes"]:
            color(0, 30, 0)        # verde: control conectado
        else:
            color(0, 0, 30)        # azul: esperando conexión
        await asyncio.sleep(1)


async def main():
    color(30, 30, 30)
    ip = wifi.iniciar(config)
    asyncio.create_task(failsafe())
    asyncio.create_task(vigilar_bateria())
    print("Robotito listo en http://%s" % ip)
    await app.start_server(port=80)


try:
    asyncio.run(main())
finally:
    robot.apagar()
    color(0, 0, 0)
