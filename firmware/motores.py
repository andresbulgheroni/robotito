# Control de motores DC con el driver TB6612FNG.
#
# Tabla de verdad del TB6612 (por canal):
#   IN1=1 IN2=0 + PWM  -> gira adelante
#   IN1=0 IN2=1 + PWM  -> gira atrás
#   IN1=1 IN2=1        -> freno (cortocircuita el motor: frena rápido)
#   IN1=0 IN2=0        -> rueda libre
#   STBY=0             -> todo el driver apagado

from machine import Pin, PWM


class Motor:
    def __init__(self, pwm_pin, in1_pin, in2_pin, invertido=False, freq=20000):
        self.in1 = Pin(in1_pin, Pin.OUT, value=0)
        self.in2 = Pin(in2_pin, Pin.OUT, value=0)
        self.pwm = PWM(Pin(pwm_pin), freq=freq, duty_u16=0)
        self.invertido = invertido
        self.velocidad = 0.0

    def set(self, velocidad):
        """velocidad entre -1.0 (atrás a fondo) y 1.0 (adelante a fondo)."""
        velocidad = max(-1.0, min(1.0, velocidad))
        self.velocidad = velocidad
        if self.invertido:
            velocidad = -velocidad

        if velocidad > 0:
            self.in1.value(1)
            self.in2.value(0)
        elif velocidad < 0:
            self.in1.value(0)
            self.in2.value(1)
        else:
            self.frenar()
            return
        self.pwm.duty_u16(int(abs(velocidad) * 65535))

    def frenar(self):
        self.velocidad = 0.0
        self.pwm.duty_u16(0)
        self.in1.value(1)
        self.in2.value(1)

    def soltar(self):
        """Rueda libre (el motor no hace fuerza)."""
        self.velocidad = 0.0
        self.pwm.duty_u16(0)
        self.in1.value(0)
        self.in2.value(0)
