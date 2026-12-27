import json
import re
from collections import defaultdict

INPUT_FILE = "eu.dic"
OUTPUT_LISTA = "hitzak_ordenatuta.json"
OUTPUT_TALDEKA = "hitzak_taldeka.json"

DIPTONGOAK = {"ai", "ei", "oi", "ui", "au", "eu"}
BOKALAK = set("aeiouü")

def zenbatu_silabak(hitza: str) -> int:
    garbia = hitza.lower().replace("h", "")
    silabak = 0
    i = 0
    luzera = len(garbia)
    
    while i < luzera:
        if garbia[i] in BOKALAK:
            silabak += 1
            if i + 1 < luzera and garbia[i:i+2] in DIPTONGOAK:
                i += 2
                continue
        i += 1
        
    return silabak

def prozesatu_hiztegia():
    hitz_garbiak = set()

    try:
        with open(INPUT_FILE, "r", encoding="utf-8") as f:
            lerroak = f.readlines()
    except UnicodeDecodeError:
        with open(INPUT_FILE, "r", encoding="latin-1") as f:
            lerroak = f.readlines()

    for lerroa in lerroak[1:]:
        lerroa = lerroa.strip()
        if not lerroa:
            continue

        hitza = re.split(r"[/\t\s]", lerroa)[0]

        if hitza.islower() and re.match(r"^[a-zñü]+$", hitza):
            hitz_garbiak.add(hitza)

    emaitza_lista = []
    emaitza_taldeka = defaultdict(list)

    for hitza in hitz_garbiak:
        silabak = zenbatu_silabak(hitza)
        if silabak > 0:
            emaitza_lista.append({
                "hitza": hitza,
                "silabak": silabak,
                "luzera": len(hitza)
            })
            emaitza_taldeka[silabak].append(hitza)

    # 1. Ordenar lista: primero por número de sílabas (ascendente), luego alfabéticamente
    emaitza_lista.sort(key=lambda x: (x["silabak"], x["hitza"]))

    # 2. Ordenar diccionario agrupado: claves numéricas ordenadas y listas alfabéticas
    emaitza_taldeka_ordenatuta = {
        str(k): sorted(emaitza_taldeka[k])
        for k in sorted(emaitza_taldeka.keys())
    }

    with open(OUTPUT_LISTA, "w", encoding="utf-8") as f:
        json.dump(emaitza_lista, f, ensure_ascii=False, separators=(",", ":"))

    with open(OUTPUT_TALDEKA, "w", encoding="utf-8") as f:
        json.dump(emaitza_taldeka_ordenatuta, f, ensure_ascii=False, separators=(",", ":"))

    print(f"Eginda! {len(emaitza_lista)} hitz prozesatu dira.")
    print(f"Silaba kopuruak aurkituta: {list(emaitza_taldeka_ordenatuta.keys())}")

if __name__ == "__main__":
    prozesatu_hiztegia()

