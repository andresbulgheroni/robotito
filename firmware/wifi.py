# Conexión WiFi: modo Access Point (el robot crea su red) o Station (se une a tu WiFi).
import time
import network


def _interfaz(nombre):
    # MicroPython nuevo: network.WLAN.IF_AP / IF_STA. Versiones viejas: network.AP_IF / STA_IF
    if hasattr(network.WLAN, "IF_" + nombre):
        return getattr(network.WLAN, "IF_" + nombre)
    return getattr(network, nombre + "_IF")


def _ip(iface):
    try:
        return iface.ifconfig()[0]           # funciona en todas las versiones actuales
    except AttributeError:
        return iface.ipconfig("addr4")[0]    # por si en el futuro sacan ifconfig()


def crear_access_point(ssid, clave):
    ap = network.WLAN(_interfaz("AP"))
    ap.active(True)
    try:
        ap.config(ssid=ssid, key=clave, security=3)          # 3 = WPA2-PSK
    except (TypeError, ValueError, OSError):
        ap.config(essid=ssid, password=clave, authmode=3)    # nombres viejos
    while not ap.active():
        time.sleep_ms(100)
    ip = _ip(ap)
    print("WiFi creada:", ssid, "-> entrá a http://" + ip)
    return ip


def conectar_a_wifi(ssid, clave, timeout_s=15):
    sta = network.WLAN(_interfaz("STA"))
    sta.active(True)
    sta.connect(ssid, clave)
    inicio = time.ticks_ms()
    while not sta.isconnected():
        if time.ticks_diff(time.ticks_ms(), inicio) > timeout_s * 1000:
            return None
        time.sleep_ms(200)
    ip = _ip(sta)
    print("Conectado a", ssid, "-> entrá a http://" + ip)
    return ip


def iniciar(cfg):
    if cfg.WIFI_MODE == "STA":
        ip = conectar_a_wifi(cfg.STA_SSID, cfg.STA_PASSWORD)
        if ip:
            return ip
        print("No me pude conectar a", cfg.STA_SSID, "- creo mi propia red.")
    return crear_access_point(cfg.AP_SSID, cfg.AP_PASSWORD)
