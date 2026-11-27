# Avisos con la app cerrada · Alerta Confluencia

Cuando publicás una alerta desde el **Panel de alertas** (`admin.html`), GitHub manda solo un aviso con sonido y vibración a los celulares de las localidades que cambiaron, aunque tengan la app cerrada. También avisa cuando una alerta termina.

Se configura **una sola vez**. Son 4 pasos, unos 20 minutos. Todo es gratis.

## Cómo funciona

1. Cada persona toca **«Activar avisos»** en la app. Su celular queda anotado en una base de datos de Firebase con su localidad, sin nombre, teléfono ni ningún dato personal.
2. Vos publicás una alerta en el panel. Eso cambia `alerta.json` en GitHub.
3. GitHub ve el cambio y corre el envío (`.github/workflows/avisos.yml`). Calcula qué localidades cambiaron y manda el aviso solo a esos celulares.

## Paso 0 · Subir los archivos nuevos a GitHub

Subí al repositorio, reemplazando los anteriores:

- `index.html`, `admin.html`, `sw.js`, `icono-badge-96.png`, `LEEME-AVISOS.md`
- La carpeta `avisos` con sus 3 archivos: `logica.mjs`, `enviar.mjs`, `regiones.json`

El archivo de envío va en una carpeta que empieza con punto y a veces no se ve al arrastrar archivos. Por eso conviene crearlo a mano:

1. En el repositorio, tocá **Add file → Create new file**.
2. En el nombre escribí exactamente `.github/workflows/avisos.yml` (las barras crean las carpetas).
3. Pegá el contenido del archivo `avisos.yml` que viene en el zip y tocá **Commit changes**.

## Pasos 1 a 4 · Desde el Panel de alertas

Abrí el panel. En la sección **«Avisos con la app cerrada»** están los pasos con botones para copiar:

1. **Firebase:** crear el proyecto y la base de datos Firestore (São Paulo, modo producción) y pegar las reglas.
2. **Datos y llaves:** pegar el `projectId` y la `apiKey` de Firebase. El panel genera las llaves de avisos y guarda `push-config.json`.
3. **Secretos en GitHub** (Settings → Secrets and variables → Actions → New repository secret):
   - `VAPID_PUBLIC` y `VAPID_PRIVATE`: los muestra el panel. **La privada se ve una sola vez.**
   - `FIREBASE_SERVICE_ACCOUNT`: en Firebase, engranaje → Configuración del proyecto → Cuentas de servicio → **Generar nueva clave privada**. Pegá todo el contenido del archivo .json.
4. **Probar:** activá los avisos en tu celular, cerrá la app y publicá un **simulacro** con vencimiento de 10 minutos.

## Qué celulares reciben avisos con la app cerrada

| Celular | ¿Funciona? |
|---|---|
| Android con Chrome, Edge, Samsung Internet o Firefox | Sí, aunque no instalen la app |
| iPhone o iPad (iOS 16.4 o más nuevo) | Sí, **solo si agregaron la app a la pantalla de inicio** y la abren desde ahí |
| Computadora con Chrome, Edge o Firefox | Sí, con el navegador abierto |

En iPhone el aviso suena pero no vibra con patrón especial: lo decide el sistema.

## Si algo no anda

- **En el panel, «Último envío» dice que falló:** tocá el enlace y mirá el resumen. Casi siempre falta un secreto o está mal copiado.
- **Ver cada envío:** en GitHub, pestaña **Actions → Enviar avisos de alerta**. El resumen dice cuántos celulares hay anotados y a cuántos se les mandó.
- **Mandar una prueba sin cambiar la alerta:** Actions → Enviar avisos de alerta → **Run workflow** → marcá «Prueba» → Run. Manda la alerta vigente a todos los anotados. Si no hay ninguna alerta vigente, no manda nada.
- **Un celular no recibe:** revisá que tenga permitidas las notificaciones de la app y que no esté en modo «No molestar».

## Límites del plan gratis

- **Firebase:** alcanza para unos 50.000 celulares anotados y varias alertas por día.
- **GitHub Actions:** gratis e ilimitado en repositorios públicos.

## Importante

Los avisos son un apoyo. La alerta oficial la dan la AIC, el SMN, la empresa de la represa y Defensa Civil. Publicá solo alertas confirmadas por esas fuentes.
