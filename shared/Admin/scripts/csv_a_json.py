#!/usr/bin/env python3
"""Convierte un CSV de palabras (una por línea) en un JSON agrupado por número de sílabas,
con el mismo formato que hitzak_taldeka.json:  {"1": [...], "2": [...], ...}

Las sílabas se cuentan con la misma función que usa procesar_dic.py (debe estar en esta carpeta).

Uso:
    python3 csv_a_json.py Animaliak.csv                  # crea Animaliak.json
    python3 csv_a_json.py Animaliak.csv salida.json      # con otro nombre de salida
    python3 csv_a_json.py Animaliak.csv --cabecera       # si la primera línea es un título

Si el CSV tiene varias columnas (separadas por coma, punto y coma o tabulador),
se usa solo la primera.
"""
import argparse
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
try:
    from dic_a_json import zenbatu_silabak
except ImportError:
    sys.exit("No encuentro dic_a_json.py: este script debe estar en la misma carpeta.")

# Letras del euskara; se admiten palabras compuestas con guion y expresiones separadas por un espacio
PALABRA_VALIDA = re.compile(r"^[a-zñü]+([ -][a-zñü]+)*$")


def leer_lineas(ruta: Path) -> list[str]:
    try:
        return ruta.read_text(encoding="utf-8-sig").splitlines()
    except UnicodeDecodeError:
        return ruta.read_text(encoding="latin-1").splitlines()


def main() -> None:
    parser = argparse.ArgumentParser(description="CSV de palabras -> JSON agrupado por número de sílabas")
    parser.add_argument("csv", type=Path, help="archivo CSV de entrada")
    parser.add_argument("json", type=Path, nargs="?", help="archivo JSON de salida (por defecto, el del CSV con extensión .json)")
    parser.add_argument("--cabecera", action="store_true", help="saltar la primera línea del CSV")
    args = parser.parse_intermixed_args()

    salida = args.json or args.csv.with_suffix(".json")
    lineas = leer_lineas(args.csv)
    if args.cabecera:
        lineas = lineas[1:]

    grupos = defaultdict(set)
    vistas = set()
    repetidas, rechazadas, sin_vocal = [], [], []
    leidas = 0

    for linea in lineas:
        celda = re.split(r"[;,\t]", linea)[0]
        palabra = " ".join(unicodedata.normalize("NFC", celda).strip().lower().split())
        if not palabra:
            continue
        leidas += 1

        if not PALABRA_VALIDA.match(palabra):
            rechazadas.append(palabra)
            continue
        if palabra in vistas:
            repetidas.append(palabra)
            continue
        vistas.add(palabra)

        # Cada parte de un compuesto se cuenta por separado: el guion corta la sílaba
        silabas = sum(zenbatu_silabak(parte) for parte in palabra.split("-"))
        if silabas == 0:
            sin_vocal.append(palabra)
            continue
        grupos[silabas].add(palabra)

    # Claves ordenadas por número de sílabas y palabras en orden alfabético (como hitzak_taldeka.json)
    resultado = {str(n): sorted(grupos[n]) for n in sorted(grupos)}
    with open(salida, "w", encoding="utf-8") as f:
        json.dump(resultado, f, ensure_ascii=False, separators=(",", ":"))

    total = sum(len(v) for v in resultado.values())
    print(f"{leidas} palabras leídas de {args.csv.name} -> {total} en {salida}")
    for n, palabras in resultado.items():
        print(f"  {n} sílaba(s): {len(palabras)}")
    if repetidas:
        print(f"Repetidas (ignoradas): {', '.join(repetidas)}")
    if rechazadas:
        print(f"Con caracteres no válidos (ignoradas): {', '.join(rechazadas)}")
    if sin_vocal:
        print(f"Sin vocales (ignoradas): {', '.join(sin_vocal)}")


if __name__ == "__main__":
    main()
