# Prueba de motores, uno por uno.
# Ejecutalo desde Thonny (botón ▶ con este archivo abierto) con el robot
# LEVANTADO (ruedas en el aire, apoyado sobre una taza o una caja).
#
# Cada motor gira 1 segundo adelante y 1 segundo atrás.
# Anotá cuál gira al revés y cambiá su False por True en config.py.

import time
import config
from robot import Robot
from bateria import Bateria

robot = Robot(config)
bat = Bateria(config.BATTERY_PIN, config.BATTERY_DIVIDER)

print("Batería: %.2f V" % bat.leer())
print("Arrancamos en 3 segundos... ¡ruedas en el aire!")
time.sleep(3)

try:
    for nombre, motor in robot.motores.items():
        print("->", nombre, "ADELANTE")
        motor.set(0.5)
        time.sleep(1)
        motor.frenar()
        time.sleep(0.4)
        print("->", nombre, "ATRÁS")
        motor.set(-0.5)
        time.sleep(1)
        motor.frenar()
        time.sleep(0.8)

    print("Los cuatro juntos: adelante, giro y atrás")
    robot.tanque(0.5, 0.5)
    time.sleep(1)
    robot.tanque(0.5, -0.5)
    time.sleep(1)
    robot.tanque(-0.5, -0.5)
    time.sleep(1)
finally:
    robot.apagar()
    print("Listo. Batería: %.2f V" % bat.leer())
