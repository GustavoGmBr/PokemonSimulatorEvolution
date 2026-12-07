"""Mede as folhas do jogo para ajustar sprites pelo tamanho da espécie.

Uso: python scripts/gerar-escala-sprites.py [pasta recursos/Pokemons]
Requer Pillow. Escreve somente metadados em apps/web/src/lib/sprite-fit.json.
"""
import json
import math
import sys
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'apps/web'
LIB = WEB / 'src/lib'
CATALOG = ROOT / 'packages/data/catalog'
NORMAL = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'recursos/Pokemons'
SHINY = NORMAL.with_name('Shinys')
OPAQUE = [255 if value > 40 else 0 for value in range(256)]


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def visible_size(height):
    # Comprime a diferença real para manter os menores reconhecíveis e os gigantes dentro da cena.
    return min(4.9, max(1.05, 0.72 + 1.1 * math.log2(1 + (height or 1) / 0.38)))


def poses(path):
    if not path.is_file():
        return None
    with Image.open(path) as sheet:
        w, h = sheet.width // 4, sheet.height // 4
        alpha = sheet.convert('RGBA').getchannel('A').point(OPAQUE)
        bounds = []
        for row in range(4):
            boxes = []
            for col in range(4):
                box = alpha.crop((col * w, row * h, (col + 1) * w, (row + 1) * h)).getbbox()
                if box:
                    boxes.append(box)
            if not boxes:
                bounds.append(None)
                continue
            left = min(box[0] for box in boxes)
            top = min(box[1] for box in boxes)
            right = max(box[2] for box in boxes)
            bottom = max(box[3] for box in boxes)
            bounds.append([round(value, 3) for value in (left / w, top / h, (right - left) / w, (bottom - top) / h)])
    fallback = next((box for box in bounds if box), None)
    return [box or fallback for box in bounds] if fallback else None


def main():
    heights = {entry['id']: entry['height'] for gen in range(1, 10) for entry in read(CATALOG / f'pokedex-gen-{gen}.json')}
    base = read(CATALOG / 'pokedex-index.json')
    hd = set(read(LIB / 'hd-form-sheets.json'))
    local_forms = read(LIB / 'form-sprites.json')
    forms = read(CATALOG / 'training.json')['forms']
    sizes = {entry['sprite']: visible_size(heights.get(entry['id'])) for entry in base if entry['sprite']}
    for species, variants in forms.items():
        for variant in variants:
            name = local_forms.get(variant['name'])
            if name:
                sizes[name] = visible_size(heights.get(int(species)))

    output = {}
    for name, size in sorted(sizes.items()):
        folder = WEB / 'public/formas' if name in hd else None
        a = poses((folder / 'Pokemons' if folder else NORMAL) / f'{name}.png')
        b = poses((folder / 'Shinys' if folder else SHINY) / f'{name}.png')
        if not a and not b:
            continue
        a = a or b
        extent = max(max(box[2:]) for box in a + (b or []))
        output[name] = [round(size, 3), extent, a]
        if b and b != a:
            output[name].append(b)

    missing = [entry['sprite'] for entry in base if entry['sprite'] and entry['sprite'] not in output]
    if missing:
        raise SystemExit(f'Folhas ausentes: {", ".join(missing)}')
    rows = [f'  {json.dumps(name)}: {json.dumps(fit, separators=(",", ":"))}' for name, fit in output.items()]
    (LIB / 'sprite-fit.json').write_text('{\n' + ',\n'.join(rows) + '\n}\n', encoding='utf-8')
    print(f'{len(output)} folhas medidas.')


if __name__ == '__main__':
    main()
