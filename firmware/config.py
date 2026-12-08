# =============================================================
#  Robotito v1 — CONFIGURACIÓN
#  Todo lo que vas a querer tocar está acá. El resto del código
#  no hace falta modificarlo para que el robot ande.
# =============================================================

# ---------- WiFi ----------
# "AP"  -> el robot crea su propia red WiFi (funciona en cualquier lado).
# "STA" -> el robot se conecta a la WiFi de tu casa.
WIFI_MODE = "AP"

AP_SSID = "Robotito"          # nombre de la red que crea el robot
AP_PASSWORD = "robotito123"   # mínimo 8 caracteres. ¡Cambiala!

STA_SSID = "NombreDeTuWiFi"
STA_PASSWORD = "ClaveDeTuWiFi"

# ---------- Motores ----------
# Cada motor: (pin PWM, pin IN1, pin IN2, invertido)
# Si un motor gira al revés, cambiá su False por True (no hace falta recablear).
MOTORS = {
    "del_izq":  (4, 5, 6, False),     # delantero izquierdo  -> driver IZQ, canal A
    "tras_izq": (7, 15, 16, False),   # trasero izquierdo    -> driver IZQ, canal B
    "del_der":  (17, 18, 8, False),   # delantero derecho    -> driver DER, canal A
    "tras_der": (9, 10, 11, False),   # trasero derecho      -> driver DER, canal B
}
STBY_PIN = 12          # STBY de los dos drivers TB6612 (van juntos)
PWM_FREQ = 20000       # 20 kHz: fuera del rango audible, los motores no "chillan"

# Los motores TT son de 3-6 V y la batería 2S llega a 8.4 V cargada.
# MAX_SPEED limita el PWM para no castigarlos (0.75 * 8.4 V ~ 6.3 V).
MAX_SPEED = 0.75
MIN_DUTY = 0.22        # por debajo de esto el motor zumba pero no gira
DEADZONE = 0.06        # zona muerta del joystick (evita que "camine" solo)
TRIM = 0.0             # si tira para un lado: positivo = más fuerza a la izquierda

# Si no llega ningún comando en este tiempo, el robot frena solo (failsafe).
FAILSAFE_MS = 500

# ---------- Batería ----------
# Divisor resistivo: BAT+ -> 100k -> GPIO1 -> 33k -> GND
BATTERY_PIN = 1                                   # tiene que ser ADC1 (GPIO1-10)
BATTERY_DIVIDER = (100000 + 33000) / 33000        # = 4.03
BATTERY_LOW_V = 6.8      # aviso de batería baja (3.4 V por celda)
BATTERY_CUTOFF_V = 6.4   # bloquea motores para no arruinar las celdas (3.2 V/celda)
BATTERY_ABSENT_V = 3.0   # menos que esto = no hay batería (solo USB): no bloquea

# ---------- LED RGB de la placa (opcional) ----------
# ESP32-S3-DevKitC-1 v1.0 -> 48 | v1.1 -> 38 | otra placa / no querés LED -> None
LED_RGB_PIN = 48
