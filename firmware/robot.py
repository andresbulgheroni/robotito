# El "cerebro" de manejo: convierte joystick (x, y) en velocidad para cada rueda.
#
# Es un robot "skid steer" (como un tanque): no dobla girando las ruedas,
# dobla haciendo que un lado vaya más rápido que el otro.
#
#   izquierda = y + x        (y = acelerador, x = giro)
#   derecha   = y - x

from machine import Pin
from motores import Motor


class Robot:
    def __init__(self, cfg):
        self.cfg = cfg
        self.stby = Pin(cfg.STBY_PIN, Pin.OUT, value=0)
        self.motores = {}
        for nombre, (pwm, in1, in2, inv) in cfg.MOTORS.items():
            self.motores[nombre] = Motor(pwm, in1, in2, inv, cfg.PWM_FREQ)
        self.bloqueado = False   # True cuando la batería está demasiado baja
        self.izq = 0.0
        self.der = 0.0
        self.stby.value(1)       # habilita los drivers

    def _escalar(self, v, escala):
        """Aplica zona muerta, velocidad mínima y máxima."""
        if abs(v) < self.cfg.DEADZONE:
            return 0.0
        signo = 1 if v > 0 else -1
        v = abs(v) * escala
        # mapea 0..1 -> MIN_DUTY..MAX_SPEED para que responda desde el primer toque
        v = self.cfg.MIN_DUTY + v * (self.cfg.MAX_SPEED - self.cfg.MIN_DUTY)
        return signo * v

    def manejar(self, x, y, escala=1.0):
        """x, y entre -1 y 1 (joystick). escala entre 0 y 1 (slider de velocidad)."""
        if self.bloqueado:
            self.frenar()
            return
        izq = y + x
        der = y - x
        # si algún lado pasa de 1, normalizamos los dos para no deformar el giro
        mayor = max(abs(izq), abs(der), 1.0)
        izq /= mayor
        der /= mayor
        izq *= 1.0 + self.cfg.TRIM
        der *= 1.0 - self.cfg.TRIM
        self.tanque(self._escalar(izq, escala), self._escalar(der, escala))

    def tanque(self, izq, der):
        """Control directo de cada lado (-1..1), ya escalado."""
        self.izq, self.der = izq, der
        self.motores["del_izq"].set(izq)
        self.motores["tras_izq"].set(izq)
        self.motores["del_der"].set(der)
        self.motores["tras_der"].set(der)

    def frenar(self):
        self.izq = self.der = 0.0
        for m in self.motores.values():
            m.frenar()

    def apagar(self):
        self.frenar()
        self.stby.value(0)
