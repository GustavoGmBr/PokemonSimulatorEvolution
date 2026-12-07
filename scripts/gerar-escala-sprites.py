"""Mede o desenho de cada sprite do mapa e calcula o tamanho dele na tela, em tiles, pela altura real da espécie.

Uso: python scripts/gerar-escala-sprites.py [pasta recursos/Pokemons]
Grava apps/web/src/lib/sprite-fit.json: { SPRITE: [tamanho da caixa em tiles, parte do quadro abaixo dos pés] }.
Precisa de Pillow e da pasta recursos (que não vai no repositório).
"""
import json
import math
import os
import sys

from PIL import Image

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pasta = sys.argv[1] if len(sys.argv) > 1 else os.path.join(raiz, 'recursos', 'Pokemons')
catalogo = os.path.join(raiz, 'packages', 'data', 'catalog')

alturas = {}
for geracao in range(1, 10):
    for entrada in json.load(open(os.path.join(catalogo, f'pokedex-gen-{geracao}.json'), encoding='utf-8')):
        alturas[entrada['id']] = entrada['height']

def alvo(altura):
    """Altura que o desenho deve ter na tela, em tiles: cresce devagar com a altura real (m)."""
    return min(4.2, max(1.1, 0.9 + 0.8 * math.sqrt(altura)))

saida = {}
for entrada in json.load(open(os.path.join(catalogo, 'pokedex-index.json'), encoding='utf-8')):
    nome = entrada['sprite']
    if nome in saida:
        continue
    caminho = os.path.join(pasta, nome + '.png')
    if not os.path.exists(caminho):
        continue
    folha = Image.open(caminho).convert('RGBA')
    quadro = folha.width // 4
    caixa = folha.crop((0, 0, quadro, quadro)).getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
    if not caixa:
        continue
    largura = (caixa[2] - caixa[0]) / quadro
    altura = (caixa[3] - caixa[1]) / quadro
    ocupa = max(altura, largura * 0.85)
    lado = min(7.0, max(1.2, alvo(alturas.get(entrada['id'], 1.0)) / ocupa))
    saida[nome] = [round(lado, 2), round(1 - caixa[3] / quadro, 3)]

destino = os.path.join(raiz, 'apps', 'web', 'src', 'lib', 'sprite-fit.json')
json.dump(saida, open(destino, 'w', encoding='utf-8'), separators=(',', ':'), sort_keys=True)
print(len(saida), 'sprites em', destino)
