import * as ExcelJS from 'exceljs';
import { DadesDetallCaminadorMes } from '../../../../domain/models/informe-calculat.model';
import {
  carregarPlantilla,
  copiarEstilFila,
  descombinarRangsPerSotaDeFila,
  formatarDataPeuLocalitat,
  netejarCelaCompleta,
  obtenirMergesPerSotaDeFila,
  PLANTILLES_INFORME,
  POBLE_CIUTAT_DEFECTE,
  sanititzarNomFulla
} from '../exceljs-helpers';

export function calcularEstadistiquesCaminades(
  filesCaminadors: DadesDetallCaminadorMes['filesCaminadors']
) {
  const totalSocis = filesCaminadors.length;
  const totalsPerCaminador = filesCaminadors.map((c) =>
    (c.mesos ?? []).reduce((acc, v) => acc + (Number(v) || 0), 0)
  );

  const perValor = Array.from({ length: 11 }, (_, k) =>
    totalsPerCaminador.filter((t) => t === k).length
  );
  const mesDe10 = totalsPerCaminador.filter((t) => t > 10).length;

  const entre0i1 = (perValor[0] ?? 0) + (perValor[1] ?? 0);
  const entre2i10 = perValor.slice(2, 11).reduce((a, b) => a + b, 0);

  const pct = (n: number) => (totalSocis > 0 ? (n / totalSocis) * 100 : 0);
  const fmtPct = (n: number) => pct(n).toFixed(2).replace('.', ',');

  return {
    totalSocis,
    totalCaminades: totalsPerCaminador.reduce((a, b) => a + b, 0),
    perValor,
    mesDe10,
    entre0i1,
    entre2i10,
    pctValor: perValor.map((n) => (totalSocis > 0 ? n / totalSocis : 0)),
    pctMesDe10: totalSocis > 0 ? mesDe10 / totalSocis : 0,
    frase0a1: `EL TOTAL DE XAFACAMINS QUE HAN FET ENTRE 0 i 1 CAMINADES, (${entre0i1} EN TOTAL), REPRESENTEN EL ${fmtPct(entre0i1)}% DELS ${totalSocis} XAFACAMINS SOCIS`,
    frase2a10: `EL TOTAL DE XAFACAMINS QUE HAN FET ENTRE 2 i 10 CAMINADES, (${entre2i10} EN TOTAL), REPRESENTEN EL ${fmtPct(entre2i10)}% DELS ${totalSocis} XAFACAMINS SOCIS`,
    fraseMes10: `EL TOTAL DE XAFACAMINS QUE HAN FET MÉS DE 10 CAMINADES, (${mesDe10} EN TOTAL), REPRESENTEN EL ${fmtPct(mesDe10)}% DELS ${totalSocis} XAFACAMINS SOCIS`,
  };
}

export async function construirFullaDetallCaminadorMes(
  dades: DadesDetallCaminadorMes,
  rutaPlantilla: string = PLANTILLES_INFORME.detallCaminadorMes,
  pobleCiutat: string = POBLE_CIUTAT_DEFECTE
): Promise<ExcelJS.Workbook> {
  const workbook = await carregarPlantilla(rutaPlantilla);
  const ws = workbook.worksheets[0];
  ws.name = sanititzarNomFulla(`Caminantes ${dades.any}`);

  ws.getCell('A1').value = `ASSOCIACIÓ XAFACAMINS DE ${pobleCiutat.toUpperCase()} - ${dades.any}`;
  ws.getCell('A3').value = dades.filesCaminadors.length;

  if ((ws.getColumn(1).width || 0) < 8) ws.getColumn(1).width = 8;
  if ((ws.getColumn(2).width || 0) < 38) ws.getColumn(2).width = 38;
  if ((ws.getColumn(19).width || 0) < 12) ws.getColumn(19).width = 12;

  const filaInici = 5;
  const numCaminadors = dades.filesCaminadors.length;
  const hiHaCaminadors = numCaminadors > 0;
  const desplacament = hiHaCaminadors ? Math.max(numCaminadors - 1, 0) : 0;

  const mergesPerSota = obtenirMergesPerSotaDeFila(ws, filaInici - 1);
  descombinarRangsPerSotaDeFila(ws, filaInici - 1);

  const plantillaRow = ws.getRow(filaInici);

  const blocsTrimestre = [
    { mesosIdx: [0, 1, 2], lletres: ['C', 'D', 'E'], colTotal: 6, lletraTotal: 'F' },
    { mesosIdx: [3, 4, 5], lletres: ['G', 'H', 'I'], colTotal: 10, lletraTotal: 'J' },
    { mesosIdx: [6, 7, 8], lletres: ['K', 'L', 'M'], colTotal: 14, lletraTotal: 'N' },
    { mesosIdx: [9, 10, 11], lletres: ['O', 'P', 'Q'], colTotal: 18, lletraTotal: 'R' }
  ];

  if (hiHaCaminadors) {
    if (numCaminadors > 1) {
      const filesExtra = Array.from({ length: desplacament }, () => []);
      ws.spliceRows(filaInici + 1, 0, ...filesExtra);
    }

    const filaFi = filaInici + numCaminadors - 1;

    dades.filesCaminadors.forEach((caminador, i) => {
      const row = filaInici + i;
      const targetRow = ws.getRow(row);

      copiarEstilFila(plantillaRow, targetRow, 19);

      const numSociVal = Number(caminador.numSoci);
      const cellNum = targetRow.getCell(1);
      cellNum.value = !isNaN(numSociVal) ? numSociVal : caminador.numSoci;
      cellNum.alignment = plantillaRow.getCell(1).alignment
        ? { ...plantillaRow.getCell(1).alignment }
        : { horizontal: 'center' };

      const cellNom = targetRow.getCell(2);
      cellNom.value = (caminador.nomComplet || '').toUpperCase();
      cellNom.alignment = plantillaRow.getCell(2).alignment
        ? { ...plantillaRow.getCell(2).alignment }
        : { horizontal: 'left' };

      for (const bloc of blocsTrimestre) {
        bloc.mesosIdx.forEach((mesIdx, mOffset) => {
          const val = caminador.mesos[mesIdx] || 0;
          const cellMes = targetRow.getCell(bloc.colTotal - 3 + mOffset);
          cellMes.value = val;
          cellMes.alignment = plantillaRow.getCell(bloc.colTotal - 3 + mOffset).alignment
            ? { ...plantillaRow.getCell(bloc.colTotal - 3 + mOffset).alignment }
            : { horizontal: 'center' };
          cellMes.numFmt = plantillaRow.getCell(bloc.colTotal - 3 + mOffset).numFmt || '0';
        });

        const cellTrim = targetRow.getCell(bloc.colTotal);
        cellTrim.value = {
          formula: `SUM(${bloc.lletres[0]}${row}:${bloc.lletres[2]}${row})`
        };
        cellTrim.alignment = plantillaRow.getCell(bloc.colTotal).alignment
          ? { ...plantillaRow.getCell(bloc.colTotal).alignment }
          : { horizontal: 'center' };
      }

      const cellAny = targetRow.getCell(19);
      cellAny.value = {
        formula: `SUM(F${row},J${row},N${row},R${row})`
      };
      cellAny.alignment = plantillaRow.getCell(19).alignment
        ? { ...plantillaRow.getCell(19).alignment }
        : { horizontal: 'center' };
    });

    for (const range of mergesPerSota) {
      const match = range.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/i);
      if (match) {
        const rIni = Number(match[2]) + desplacament;
        const rFi = Number(match[4]) + desplacament;
        ws.mergeCells(`${match[1]}${rIni}:${match[3]}${rFi}`);
      }
    }

    const destFila6 = filaFi + 1;
    const destFila7 = filaFi + 2;
    const row6Dest = ws.getRow(destFila6);
    const row7Dest = ws.getRow(destFila7);
    const lletresCols = [
      'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
      'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S'
    ];

    for (let c = 3; c <= 19; c++) {
      const colLletra = lletresCols[c - 1];
      const cell6 = row6Dest.getCell(c);
      if (cell6.value && typeof cell6.value === 'object' && 'formula' in cell6.value) {
        cell6.value = { formula: `SUM(${colLletra}${filaInici}:${colLletra}${filaFi})` };
      }
    }

    for (const bloc of blocsTrimestre) {
      row7Dest.getCell(bloc.colTotal).value = {
        formula: `SUM(${bloc.lletraTotal}${filaInici}:${bloc.lletraTotal}${filaFi})`
      };
    }
    row7Dest.getCell(19).value = {
      formula: `SUM(S${filaInici}:S${filaFi})`
    };

    const stats = calcularEstadistiquesCaminades(dades.filesCaminadors);

    const cellConjunt = ws.getCell(`A${9 + desplacament}`);
    cellConjunt.value = stats.totalCaminades;
    cellConjunt.alignment = { ...cellConjunt.alignment, horizontal: 'center', shrinkToFit: true };

    for (let k = 0; k <= 5; k++) {
      const r = 10 + k + desplacament;
      ws.getCell(`F${r}`).value = stats.perValor[k];
      ws.getCell(`G${r}`).value = stats.pctValor[k];
    }

    for (let k = 6; k <= 10; k++) {
      const r = 10 + (k - 6) + desplacament;
      ws.getCell(`P${r}`).value = stats.perValor[k];
      ws.getCell(`Q${r}`).value = stats.pctValor[k];
    }

    const filaMes10 = 15 + desplacament;
    ws.getCell(`P${filaMes10}`).value = stats.mesDe10;
    ws.getCell(`Q${filaMes10}`).value = stats.pctMesDe10;

    ws.getCell(`R${filaMes10}`).value = stats.totalSocis;
    ws.getCell(`S${filaMes10}`).value = stats.totalSocis > 0 ? 1 : 0;

    ws.getCell(`A${17 + desplacament}`).value = stats.frase0a1;
    ws.getCell(`A${18 + desplacament}`).value = stats.frase2a10;
    ws.getCell(`A${19 + desplacament}`).value = stats.fraseMes10;

    const cellDataPeu = ws.getCell(`L${22 + desplacament}`);
    cellDataPeu.value = formatarDataPeuLocalitat(new Date(), pobleCiutat);
  } else {
    for (const range of mergesPerSota) {
      try {
        ws.mergeCells(range);
      } catch {
        // Ignorem si ja està combinat
      }
    }
    const rowBuit = ws.getRow(filaInici);
    for (let c = 1; c <= 19; c++) {
      netejarCelaCompleta(rowBuit.getCell(c));
    }

    ws.getCell('L22').value = formatarDataPeuLocalitat(new Date(), pobleCiutat);
  }

  workbook.calcProperties.fullCalcOnLoad = true;
  return workbook;
}