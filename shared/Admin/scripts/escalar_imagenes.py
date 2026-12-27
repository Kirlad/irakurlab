#!/usr/bin/env python3
"""Completa las variantes de tamaño JPEG de las imágenes originales.

Las imágenes originales están directamente en una carpeta base, por ejemplo:

    pictures/bankua.jpeg

Para cada original crea, si faltan, estas variantes en la misma carpeta:

    pictures/bankua-128.jpeg
    pictures/bankua-256.jpeg
    pictures/bankua-330.jpeg
    pictures/bankua-512.jpeg

Uso:
    python3 escalar_imagenes.py /ruta/a/pictures
    python3 escalar_imagenes.py /ruta/a/pictures --simular

Si no se indica una carpeta base, se usa la carpeta actual. En modo simulación
no crea ni modifica archivos: solo muestra lo que haría.

Requiere Pillow:
    python3 -m pip install pillow
"""
import argparse
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Falta Pillow. Instálalo con: python3 -m pip install pillow")


TAMANOS = (128, 256, 330, 512)
EXTENSIONES_ORIGINALES = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}
SUFIJO_TAMANO = re.compile(r"-((?:128)|(?:256)|(?:330)|(?:512))(?:\.(?:jpe?g|png|webp|bmp|tiff?))$", re.IGNORECASE)
MUESTRA_MAX = 15

REMUESTREO = getattr(Image, "Resampling", Image).LANCZOS


def es_variante(ruta: Path) -> bool:
    return bool(SUFIJO_TAMANO.search(ruta.name))


def listar_originales(carpeta: Path) -> dict[str, tuple[str, Path]]:
    originales = {}
    for ruta in sorted(carpeta.iterdir()):
        if (
            ruta.is_file()
            and not ruta.name.startswith(".")
            and ruta.suffix.lower() in EXTENSIONES_ORIGINALES
            and not es_variante(ruta)
        ):
            stem = ruta.stem
            originales[stem.lower()] = (stem, ruta)
    return originales


def ruta_variante(carpeta: Path, stem: str, tamaño: int) -> Path:
    return carpeta / f"{stem}-{tamaño}.jpeg"


def escalar(origen: Path, destino: Path, lado: int) -> bool:
    """Crea una variante cuadrada NxN. Devuelve True si rellenó la imagen."""
    with Image.open(origen) as original:
        imagen = ImageOps.exif_transpose(original)
        perfil_icc = original.info.get("icc_profile")

        tiene_alfa = imagen.mode in ("RGBA", "LA", "PA") or "transparency" in imagen.info
        if imagen.mode not in ("RGB", "RGBA", "L", "LA"):
            imagen = imagen.convert("RGBA" if tiene_alfa else "RGB")

        if imagen.mode in ("RGBA", "LA"):
            base = Image.new("RGBA", imagen.size, (255, 255, 255, 255))
            base.alpha_composite(imagen.convert("RGBA"))
            imagen = base.convert("RGB")
        elif imagen.mode != "RGB":
            imagen = imagen.convert("RGB")

        imagen = ImageOps.contain(imagen, (lado, lado), method=REMUESTREO)
        relleno = imagen.size != (lado, lado)

        if relleno:
            lienzo = Image.new("RGB", (lado, lado), (255, 255, 255))
            lienzo.paste(imagen, ((lado - imagen.width) // 2, (lado - imagen.height) // 2))
            imagen = lienzo

        opciones = {"quality": 95, "optimize": True}
        if perfil_icc:
            opciones["icc_profile"] = perfil_icc

        try:
            imagen.save(destino, "JPEG", **opciones)
        except Exception:
            destino.unlink(missing_ok=True)
            raise

    return relleno


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Crea variantes JPEG -128, -256, -330 y -512 a partir de imágenes originales."
    )
    parser.add_argument(
        "base",
        type=Path,
        nargs="?",
        default=Path("."),
        help="carpeta que contiene las imágenes originales (por defecto, la actual)",
    )
    parser.add_argument(
        "--simular",
        action="store_true",
        help="mostrar lo que se haría sin crear ni modificar nada",
    )
    args = parser.parse_args()

    base = args.base.expanduser().resolve()
    if not base.is_dir():
        sys.exit(f"No encuentro la carpeta base: {base}")

    originales = listar_originales(base)
    print(f"Base: {base}")
    print(f"Imágenes originales sin coletilla: {len(originales)}")
    if args.simular:
        print("MODO SIMULACIÓN: no se creará ni modificará nada.\n")

    total_faltan = 0
    total_creadas = 0
    total_errores = 0

    for stem_lower in sorted(originales):
        stem, origen = originales[stem_lower]
        faltan = []
        for tamaño in TAMANOS:
            destino = ruta_variante(base, stem, tamaño)
            if not destino.is_file():
                faltan.append((tamaño, destino))

        if not faltan:
            continue

        print(f"\n{stem}: faltan {len(faltan)} variantes")
        for tamaño, destino in faltan:
            print(f"  + {destino.name}")
            if args.simular:
                continue
            try:
                escalar(origen, destino, tamaño)
                total_creadas += 1
            except Exception as error:
                print(f"  ✗ {destino.name}: {error}")
                total_errores += 1
        total_faltan += len(faltan)

    if total_faltan == 0:
        print("\nTodas las variantes existen.")
    elif args.simular:
        print(f"\nTotal: {total_faltan} variantes por crear.")
    else:
        print(f"\nTotal: {total_creadas} variantes creadas.")

    if total_errores:
        print(f"Errores: {total_errores}")
        sys.exit(1)


if __name__ == "__main__":
    main()
