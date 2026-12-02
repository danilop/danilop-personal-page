import sharp, { type OverlayOptions } from "sharp";

/**
 * Renders a data table as a PNG for destinations without tables (Medium).
 * Every table is 1360 px wide, twice Medium's 680 px column, so text stays sharp
 * on high-density screens and all tables show at the same size. Inter with
 * tabular figures matches the site's charts.
 */
export type TableCell = { text: string; header: boolean; align: string };
const WIDTH = 1360,
  FONT = 30,
  PAD_X = 22,
  PAD_Y = 16,
  RULE = 2,
  INK = "#13191c",
  HEAD_BG = "#f1f2f4",
  RULE_COLOUR = "#d9dce1";

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function cellImage(cell: TableCell, width?: number) {
  if (!cell.text.trim())
    return sharp({
      create: { width: 1, height: 1, channels: 4, background: "#ffffff00" },
    })
      .png()
      .toBuffer({ resolveWithObject: true });
  const weight = cell.header ? "bold" : "normal";
  // Tabular figures only for numeric cells: they also widen hyphens in words.
  const numeric = /^[\d\s.,:%×+−–-]+$/.test(cell.text) && /\d/.test(cell.text);
  return sharp({
    text: {
      text: `<span foreground="${INK}" ${numeric ? 'font_features="tnum" ' : ""}weight="${weight}">${escape(cell.text)}</span>`,
      font: `Inter ${FONT}px`,
      rgba: true,
      ...(width ? { width, wrap: "word" as const } : {}),
      align:
        cell.align === "right"
          ? ("right" as const)
          : cell.align === "center"
            ? ("centre" as const)
            : ("left" as const),
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
}

/** Column widths: natural widths, scaled to fill the canvas; wide text wraps. */
function columnWidths(natural: number[]) {
  const inner = WIDTH - natural.length * 2 * PAD_X;
  const total = natural.reduce((a, b) => a + b, 0);
  if (total <= inner)
    return natural.map((w) => w + (inner - total) * (w / total));
  // Too wide: keep narrow columns whole and share the rest among wide ones.
  const fair = inner / natural.length;
  const narrow = natural.filter((w) => w <= fair);
  const spare = inner - narrow.reduce((a, b) => a + b, 0);
  const wide = natural.filter((w) => w > fair).reduce((a, b) => a + b, 0);
  return natural.map((w) => (w <= fair ? w : (spare * w) / wide));
}

export async function tableImage(rows: TableCell[][]) {
  const columns = Math.max(...rows.map((r) => r.length));
  const natural = Array<number>(columns).fill(1);
  for (const row of rows)
    for (const [i, cell] of row.entries()) {
      const { info } = await cellImage(cell);
      natural[i] = Math.max(natural[i], info.width);
    }
  const widths = columnWidths(natural).map((w) => Math.ceil(w) + 2);
  const total = widths.reduce((a, b) => a + b + 2 * PAD_X, 0);
  const layers: OverlayOptions[] = [];
  let y = 0;
  for (const row of rows) {
    const cells = await Promise.all(
      row.map((cell, i) => cellImage(cell, widths[i])),
    );
    const height =
      Math.max(...cells.map((c) => c.info.height), FONT) + 2 * PAD_Y;
    if (row.some((c) => c.header))
      layers.push({
        input: {
          create: {
            width: total,
            height,
            channels: 3,
            background: HEAD_BG,
          },
        },
        left: 0,
        top: y,
      });
    let x = 0;
    for (const [i, c] of cells.entries()) {
      const cell = row[i];
      const offset =
        cell.align === "right"
          ? widths[i] - c.info.width
          : cell.align === "center"
            ? Math.floor((widths[i] - c.info.width) / 2)
            : 0;
      layers.push({
        input: c.data,
        left: x + PAD_X + Math.max(0, offset),
        top: y + PAD_Y,
      });
      x += widths[i] + 2 * PAD_X;
    }
    y += height;
    layers.push({
      input: {
        create: {
          width: total,
          height: RULE,
          channels: 3,
          background: RULE_COLOUR,
        },
      },
      left: 0,
      top: y,
    });
    y += RULE;
  }
  return sharp({
    create: { width: total, height: y, channels: 3, background: "#ffffff" },
  })
    .composite(layers)
    .png()
    .toBuffer();
}

/**
 * The table's full content as alternative text, in a fixed order:
 * "Table. Columns: A; B. Row label: B = value; C = value. …"
 */
export function tableAlt(rows: TableCell[][]) {
  const [head, ...body] = rows;
  const names = head.map((c) => c.text.trim());
  const parts = [
    `Table with ${body.length} rows. Columns: ${names.map((n) => n || "(row label)").join("; ")}.`,
  ];
  for (const row of body) {
    const label = row[0]?.text.trim() || "Row";
    const values = row
      .slice(1)
      .map((c, i) => [names[i + 1], c.text.trim()] as const)
      .filter(([, v]) => v)
      .map(([n, v]) => (n && names.length > 2 ? `${n} = ${v}` : v));
    parts.push(`${label}: ${values.join("; ")}.`);
  }
  return parts.join(" ");
}
