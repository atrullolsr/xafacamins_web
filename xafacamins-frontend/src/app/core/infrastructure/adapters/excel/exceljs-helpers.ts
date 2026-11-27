import * as ExcelJS from 'exceljs';
import { environment } from '../../../../../environments/environment';

export const MES_COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'] as const;

export const RUTA_PLANTILLES = environment.rutaPlantilles;
export const PLANTILLES_INFORME = {
  historialIndividual: `${RUTA_PLANTILLES}/detall-individual.xlsx`,
  detallCaminadorMes: `${RUTA_PLANTILLES}/detall-caminador-mes.xlsx`,
  mitjanaEdat: `${RUTA_PLANTILLES}/mitjana-edat.xlsx`,
} as const;

export const POBLE_CIUTAT_DEFECTE = 'Les Borges Blanques';

export async function carregarPlantilla(rutaRelativa: string): Promise<ExcelJS.Workbook> {
  const res = await fetch(rutaRelativa);
  if (!res.ok) {
    throw new Error(`No s'ha pogut carregar la plantilla (${res.status}): ${rutaRelativa}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error(
      `La ruta "${rutaRelativa}" ha retornat HTML en lloc d'un .xlsx. Revisa la ubicació del fitxer i la configuració d'assets d'Angular.`
    );
  }
  const buffer = await res.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  return workbook;
}

export function clonarBorder(border?: Partial<ExcelJS.Borders>): Partial<ExcelJS.Borders> | undefined {
  if (!border) return undefined;
  const nou: Partial<ExcelJS.Borders> = {};
  if (border.top) nou.top = { ...border.top, color: border.top.color ? { ...border.top.color } : undefined };
  if (border.bottom) nou.bottom = { ...border.bottom, color: border.bottom.color ? { ...border.bottom.color } : undefined };
  if (border.left) nou.left = { ...border.left, color: border.left.color ? { ...border.left.color } : undefined };
  if (border.right) nou.right = { ...border.right, color: border.right.color ? { ...border.right.color } : undefined };
  if (border.diagonal) {
    nou.diagonal = {
      ...border.diagonal,
      color: border.diagonal.color ? { ...border.diagonal.color } : undefined
    };
  }
  return nou;
}

export function clonarFill(fill?: ExcelJS.Fill): ExcelJS.Fill | undefined {
  if (!fill) return undefined;
  if (fill.type === 'pattern') {
    return {
      type: 'pattern',
      pattern: fill.pattern,
      fgColor: fill.fgColor ? { ...fill.fgColor } : undefined,
      bgColor: fill.bgColor ? { ...fill.bgColor } : undefined
    };
  }
  if (fill.type === 'gradient') {
    return {
      type: 'gradient',
      gradient: fill.gradient,
      ...(fill.gradient === 'angle' ? { degree: fill.degree } : {}),
      ...(fill.gradient === 'path'
        ? { center: fill.center ? { ...fill.center } : undefined }
        : {}),
      stops: (fill.stops ?? []).map((s) => ({
        position: s.position,
        color: { ...(s.color ?? {}) }
      }))
    } as ExcelJS.Fill;
  }
  return { ...(fill as ExcelJS.Fill) };
}

export function copiarEstilFila(origen: ExcelJS.Row, desti: ExcelJS.Row, maxCol: number): void {
  if (origen.height) {
    desti.height = origen.height;
  }
  for (let c = 1; c <= maxCol; c++) {
    const cellSrc = origen.getCell(c);
    const cellDst = desti.getCell(c);

    cellDst.font = cellSrc.font
      ? {
          ...cellSrc.font,
          color: cellSrc.font.color ? { ...cellSrc.font.color } : undefined
        }
      : {};

    cellDst.alignment = cellSrc.alignment ? { ...cellSrc.alignment } : {};

    const borderClonat = clonarBorder(cellSrc.border);
    if (borderClonat) {
      cellDst.border = borderClonat;
    }

    const fillClonat = clonarFill(cellSrc.fill);
    if (fillClonat) {
      cellDst.fill = fillClonat;
    }

    if (cellSrc.numFmt) {
      cellDst.numFmt = cellSrc.numFmt;
    }
  }
}

export function netejarCelaCompleta(cell: ExcelJS.Cell): void {
  cell.value = null;
  cell.font = {};
  cell.alignment = {};
  cell.border = {};
  cell.fill = { type: 'pattern', pattern: 'none' };
  cell.numFmt = 'General';
}

export function descombinarRangsPerSotaDeFila(ws: ExcelJS.Worksheet, filaTall: number): void {
  const modelMerges = (ws.model as { merges?: string[] } | undefined)?.merges || [];
  const worksheetMerges =
    ((ws as unknown as { worksheet?: { model?: { merges?: string[] } } }).worksheet?.model
      ?.merges) || [];
  const merges = Array.from(new Set([...modelMerges, ...worksheetMerges]));
  const rangsAEsborrar: string[] = [];

  for (const range of merges) {
    const match = range.match(/^[A-Z]+(\d+):[A-Z]+(\d+)$/i);
    if (match) {
      const filaIniciMerge = Number(match[1]);
      const filaFiMerge = Number(match[2]);
      if (filaIniciMerge > filaTall || filaFiMerge > filaTall) {
        rangsAEsborrar.push(range);
      }
    }
  }

  for (const range of rangsAEsborrar) {
    try {
      ws.unMergeCells(range);
    } catch {
      // Ignorem si ja s'ha descombinat prèviament
    }
  }
}

export function obtenirMergesPerSotaDeFila(ws: ExcelJS.Worksheet, filaTall: number): string[] {
  const modelMerges = (ws.model as { merges?: string[] } | undefined)?.merges || [];
  const worksheetMerges =
    ((ws as unknown as { worksheet?: { model?: { merges?: string[] } } }).worksheet?.model
      ?.merges) || [];
  const merges = Array.from(new Set([...modelMerges, ...worksheetMerges]));

  return merges.filter((range) => {
    const match = range.match(/^[A-Z]+(\d+):[A-Z]+(\d+)$/i);
    if (!match) return false;
    return Number(match[1]) > filaTall || Number(match[2]) > filaTall;
  });
}

export function formatarDataPeuLocalitat(
  data: Date = new Date(),
  pobleCiutat: string = POBLE_CIUTAT_DEFECTE
): string {
  const mesosCatala = [
    'gener',
    'febrer',
    'març',
    'abril',
    'maig',
    'juny',
    'juliol',
    'agost',
    'setembre',
    'octubre',
    'novembre',
    'desembre'
  ];
  const localitat = (pobleCiutat || POBLE_CIUTAT_DEFECTE).trim();
  const dia = data.getDate();
  const mes = mesosCatala[data.getMonth()];
  const any = data.getFullYear();
  return `${localitat}, ${dia} de ${mes} de ${any}`;
}

export function convertirAFraccioDia(valor: unknown): number {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor : 0;
  }
  if (typeof valor === 'string') {
    const net = valor.trim();
    if (!net) return 0;
    const parts = net.split(':').map(Number);
    if (parts.length >= 2 && parts.every((n) => !Number.isNaN(n))) {
      const h = parts[0] || 0;
      const m = parts[1] || 0;
      const s = parts[2] || 0;
      return (h + m / 60 + s / 3600) / 24;
    }
    const num = Number(net.replace(',', '.'));
    return Number.isNaN(num) ? 0 : num;
  }
  return 0;
}

export function sanititzarNomFulla(nom: string): string {
  const net = (nom || 'Informe').replace(/[\\/?*[\]:]/g, ' ').trim();
  return net.slice(0, 31) || 'Informe';
}

export function copiarFullaAWorkbook(origen: ExcelJS.Worksheet, desti: ExcelJS.Worksheet): void {
  origen.columns?.forEach((col, index) => {
    if (col && col.width) {
      desti.getColumn(index + 1).width = col.width;
    }
  });

  origen.eachRow({ includeEmpty: true }, (rowOrigen, rowNumber) => {
    const rowDesti = desti.getRow(rowNumber);
    if (rowOrigen.height) {
      rowDesti.height = rowOrigen.height;
    }

    rowOrigen.eachCell({ includeEmpty: true }, (cellOrigen, colNumber) => {
      const cellDesti = rowDesti.getCell(colNumber);

      if (!cellOrigen.isMerged || cellOrigen.master === cellOrigen) {
        cellDesti.value = cellOrigen.value;
      }

      if (cellOrigen.font) {
        cellDesti.font = {
          ...cellOrigen.font,
          color: cellOrigen.font.color ? { ...cellOrigen.font.color } : undefined
        };
      }
      if (cellOrigen.alignment) {
        cellDesti.alignment = { ...cellOrigen.alignment };
      }
      const borderClonat = clonarBorder(cellOrigen.border);
      if (borderClonat) {
        cellDesti.border = borderClonat;
      }
      const fillClonat = clonarFill(cellOrigen.fill);
      if (fillClonat) {
        cellDesti.fill = fillClonat;
      }
      if (cellOrigen.numFmt) {
        cellDesti.numFmt = cellOrigen.numFmt;
      }
    });
  });

  const modelMerges = (origen.model as { merges?: string[] } | undefined)?.merges || [];
  const worksheetMerges =
    ((origen as unknown as { worksheet?: { model?: { merges?: string[] } } }).worksheet?.model
      ?.merges) || [];
  const merges = Array.from(new Set([...modelMerges, ...worksheetMerges]));

  for (const range of merges) {
    try {
      desti.mergeCells(range);
    } catch {
      // Ignorem si ja està combinat
    }
  }
}