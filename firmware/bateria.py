# Lectura de la tensión de la batería con un divisor resistivo.
#
#   BAT+ ──[100k]──┬──[33k]── GND
#                  └── GPIO1 (ADC)
#
# El ADC del ESP32 solo aguanta ~3.1 V, por eso dividimos: 8.4 V -> 2.08 V.

from machine import ADC, Pin


class Bateria:
    def __init__(self, pin, divisor):
        self.adc = ADC(Pin(pin))
        self.adc.atten(ADC.ATTN_11DB)   # rango de 0 a ~3.1 V
        self.divisor = divisor
        self.voltios = 0.0

    def leer(self, muestras=16):
        total = 0
        for _ in range(muestras):
            total += self.adc.read_uv()   # microvoltios, ya calibrado de fábrica
        v = total / muestras / 1000000 * self.divisor
        # filtro suave: las lecturas saltan cuando los motores tiran corriente
        if self.voltios == 0.0:
            self.voltios = v
        else:
            self.voltios = self.voltios * 0.8 + v * 0.2
        return self.voltios
