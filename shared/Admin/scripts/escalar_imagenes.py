#!/usr/bin/env python3
"""Completa las carpetas de imágenes más pequeñas a partir de la de 1000px.

Dentro de una carpeta base se esperan estas subcarpetas:

    1000px/   (origen)
    512px/    330px/    256px/    128px/    (destinos)

Para cada destino se buscan las imágenes que están en 1000px pero faltan en ese destino
(se comparan por nombre de archivo) y se crean sus copias escaladas a NxN píxeles.
Nunca se modifica ni se sobrescribe nada de lo que ya existe.

Uso:
    python3 escalar_imagenes.py                 # la carpeta base es la actual
    python3 escalar_imagenes.py /ruta/a/base
    python3 escalar_imagenes.py /ruta/a/base --simular   # solo muestra lo que haría

Requiere Pillow:  python3 -m pip install pillow

Si alguna imagen no es cuadrada, se ajusta dentro del cuadrado manteniendo la proporción y se
rellena el resto (transparente en PNG/WebP, blanco en JPEG) para que el resultado sea siempre NxN.
"""
import argparse
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Falta Pillow. Instálalo con:  python3 -m pip install pillow")

ORIGEN = 1000
DESTINOS = [512, 330, 256, 128]
EXTENSIONES = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"}
MUESTRA_MAX = 15   # nombres que se enseñan por carpeta en el resumen

REMUESTREO = getattr(Image, "Resampling", Image).LANCZOS


def nombre_carpeta(lado: int) -> str:
    return f"{lado}px"


def listar_imagenes(carpeta: Path) -> dict[str, Path]:
    """Imágenes de una carpeta, indexadas por nombre en minúsculas (macOS no distingue mayúsculas)."""
    imagenes = {}
    for ruta in sorted(carpeta.iterdir()):
        if ruta.is_file() and not ruta.name.startswith(".") and ruta.suffix.lower() in EXTENSIONES:
            imagenes[ruta.name.lower()] = ruta
    return imagenes


def fondo_para(modo: str):
    return {"RGBA": (0, 0, 0, 0), "LA": (0, 0), "RGB": (255, 255, 255), "L": 255}[modo]


def escalar(origen: Path, destino: Path, lado: int) -> bool:
    """Guarda en 'destino' la imagen 'origen' a lado×lado. Devuelve True si hubo que rellenar (no era cuadrada)."""
    es_jpeg = destino.suffix.lower() in {".jpg", ".jpeg"}
    with Image.open(origen) as original:
        imagen = ImageOps.exif_transpose(original)
        perfil_icc = original.info.get("icc_profile")

        tiene_alfa = imagen.mode in ("RGBA", "LA", "PA") or "transparency" in imagen.info
        if imagen.mode not in ("RGB", "RGBA", "L", "LA"):
            imagen = imagen.convert("RGBA" if tiene_alfa else "RGB")

        if es_jpeg and imagen.mode in ("RGBA", "LA"):
            # JPEG no admite transparencia: se aplana sobre blanco
            base = Image.new("RGBA", imagen.size, (255, 255, 255, 255))
            base.alpha_composite(imagen.convert("RGBA"))
            imagen = base.convert("RGB")
        elif es_jpeg and imagen.mode != "RGB":
            imagen = imagen.convert("RGB")

        imagen = ImageOps.contain(imagen, (lado, lado), method=REMUESTREO)

        relleno = imagen.size != (lado, lado)
        if relleno:
            lienzo = Image.new(imagen.mode, (lado, lado), fondo_para(imagen.mode))
            lienzo.paste(imagen, ((lado - imagen.width) // 2, (lado - imagen.height) // 2))
            imagen = lienzo

        opciones = {}
        if perfil_icc:
            opciones["icc_profile"] = perfil_icc
        sufijo = destino.suffix.lower()
        if sufijo == ".png":
            opciones["optimize"] = True
        elif sufijo in (".jpg", ".jpeg"):
            opciones.update(quality=95, optimize=True)
        elif sufijo == ".webp":
            opciones["quality"] = 95

        try:
            imagen.save(destino, **opciones)
        except Exception:
            destino.unlink(missing_ok=True)   # no dejar archivos a medias
            raise
    return relleno


def main() -> None:
    parser = argparse.ArgumentParser(description="Crea las imágenes que faltan en las carpetas de menor tamaño.")
    parser.add_argument("base", type=Path, nargs="?", default=Path("."), help="carpeta que contiene 1000px, 512px, etc. (por defecto, la actual)")
    parser.add_argument("--simular", action="store_true", help="mostrar lo que se haría sin crear nada")
    args = parser.parse_args()

    base = args.base.expanduser().resolve()
    carpeta_origen = base / nombre_carpeta(ORIGEN)
    if not carpeta_origen.is_dir():
        sys.exit(f"No encuentro la carpeta de origen: {carpeta_origen}")

    origen = listar_imagenes(carpeta_origen)
    print(f"Origen: {carpeta_origen}  ({len(origen)} imágenes)")
    if args.simular:
        print("MODO SIMULACIÓN: no se creará nada.\n")

    total_creadas = total_errores = 0
    for lado in DESTINOS:
        carpeta = base / nombre_carpeta(lado)
        creada = False
        if not carpeta.is_dir():
            if not args.simular:
                carpeta.mkdir(parents=True)
            creada = True
        existentes = listar_imagenes(carpeta) if carpeta.is_dir() else {}
        faltan = [ruta for clave, ruta in origen.items() if clave not in existentes]

        aviso = "  (carpeta nueva)" if creada else ""
        print(f"\n{nombre_carpeta(lado)}{aviso}: {len(existentes)} existentes, faltan {len(faltan)}")

        hechas, fallos, rellenadas = [], [], 0
        for ruta in faltan:
            if args.simular:
                hechas.append(ruta)
                continue
            try:
                if escalar(ruta, carpeta / ruta.name, lado):
                    rellenadas += 1
                hechas.append(ruta)
            except Exception as e:
                fallos.append((ruta, e))
        for ruta in hechas[:MUESTRA_MAX]:
            print(f"  + {ruta.name}")
        if len(hechas) > MUESTRA_MAX:
            print(f"  … y {len(hechas) - MUESTRA_MAX} más")
        for ruta, error in fallos:
            print(f"  ✗ {ruta.name}: {error}")
        if rellenadas:
            print(f"  (aviso: {rellenadas} no eran cuadradas y se han ajustado con relleno)")
        creadas, errores = len(hechas), len(fallos)
        verbo = "se crearían" if args.simular else "creadas"
        print(f"  → {verbo}: {creadas}" + (f", con error: {errores}" if errores else ""))
        total_creadas += creadas
        total_errores += errores

    print(f"\nTotal: {total_creadas} imágenes" + (" por crear." if args.simular else " creadas.") +
          (f" Errores: {total_errores}." if total_errores else ""))
    if total_errores:
        sys.exit(1)


if __name__ == "__main__":
    main()
