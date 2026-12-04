#!/usr/bin/env python3
"""Gera as folhas de overworld das formas que ainda não têm folha desenhada à mão.

Cada folha usa a arte de 96×96 da PokéAPI (frente e costas) sem reduzir: só amplia 2× sem suavizar.
Layout igual ao das outras folhas (4×4): linhas frente, esquerda, direita e costas; colunas = passos (um balanço).
As folhas vão para apps/web/public/formas/ e entram no pacote do jogo, então chegam pela atualização normal.

Quando uma folha definitiva ficar pronta, tire o nome de apps/web/src/lib/hd-form-sheets.json, apague o PNG de
public/formas/ e coloque o arquivo definitivo em recursos/Pokemons e recursos/Shinys.

Uso (precisa de Pillow): python3 scripts/gerar-formas.py
"""
import io
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / 'apps/web/src/lib'
OUT = ROOT / 'apps/web/public/formas'
SOURCE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'
CELL, FLOOR, SCALE, STEP = 96, 90, 2, 1


def download(path):
    with urllib.request.urlopen(SOURCE + path, timeout=60) as response:
        image = Image.open(io.BytesIO(response.read())).convert('RGBA')
    box = image.getbbox()
    if not box:
        raise ValueError(f'imagem vazia: {path}')
    return image.crop(box)


def sheet(front, back):
    result = Image.new('RGBA', (CELL * 4, CELL * 4))
    for row, art in enumerate((front, front, front.transpose(Image.Transpose.FLIP_LEFT_RIGHT), back)):
        left = (CELL - art.width) // 2
        top = min(max(FLOOR - art.height, STEP), CELL - art.height)
        for column in range(4):
            lift = STEP if column % 2 and top >= STEP else 0
            result.paste(art, (column * CELL + left, row * CELL + top - lift))
    return result.resize((result.width * SCALE, result.height * SCALE), Image.Resampling.NEAREST)


def indexed(image):
    """PNG com paleta, sem perder nenhuma cor (a arte tem poucas): arquivos bem menores."""
    pixels = list(image.getdata())
    colors = sorted({pixel if pixel[3] else (0, 0, 0, 0) for pixel in pixels}, key=lambda color: color[3])
    if len(colors) > 256:
        return image
    index = {color: number for number, color in enumerate(colors)}
    result = Image.new('P', image.size)
    result.putdata([index[pixel if pixel[3] else (0, 0, 0, 0)] for pixel in pixels])
    result.putpalette([channel for color in colors for channel in color[:3]])
    result.info['transparency'] = bytes(color[3] for color in colors)
    return result


def build(job):
    name, sprite_id = job
    for folder, prefix in (('Pokemons', ''), ('Shinys', 'shiny/')):
        image = sheet(download(f'{prefix}{sprite_id}.png'), download(f'back/{prefix}{sprite_id}.png'))
        indexed(image).save(OUT / folder / f'{name}.png', optimize=True)


def main():
    sheets = json.loads((LIB / 'form-sprites.json').read_text())
    forms = json.loads((ROOT / 'packages/data/catalog/training.json').read_text())['forms']
    names = json.loads((LIB / 'hd-form-sheets.json').read_text())
    ids = {sheets[form['name']]: form['spriteId'] for group in forms.values() for form in group}
    for folder in ('Pokemons', 'Shinys'):
        (OUT / folder).mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(build, [(name, ids[name]) for name in names]))
    print(f'{len(names)} formas geradas em {OUT}')


if __name__ == '__main__':
    main()
