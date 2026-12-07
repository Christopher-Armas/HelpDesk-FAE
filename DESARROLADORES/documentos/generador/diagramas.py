# Dibuja los diagramas del manual tecnico a partir del esquema exportado de la base
import sys, os
from PIL import Image, ImageDraw, ImageFont

base = os.path.dirname(os.path.abspath(__file__))
salida = sys.argv[1] if len(sys.argv) > 1 else os.path.join(base, 'diagramas')
os.makedirs(salida, exist_ok=True)

F = 'C:/Windows/Fonts/arial.ttf'
FB = 'C:/Windows/Fonts/arialbd.ttf'
f_col = ImageFont.truetype(F, 22)
f_tit = ImageFont.truetype(FB, 24)
f_gr = ImageFont.truetype(FB, 34)
f_txt = ImageFont.truetype(F, 26)
f_txtb = ImageFont.truetype(FB, 28)
AZUL = (31, 58, 95)
AZUL_C = (222, 234, 246)
GRIS = (90, 90, 90)

cols, fks = {}, []
for l in open(os.path.join(base, 'esquema.txt'), encoding='utf-8-sig'):
    p = l.strip().split('|')
    if p[0] == 'C':
        cols.setdefault(p[1], []).append((p[2], p[3], p[4] == 'PK'))
    elif p[0] == 'F':
        fks.append((p[1], p[2], p[3]))
fkcols = {(t, c) for t, c, _ in fks}

def abreviar(tipo):
    return {'integer': 'int', 'bigint': 'bigint', 'character varying': 'varchar', 'text': 'text', 'boolean': 'bool',
            'timestamp with time zone': 'timestamptz', 'timestamp without time zone': 'timestamp', 'date': 'date',
            'jsonb': 'jsonb', 'bytea': 'bytea', 'smallint': 'smallint', 'numeric': 'numeric', 'uuid': 'uuid',
            'character': 'char', 'inet': 'inet', 'ARRAY': 'array'}.get(tipo, tipo)

def caja_tabla(t, maximo):
    filas = []
    todas = cols[t]
    clave = [c for c in todas if c[2] or (t, c[0]) in fkcols]
    resto = [c for c in todas if c not in clave]
    elegidas = clave + resto[: max(0, maximo - len(clave))]
    for n, tipo, pk in elegidas:
        marca = 'PK ' if pk else ('FK ' if (t, n) in fkcols else '     ')
        filas.append((marca + n, abreviar(tipo), pk, (t, n) in fkcols))
    if len(todas) > len(elegidas):
        filas.append((f'     ... y {len(todas) - len(elegidas)} columnas más', '', False, False))
    ancho = max([f_tit.getlength(t) + 30] + [f_col.getlength(a) + f_col.getlength(b) + 60 for a, b, *_ in filas])
    return filas, int(max(ancho, 300)), 44 + 30 * len(filas) + 10

def dibujar_er(nombre, titulo, posiciones, maximo=8):
    cajas = {}
    for t, (x, y) in posiciones.items():
        filas, w, h = caja_tabla(t, maximo)
        cajas[t] = (x, y, w, h, filas)
    W = max(x + w for x, y, w, h, _ in cajas.values()) + 60
    H = max(y + h for x, y, w, h, _ in cajas.values()) + 60
    im = Image.new('RGB', (W, H), 'white')
    d = ImageDraw.Draw(im)
    d.text((40, 20), titulo, font=f_gr, fill=AZUL)
    # relaciones: de la columna FK al borde de la tabla referida
    for t, c, r in fks:
        if t in cajas and r in cajas and t != r:
            x1, y1, w1, h1, filas = cajas[t]
            x2, y2, w2, h2, _ = cajas[r]
            idx = next((i for i, f in enumerate(filas) if f[0].strip().endswith(' ' + c) or f[0].endswith(c)), 0)
            ya = y1 + 44 + 30 * idx + 15
            if x2 > x1 + w1:
                xa, xb = x1 + w1, x2
            elif x2 + w2 < x1:
                xa, xb = x1, x2 + w2
            else:
                xa, xb = x1 + w1 // 2, x2 + w2 // 2
            yb = y2 + 22
            if abs(xa - xb) < 5 or (x2 <= x1 + w1 and x2 + w2 >= x1):
                yb = y2 if y2 > y1 else y2 + h2
                ya = y1 + h1 if y2 > y1 else y1
                xa = xb = max(x1, x2) + min(w1, w2) // 2
                d.line([(xa, ya), (xa, yb)], fill=GRIS, width=3)
            else:
                xm = (xa + xb) // 2
                d.line([(xa, ya), (xm, ya), (xm, yb), (xb, yb)], fill=GRIS, width=3)
            d.ellipse([xb - 7, yb - 7, xb + 7, yb + 7], fill=AZUL)
    for t, (x, y, w, h, filas) in cajas.items():
        d.rectangle([x, y, x + w, y + h], fill='white', outline=AZUL, width=3)
        d.rectangle([x, y, x + w, y + 40], fill=AZUL)
        d.text((x + 12, y + 8), t, font=f_tit, fill='white')
        for i, (a, b, pk, fk) in enumerate(filas):
            yy = y + 48 + 30 * i
            d.text((x + 12, yy), a, font=ImageFont.truetype(FB if pk else F, 22), fill=(170, 60, 0) if fk else (0, 0, 0))
            d.text((x + w - 12 - f_col.getlength(b), yy), b, font=f_col, fill=GRIS)
    im.save(os.path.join(salida, nombre + '.png'))
    print(nombre, im.size)

dibujar_er('er_tickets', 'Modelo de datos: tickets y atención', {
    'categorias': (40, 90), 'tickets': (560, 90), 'estados': (1180, 90),
    'tecnicos': (40, 520), 'ticket_historial': (560, 560), 'transiciones': (1180, 420),
    'personal': (40, 900), 'ticket_reservas': (1180, 700), 'numeracion_anual': (1180, 980)}, maximo=9)
dibujar_er('er_personal', 'Modelo de datos: personal y organización', {
    'grados': (40, 90), 'repartos': (40, 330), 'personal': (560, 90), 'directorias': (1180, 90),
    'secciones': (1180, 380), 'subsecciones': (1180, 680), 'personal_historial': (40, 620),
    'usuarios_solicitantes': (560, 620), 'cargas_escalafon': (40, 960), 'cargas_escalafon_detalle': (560, 960), 'escalafon_nuevo': (1180, 960)}, maximo=8)
dibujar_er('er_equipos', 'Modelo de datos: control de equipos', {
    'ubicaciones': (40, 90), 'equipos': (600, 90), 'repartos': (1260, 90),
    'equipos_historial': (40, 400), 'directorias': (1260, 360), 'equipos_movimientos': (40, 720),
    'secciones': (1260, 640), 'personal': (600, 760), 'cargas_inventario': (40, 1110), 'inventario_nuevo': (600, 1170), 'formatos_inventario': (1260, 960)}, maximo=10)
dibujar_er('er_sistema', 'Modelo de datos: cuentas, documentos y sistema', {
    'administradores': (40, 90), 'ingresos': (600, 90), 'configuracion': (1160, 90),
    'imagenes': (40, 470), 'informes_tecnicos': (600, 430), 'numeracion_informes': (1160, 360),
    'versiones_app': (40, 830), 'versiones_app_partes': (600, 830), 'migraciones': (1160, 640),
    'presencia_clientes': (1160, 880), 'cierres_anio': (40, 1180), 'catalogo_historial': (600, 1130), 'pcs_bloqueadas': (1160, 1220), 'actividad': (40, 1480), 'claves_firma': (600, 1480)}, maximo=7)

# Arquitectura
def caja(d, x, y, w, h, titulo, lineas, fondo=AZUL_C):
    d.rounded_rectangle([x, y, x + w, y + h], radius=18, fill=fondo, outline=AZUL, width=3)
    d.text((x + 20, y + 16), titulo, font=f_txtb, fill=AZUL)
    for i, l in enumerate(lineas):
        d.text((x + 20, y + 62 + 34 * i), l, font=f_txt, fill=(0, 0, 0))

im = Image.new('RGB', (1800, 1000), 'white'); d = ImageDraw.Draw(im)
d.text((40, 20), 'Arquitectura de HelpDesk TI', font=f_gr, fill=AZUL)
d.rounded_rectangle([40, 90, 860, 960], radius=24, outline=GRIS, width=2)
d.text((60, 100), 'Equipo principal (servidor)', font=f_txtb, fill=GRIS)
caja(d, 80, 160, 740, 300, 'PostgreSQL 18 - base HelpDesk', ['41 tablas y 147 funciones', 'Reglas de estados, plazos y numeración', 'Cuenta limitada helpdesk_app', 'TLS con certificado propio'])
caja(d, 80, 500, 740, 230, 'HelpDesk TI (abierto)', ['Conexión automática de PCs nuevas', 'Archivado automático de tickets', 'Respaldos programados y a USB'])
caja(d, 80, 770, 740, 160, 'Respaldos', ['Dos veces al día, cifrados', 'Copia semanal externa'], fondo=(245, 245, 245))
BUS = 1120
for i, (t, r) in enumerate([('PC de TICs', 'Técnico / Administrador'), ('PC de TICs', 'Técnico / Administrador'), ('PC del personal', 'Usuario (portal)')]):
    y = 130 + i * 280
    caja(d, 1240, y, 520, 220, f'{t} {i + 1}', ['HelpDesk TI', r, 'Conexión cifrada (DPAPI)'])
    d.line([(BUS, y + 110), (1240, y + 110)], fill=AZUL, width=4)
d.line([(BUS, 240), (BUS, 800)], fill=AZUL, width=6)
d.text((BUS - 60, 810), 'Red interna', font=f_txtb, fill=AZUL)
d.line([(820, 310), (BUS, 310)], fill=AZUL, width=4)
d.text((835, 262), 'TCP 5432 (TLS)', font=f_txtb, fill=AZUL)
d.text((835, 322), 'PostgreSQL', font=f_txt, fill=GRIS)
d.line([(820, 615), (BUS, 615)], fill=AZUL, width=4)
d.text((835, 567), 'TCP 5443 / UDP 5444', font=f_txtb, fill=AZUL)
d.text((835, 627), 'Ingreso inicial y', font=f_txt, fill=GRIS)
d.text((835, 661), 'descubrimiento', font=f_txt, fill=GRIS)
im.save(os.path.join(salida, 'arquitectura.png')); print('arquitectura', im.size)

# Estructura del proyecto (proceso principal, puente y pantallas)
im = Image.new('RGB', (1800, 720), 'white'); d = ImageDraw.Draw(im)
d.text((40, 20), 'Estructura de la aplicación de escritorio', font=f_gr, fill=AZUL)
caja(d, 40, 110, 520, 560, 'src/renderer (pantallas)', ['React 19 + Ant Design 6', 'pages/: una pantalla', 'por opción del menú', 'components/: piezas', 'reutilizables', 'Llama a window.api'])
caja(d, 640, 110, 520, 560, 'src/preload (puente)', ['contextBridge', 'Expone solo las', 'funciones permitidas', 'como window.api', 'Sin acceso directo', 'a Node ni a la base'])
caja(d, 1240, 110, 520, 560, 'src/main (proceso principal)', ['ipc/: canales por módulo', 'sesion.ts: rol de la sesión', 'db.ts: conexión pg con TLS', 'inicioServidor/Cliente:', 'conexión automática', 'Llama funciones SQL'])
for xa in (560, 1160):
    d.line([(xa, 390), (xa + 80, 390)], fill=AZUL, width=5)
    d.polygon([(xa + 80, 380), (xa + 80, 400), (xa + 95, 390)], fill=AZUL)
d.text((40, 680), 'src/shared: tipos y reglas comunes a las tres partes', font=f_txt, fill=GRIS)
im.save(os.path.join(salida, 'estructura.png')); print('estructura', im.size)

# Casos de uso por rol
im = Image.new('RGB', (1800, 1180), 'white'); d = ImageDraw.Draw(im)
d.text((40, 20), 'Diagrama general de casos de uso', font=f_gr, fill=AZUL)
def actor(x, y, nombre):
    d.ellipse([x - 28, y, x + 28, y + 56], outline=AZUL, width=4)
    d.line([(x, y + 56), (x, y + 150)], fill=AZUL, width=4)
    d.line([(x - 55, y + 90), (x + 55, y + 90)], fill=AZUL, width=4)
    d.line([(x, y + 150), (x - 45, y + 220)], fill=AZUL, width=4)
    d.line([(x, y + 150), (x + 45, y + 220)], fill=AZUL, width=4)
    d.text((x - f_txtb.getlength(nombre) / 2, y + 235), nombre, font=f_txtb, fill=AZUL)
d.rounded_rectangle([420, 80, 1380, 1150], radius=24, outline=GRIS, width=3)
d.text((440, 92), 'Sistema HelpDesk TI', font=f_txtb, fill=GRIS)
casos = ['Ingresar al sistema', 'Registrar su orden de trabajo', 'Registrar ticket (Altas)', 'Atender ticket', 'Modificar y consultar tickets',
         'Controlar y rastrear equipos', 'Dar de baja tickets', 'Obtener reportes e informes', 'Gestionar inventario de equipos',
         'Actualizar escalafón', 'Gestionar cuentas', 'Respaldar y restaurar', 'Controlar las PCs conectadas']
pos = {}
for i, c in enumerate(casos):
    y = 140 + i * 77
    w = f_txt.getlength(c) + 60
    x = 900 - w / 2
    d.ellipse([x, y, x + w, y + 60], fill=AZUL_C, outline=AZUL, width=3)
    d.text((x + 30, y + 14), c, font=f_txt, fill=(0, 0, 0))
    pos[c] = (x, x + w, y + 30)
actor(180, 160, 'Usuario'); actor(180, 640, 'Técnico'); actor(1600, 420, 'Administrador')
for c in casos[:2]: d.line([(240, 260), (pos[c][0], pos[c][2])], fill=GRIS, width=2)
for c in [casos[0]] + casos[2:6]: d.line([(240, 740), (pos[c][0], pos[c][2])], fill=GRIS, width=2)
for c in [casos[0]] + casos[2:]: d.line([(1540, 520), (pos[c][1], pos[c][2])], fill=GRIS, width=2)
im.save(os.path.join(salida, 'casos_uso.png')); print('casos_uso', im.size)
