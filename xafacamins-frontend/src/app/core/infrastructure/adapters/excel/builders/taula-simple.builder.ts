import * as ExcelJS from 'exceljs';
import { TaulaInforme } from '../../../../domain/models/informe-calculat.model';
import { sanititzarNomFulla } from '../exceljs-helpers';

export function construirFullaSimple(workbook: ExcelJS.Workbook, fulla: TaulaInforme): ExcelJS.Worksheet {
  const numCols = Math.max(fulla.columnes.length, 1);
  const ws = workbook.addWorksheet(sanititzarNomFulla(fulla.nomFulla), {
    views: [{ showGridLines: true }]
  });

  const filaTitol = ws.addRow([fulla.titol]);
  filaTitol.font = { bold: true, size: 12 };
  filaTitol.height = 24;
  if (numCols > 1) {
    ws.mergeCells(1, 1, 1, numCols);
  }

  const filaCapcalera = ws.addRow(fulla.columnes);
  filaCapcalera.font = { bold: true, size: 10 };
  filaCapcalera.height = 20;
  filaCapcalera.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE9EEF5' }
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'medium', color: { argb: 'FF64748B' } }
    };
  });

  for (const fila of fulla.files) {
    const filaNormalitzada = fila.map((cela: unknown) => {
      if (cela === null || cela === undefined) return '';
      return cela as ExcelJS.CellValue;
    });
    ws.addRow(filaNormalitzada);
  }

  return ws;
}

export function aplicarEstilSimple(
  ws: ExcelJS.Worksheet,
  filaCapcalera: number,
  ampladaEstandard = 16
): void {
  for (let i = 1; i <= ws.columnCount; i++) {
    const col = ws.getColumn(i);
    col.width = i === 1 ? 22 : ampladaEstandard;
  }

  ws.eachRow((row, rowNumber) => {
    if (rowNumber >= filaCapcalera) {
      let maxLinies = 1;
      row.eachCell({ includeEmpty: false }, (cell) => {
        if (cell.isMerged && cell.master !== cell) return;
        cell.alignment = { ...cell.alignment, wrapText: true, vertical: 'middle' };
        const text = cell.value ? cell.value.toString() : '';
        const colWidth = ws.getColumn(Number(cell.col)).width || ampladaEstandard;
        const liniesEstimades = Math.ceil(text.length / Math.max(colWidth - 2, 1));
        if (liniesEstimades > maxLinies) maxLinies = liniesEstimades;
      });
      if (maxLinies > 1) row.height = maxLinies * 16 + 6;
    }
  });
}