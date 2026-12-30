# Código común

| Archivo | Qué contiene |
|---|---|
| `frame.js` / `frame.css` | Barra superior y aspecto base |
| `comun.js` | Estado guardado, mayúsculas, barajar, mensajes, diccionarios, ⚙️ Ezarpenak |
| `comun.css` | Estilos repetidos (botones, ventanas) |
| `euskera.js` | Separación en sílabas |
| `catalog.js` | Lectura de `katalogoa.json` |
| `arrastre.js` | Arrastrar y soltar (Taldeak, Bikoteak) |
| `silabas-juego.js` | Funciones comunes de Irudiak y Hitzak+ |

Una app puede sustituir una función declarando otra con el mismo nombre.
Al cambiar un archivo, sube su `?v=` en los HTML.
