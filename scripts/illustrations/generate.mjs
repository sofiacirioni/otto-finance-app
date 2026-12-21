#!/usr/bin/env node
/**
 * Genera los componentes de las ilustraciones (Pet, Not found, Deco, Accessory) y de los
 * íconos del menú a partir de los SVG exportados de Figma. Ver
 * docs/decisiones/0006-ilustraciones-svg.md.
 *
 * Uso: node scripts/illustrations/generate.mjs <carpeta-con-los-svg> [--only <kind>]
 *
 * La carpeta tiene que tener un SVG por entrada de `manifest.json`, con el nombre `<file>.svg`.
 * - Ilustraciones: exportadas desde Figma tal cual (el export trae el fondo del canvas, el
 *   rectángulo de la página y el borde del component set; este script se queda solo con la
 *   variante).
 * - Íconos (`kind: "icon"`): el SVG del nodo solo, del tamaño del ícono (el que devuelven
 *   `download_assets` o `get_design_context` del MCP de Figma). Sus colores no quedan fijos:
 *   `colors` del manifest traduce cada hex a un rol, y el componente recibe el color de cada
 *   rol, que sale de los tokens del tema.
 *
 * `--only <kind>` regenera solo ese grupo (`icon`, `pet`, `notFound`, `deco`, `accessory`), así
 * no hace falta exportar todo de nuevo para cambiar un ícono.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const outDir = join(root, 'src/features/pet/ui/generated');
const iconOutDir = join(root, 'src/features/navigation/ui/generated');

const kinds = ['pet', 'notFound', 'deco', 'accessory', 'icon'];
const [svgDir, onlyFlag, onlyKind] = process.argv.slice(2);
if (!svgDir || (onlyFlag && (onlyFlag !== '--only' || !kinds.includes(onlyKind)))) {
  console.error(
    `Uso: node scripts/illustrations/generate.mjs <carpeta-con-los-svg> [--only ${kinds.join('|')}]`,
  );
  process.exit(1);
}
const wants = (kind) => !onlyKind || onlyKind === kind;

const manifest = JSON.parse(readFileSync(join(here, 'manifest.json'), 'utf8'));

// ---------------------------------------------------------------------------------------------
// Parser mínimo: el SVG de Figma es XML regular (atributos con comillas dobles, sin CDATA).

function parse(xml) {
  const rootNode = { tag: '#root', attrs: {}, children: [] };
  const stack = [rootNode];
  const tagRe = /<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g;
  let match;
  while ((match = tagRe.exec(xml))) {
    const [, closing, tag, rawAttrs, selfClosing] = match;
    if (closing) {
      stack.pop();
      continue;
    }
    const attrs = {};
    for (const [, name, value] of rawAttrs.matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[name] = value;
    const node = { tag, attrs, children: [] };
    stack.at(-1).children.push(node);
    if (!selfClosing) stack.push(node);
  }
  return rootNode;
}

function* walk(node) {
  yield node;
  for (const child of node.children) yield* walk(child);
}

// ---------------------------------------------------------------------------------------------
// Conversión a react-native-svg

const elementNames = {
  g: 'G',
  path: 'Path',
  ellipse: 'Ellipse',
  circle: 'Circle',
  rect: 'Rect',
  clipPath: 'ClipPath',
  defs: 'Defs',
};
const shapes = new Set(['path', 'ellipse', 'circle', 'rect']);
const droppedAttrs = new Set(['id', 'style', 'maskUnits', 'xmlns', 'mask']);

const camel = (name) => name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const normalizeColor = (value) => (/^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : value);

/**
 * Convierte un nodo en JSX. `refs` traduce ids de máscaras/recortes a ids únicos.
 * Con `colorRoles` (íconos), cada color se reemplaza por `colors.<rol>`.
 */
function toJsx(node, refs, used, colorRoles) {
  const name = elementNames[node.tag];
  if (!name) throw new Error(`Elemento SVG no soportado: <${node.tag}>`);

  const attrs = [];
  for (const [key, raw] of Object.entries(node.attrs)) {
    if (droppedAttrs.has(key)) continue;
    let value = normalizeColor(raw);
    if (key === 'clip-path') {
      value = refUrl(value, refs, used);
    }
    if (colorRoles && /^#[0-9a-f]{6}$/.test(value)) {
      const role = colorRoles[value];
      if (!role) throw new Error(`Color sin rol en "colors" del manifest: ${value}`);
      // Expresión JSX, no string: se marca para escribirla sin comillas.
      value = { expr: `colors.${role}` };
    }
    attrs.push([camel(key), value]);
  }
  // Las máscaras de Figma acá son siempre una forma opaca: se dibujan como recorte.
  if (node.attrs.mask) attrs.push(['clipPath', refUrl(node.attrs.mask, refs, used)]);
  // Sin `fill`, SVG pinta negro: el export de Figma depende de `fill="none"` en la raíz.
  if (shapes.has(node.tag) && !('fill' in node.attrs)) attrs.push(['fill', 'none']);

  const props = attrs
    .map(([k, v]) => (typeof v === 'object' ? `${k}={${v.expr}}` : `${k}="${v}"`))
    .join(' ');
  const children = node.children.filter((c) => c.tag !== 'mask');
  const childrenJsx = () => children.map((c) => toJsx(c, refs, used, colorRoles)).join('\n');

  // Un <g> sin atributos útiles no aporta nada: se reemplaza por sus hijos.
  if (node.tag === 'g' && attrs.length === 0) return childrenJsx();
  if (children.length === 0) return `<${name} ${props} />`;
  return `<${name} ${props}>\n${childrenJsx()}\n</${name}>`;
}

function refUrl(value, refs, used) {
  const id = value.match(/^url\(#(.+)\)$/)?.[1];
  const unique = id && refs.get(id);
  if (!unique) throw new Error(`Referencia sin definir: ${value}`);
  used.add(id);
  return `url(#${unique})`;
}

/** Recortes que usa la variante: los <mask> y <clipPath> referenciados, como <ClipPath>. */
function defsJsx(doc, variant, refs, used) {
  const defs = [];
  for (const node of walk(doc)) {
    if ((node.tag === 'mask' || node.tag === 'clipPath') && used.has(node.attrs.id)) {
      // Del recorte solo importa la forma: el color de relleno se descarta.
      const shapesJsx = node.children
        .map((c) => toJsx(c, refs, new Set()).replace(/ fill="[^"]*"/g, ''))
        .join('\n');
      defs.push(`<ClipPath id="${refs.get(node.attrs.id)}">\n${shapesJsx}\n</ClipPath>`);
    }
  }
  // Solo deberían aparecer recortes de dentro de la variante.
  for (const id of used) {
    const inside = [...walk(variant)].some((n) => n.attrs.id === id);
    if (!inside) throw new Error(`La variante usa un recorte de fuera de ella: ${id}`);
  }
  return defs.length ? `<Defs>\n${defs.join('\n')}\n</Defs>` : '';
}

/** Posición del marco del componente dentro del SVG exportado. */
function frameOffset(doc, item) {
  const pageRect = [...walk(doc)].find(
    (n) => n.tag === 'rect' && n.attrs.width === '1802' && n.attrs.height === '9741',
  );
  if (!pageRect) throw new Error(`${item.file}: no encontré el rectángulo de la página`);
  const [tx, ty] = (pageRect.attrs.transform?.match(/translate\(([-\d.]+) ([-\d.]+)\)/) ?? [])
    .slice(1)
    .map(Number);
  // El rectángulo de la página está en (0, 0) del frame: su translate es el origen del export.
  const round = (n) => Math.round(n * 100) / 100;
  return { x: round(item.frame.x + (tx ?? 0)), y: round(item.frame.y + (ty ?? 0)) };
}

function convert(item) {
  const xml = readFileSync(join(svgDir, `${item.file}.svg`), 'utf8');
  const doc = parse(xml);
  const svg = doc.children[0];
  const variant = [...walk(doc)].find((n) => n.tag === 'g' && n.attrs.id === item.figmaName);
  if (!variant) throw new Error(`${item.file}: no encontré la variante "${item.figmaName}"`);

  const componentName = item.file
    .split('-')
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join('');
  const refs = new Map();
  let n = 0;
  for (const node of walk(doc)) {
    if (node.tag === 'mask' || node.tag === 'clipPath') {
      refs.set(node.attrs.id, `${item.file}-clip-${n++}`);
    }
  }

  const used = new Set();
  const body = variant.children.map((c) => toJsx(c, refs, used)).join('\n');
  const defs = defsJsx(doc, variant, refs, used);
  const offset = frameOffset(doc, item);

  return {
    componentName,
    width: Number(svg.attrs.width),
    height: Number(svg.attrs.height),
    frame: { ...offset, width: item.frame.width, height: item.frame.height },
    jsx: `${defs}\n${body}`.trim(),
  };
}

/** Un ícono: el SVG del nodo solo, con los colores reemplazados por roles. */
function convertIcon(item) {
  const xml = readFileSync(join(svgDir, `${item.file}.svg`), 'utf8');
  const doc = parse(xml);
  const svg = doc.children[0];
  const group = [...walk(doc)].find((n) => n.tag === 'g' && n.attrs.id === item.figmaName);
  if (!group) throw new Error(`${item.file}: no encontré el grupo "${item.figmaName}"`);

  const colorRoles = Object.fromEntries(
    Object.entries(item.colors).map(([hex, role]) => [hex.toLowerCase(), role]),
  );
  const roles = [...new Set(Object.values(colorRoles))].sort();
  const componentName = item.file
    .split('-')
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join('');
  return {
    componentName,
    width: Number(svg.attrs.width),
    height: Number(svg.attrs.height),
    roles,
    jsx: group.children.map((c) => toJsx(c, new Map(), new Set(), colorRoles)).join('\n'),
  };
}

// ---------------------------------------------------------------------------------------------
// Archivos generados

const header = `// Generado por scripts/illustrations/generate.mjs a partir de Figma. No editar a mano.
// Ver docs/decisiones/0006-ilustraciones-svg.md.`;

function usedElements(jsx) {
  const names = new Set();
  for (const [, name] of jsx.matchAll(/<([A-Z][a-zA-Z]*)/g)) names.add(name);
  return [...names].sort();
}

function writeModule(fileName, exportName, comment, entries) {
  const allJsx = entries.map(([, e]) => e.jsx).join('\n');
  const body = entries
    .map(
      ([key, e]) => `  ${JSON.stringify(key)}: {
    width: ${e.width},
    height: ${e.height},
    frame: ${JSON.stringify(e.frame)},
    Content: function ${e.componentName}() {
      return (
        <>
${e.jsx}
        </>
      );
    },
  },`,
    )
    .join('\n');

  const source = `${header}
import { ${usedElements(allJsx).join(', ')} } from 'react-native-svg';

import type { Illustration } from '../illustration';

/** ${comment} */
export const ${exportName} = {
${body}
} satisfies Record<string, Illustration>;
`;
  const path = join(outDir, fileName);
  writeFileSync(path, source);
  return path;
}

function writeIconModule(fileName, exportName, comment, entries) {
  const allJsx = entries.map(([, e]) => e.jsx).join('\n');
  const body = entries
    .map(([key, e]) => {
      const roles = e.roles.map((r) => JSON.stringify(r)).join(' | ');
      return `  ${JSON.stringify(key)}: {
    width: ${e.width},
    height: ${e.height},
    Content: function ${e.componentName}({ colors }: IconContentProps<${roles}>) {
      return (
        <>
${e.jsx}
        </>
      );
    },
  },`;
    })
    .join('\n');

  const source = `${header}
import { ${usedElements(allJsx).join(', ')} } from 'react-native-svg';

import type { IconContentProps } from '../icon';

/** ${comment} */
export const ${exportName} = {
${body}
};
`;
  const path = join(iconOutDir, fileName);
  writeFileSync(path, source);
  return path;
}

const byKind = (kind) => manifest.items.filter((i) => i.kind === kind);
const written = [];

if (wants('icon')) {
  written.push(
    writeIconModule(
      'menu-icons.tsx',
      'menuIcons',
      'Íconos de la barra inferior (componente `menu` de Figma), en estado inactivo y activo.',
      byKind('icon').map((i) => [i.key, convertIcon(i)]),
    ),
  );
}

for (const pet of wants('pet') ? ['otto', 'mike', 'saku', 'pepe'] : []) {
  const entries = byKind('pet')
    .filter((i) => i.key.startsWith(`${pet}/`))
    .map((i) => [i.key.split('/')[1], convert(i)]);
  written.push(
    writeModule(
      `pet-${pet}.tsx`,
      `${pet}Expressions`,
      `Expresiones de ${pet[0].toUpperCase() + pet.slice(1)} (componente \`Pet\` de Figma).`,
      entries,
    ),
  );
}

if (wants('notFound')) {
  written.push(
    writeModule(
      'not-found.tsx',
      'notFoundIllustrations',
      'Ilustración "Not found" de cada mascota (variante `Expresion=Not found` de `Pet` en Figma).',
      byKind('notFound').map((i) => [i.key, convert(i)]),
    ),
  );
}
if (wants('deco')) {
  written.push(
    writeModule(
      'deco.tsx',
      'decoIllustrations',
      'Decoración de cada tema (componente `Deco` de Figma): estrella, hoja, sakura y nube.',
      byKind('deco').map((i) => [i.key, convert(i)]),
    ),
  );
}
if (wants('accessory')) {
  written.push(
    writeModule(
      'accessory.tsx',
      'accessoryIllustrations',
      'Gorros (componente `Accessory` de Figma).',
      byKind('accessory').map((i) => [i.key, convert(i)]),
    ),
  );
}

// Rutas relativas: en Windows `npx` corre en una shell y la ruta del proyecto puede tener espacios.
execFileSync('npx', ['prettier', '--write', ...written.map((p) => relative(root, p))], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
console.log(
  `Listo: ${written.length} archivos:\n${written.map((p) => relative(root, p)).join('\n')}`,
);
