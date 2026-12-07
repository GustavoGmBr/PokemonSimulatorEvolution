import type { Theme } from './zone-themes';

type Landmark = { left: number; top: number; width: number; height: number };

/** Acabamento próprio do marco de cada bioma, sobre a construção base. */
export function detailLandmark(pen: CanvasRenderingContext2D, theme: Theme, site: Landmark) {
  const { left, top, width, height } = site;
  const center = Math.floor(width / 2);
  const b = theme.building;
  const rect = (color: string, x: number, y: number, w: number, h = 1) => {
    pen.fillStyle = color;
    pen.fillRect(left + x, top + y, w, h);
  };
  const windowPair = (y: number, frame: string, glass: string) => {
    for (const x of [18, width - 30]) {
      rect(b.wallDark, x - 2, y - 1, 16, 15);
      rect(frame, x - 1, y, 14, 12);
      rect(glass, x + 1, y + 2, 10, 8);
      rect(frame, x + 5, y + 2, 2, 8);
      rect(frame, x + 1, y + 5, 10);
    }
  };
  const steps = (color: string, shadow: string) => {
    for (let i = 0; i < 3; i++) {
      rect(shadow, center - 14 - i * 2, height + i * 2, 28 + i * 4, 2);
      rect(color, center - 14 - i * 2, height + i * 2, 28 + i * 4);
    }
  };

  switch (theme.biome) {
    case 'campina':
      windowPair(35, '#ecddb8', '#55493a');
      rect(b.trim, 4, height - 6, width - 8, 2);
      rect(b.door, center - 10, height - 6, 20, 2);
      for (const x of [11, width - 23]) {
        rect('#a86f39', x, height - 6, 12, 7);
        rect('#d9ae57', x, height - 7, 12, 4);
        rect('#8f612f', x + 3, height - 7, 1, 8);
        rect('#8f612f', x + 8, height - 7, 1, 8);
      }
      break;
    case 'floresta':
      for (let y = 31; y < height; y += 5) {
        rect(b.wallDark, 0, y, center - 15);
        rect(b.wallDark, center + 15, y, center - 15);
      }
      windowPair(34, '#64452a', '#edb968');
      rect('#654c35', width - 29, 0, 9, 15);
      rect('#b58a5e', width - 31, -2, 13, 3);
      steps('#a87c50', '#614832');
      break;
    case 'litoral':
      windowPair(35, '#f4e5bc', '#477b84');
      for (const x of [5, width - 10]) {
        rect('#3c757e', x, 28, 5, height - 28);
        rect('#7cb7ad', x, 28, 2, height - 28);
      }
      rect('#3c757e', center - 13, 25, 26, 7);
      rect('#f4e5bc', center - 12, 25, 24, 2);
      steps('#ce9e63', '#8d683f');
      break;
    case 'vulcao':
      for (const x of [18, width - 30]) {
        rect('#251f25', x, 36, 12, 15);
        rect('#a94c32', x + 2, 38, 8, 10);
        rect('#ffbc68', x + 4, 41, 4, 6);
        rect('#5e4040', x - 1, 49, 14, 2);
      }
      for (const x of [11, width - 21]) {
        rect('#392c33', x, 2, 10, 22);
        rect('#77504a', x, 2, 3, 18);
        rect('#4a3437', x - 2, 0, 14, 4);
      }
      steps('#9c644c', '#513b3b');
      break;
    case 'caverna':
      for (const x of [13, width - 16]) {
        rect('#362c2c', x - 2, 25, 7, height - 25);
        rect('#97704c', x, 25, 2, height - 26);
        rect('#3b373f', x - 4, 38, 11, 9);
        rect('#e5ad57', x - 1, 40, 5, 4);
      }
      rect('#362c2c', 0, 24, width, 5);
      rect('#a1764f', 0, 24, width, 2);
      for (let y = height - 8; y <= height + 20; y += 7) rect('#584239', center - 11, y, 22, 3);
      for (const x of [center - 7, center + 6]) {
        rect('#34313e', x, height - 10, 3, 33);
        rect('#a1989e', x, height - 10, 1, 33);
      }
      break;
    case 'pantano':
      rect('#444941', center - 2, -13, 4, 16);
      rect('#687163', center - 5, -9, 10, 3);
      for (const x of [21, width - 31]) {
        rect('#313a37', x + 2, 34, 6, 16);
        rect('#313a37', x, 37, 10, 14);
        rect('#748880', x + 3, 38, 2, 8);
        rect('#525c55', x - 1, 50, 12, 2);
      }
      rect('#475647', 0, height - 5, 22, 5);
      rect('#475647', width - 19, height - 4, 19, 4);
      break;
    case 'tecnologico':
      for (const x of [12, width - 49]) {
        rect('#263c58', x, 5, 37, 20);
        rect('#567a9e', x + 2, 7, 33, 16);
        for (let u = 4; u < 33; u += 6) rect('#334c70', x + u, 7, 1, 16);
        rect('#97bfcc', x + 2, 9, 33);
        rect('#334c70', x, 16, 37);
      }
      rect('#415a75', 3, 37, width - 6, 8);
      rect('#80bfce', 5, 38, width - 10, 2);
      rect(b.door, center - 11, height - 26, 22, 26);
      rect('#7eabc1', center - 10, height - 25, 20, 2);
      rect('#52d2e7', center - 1, height - 24, 2, 22);
      steps('#a5bbc5', '#4c647b');
      break;
    case 'pico':
      rect('#eff7f5', -7, 7, width + 14, 3);
      rect('#c7dce6', -4, 10, 24, 2);
      rect('#eff7f5', 7, 19, width - 14, 3);
      for (const x of [15, width - 20]) {
        rect('#7b4130', x - 1, 29, 8, 19);
        rect('#e79d58', x, 32, 6, 10);
        rect('#f8cd7e', x + 1, 33, 4, 3);
      }
      steps('#d8e3e6', '#8fa6b8');
      break;
    case 'santuario':
      for (const x of [12, width - 25]) {
        rect('#aa99c6', x, 29, 13, height - 29);
        rect('#e6daee', x + 2, 29, 3, height - 30);
        rect('#6e5a9b', x + 6, 34, 3, 13);
        rect('#b8f2e1', x + 6, 35, 3, 5);
        rect('#f0e7f5', x - 2, 27, 17, 3);
      }
      rect('#6c5098', center - 7, 6, 14, 14);
      rect('#8de0d6', center - 2, 7, 4, 12);
      rect('#c5fff0', center - 5, 10, 10, 5);
      steps('#d7cce5', '#9a89b5');
      break;
  }
}
