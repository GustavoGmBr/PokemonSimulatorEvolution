// Deixa o `node --test` carregar as regras do jogo como o Vite carrega: imports sem extensão, o atalho "@/" e JSON sem atributo.
import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const source = new URL('../src/', import.meta.url);

const isFile = (url) => { const path = fileURLToPath(url); return existsSync(path) && statSync(path).isFile(); };

export async function resolve(specifier, context, next) {
  const target = specifier.startsWith('@/') ? new URL(specifier.slice(2), source).href : specifier;
  if ((target.startsWith('.') || target.startsWith('file:')) && context.parentURL?.startsWith('file:')) {
    const base = new URL(target, context.parentURL);
    for (const suffix of ['', '.ts', '.tsx', '/index.ts']) {
      const candidate = new URL(base.href.replace(/(\?.*)?$/, (query) => suffix + query));
      if (isFile(new URL(candidate.pathname, pathToFileURL('/')))) return next(candidate.href, context);
    }
  }
  return next(target, context);
}

export async function load(url, context, next) {
  if (url.endsWith('.json') && context.importAttributes?.type !== 'json') {
    return { format: 'module', source: `export default ${await readFile(new URL(url), 'utf8')};`, shortCircuit: true };
  }
  const result = await next(url, context);
  // `import.meta.env` é do Vite; fora dele vale o endereço raiz.
  if (url.startsWith(source.href) && result.source) {
    const text = String(result.source);
    if (text.includes('import.meta.env')) return { ...result, source: text.replaceAll('import.meta.env', '({ BASE_URL: "/" })') };
  }
  return result;
}
