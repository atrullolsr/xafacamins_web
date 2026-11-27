import * as ExcelJS from 'exceljs';
import {
  DadesMitjanaEdatCaminadors,
  FilaMitjanaEdatCaminador
} from '../../../../domain/models/informe-calculat.model';
import {
  carregarPlantilla,
  copiarEstilFila,
  descombinarRangsPerSotaDeFila,
  formatarDataPeuLocalitat,
  netejarCelaCompleta,
  PLANTILLES_INFORME,
  POBLE_CIUTAT_DEFECTE,
  sanititzarNomFulla
} from '../exceljs-helpers';

function parsejarDataUtc(valor?: string | Date | null): Date | null {
  if (!valor) return null;
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return null;
    return new Date(Date.UTC(valor.getFullYear(), valor.getMonth(), valor.getDate()));
  }
  const text = String(valor).trim();
  if (!text) return null;

  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return new Date(Date.UTC(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3])));
  }

  const dmyMatch = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmyMatch) {
    return new Date(Date.UTC(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1])));
  }

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

function obtenirNomCurt(c: FilaMitjanaEdatCaminador): string {
  if (c.nomCurt && c.nomCurt.trim()) return c.nomCurt.trim();
  const parts = (c.nomComplet || '').trim().split(/\s+/);
  if (parts.length <= 2) return parts.join(' ');
  return `${parts[0]} ${parts[1]}`;
}

export async function construirFullaMitjanaEdat(
  dades: DadesMitjanaEdatCaminadors,
  rutaPlantilla: string = PLANTILLES_INFORME.mitjanaEdat,
  pobleCiutat: string = POBLE_CIUTAT_DEFECTE
): Promise<ExcelJS.Workbook> {
  const workbook = await carregarPlantilla(rutaPlantilla);
  const ws = workbook.worksheets[0];

  if (!ws) {
    throw new Error(`La plantilla no conté cap fulla: ${rutaPlantilla}`);
  }

  ws.name = sanititzarNomFulla(`Mitjana edat ${dades.any ?? new Date().getFullYear()}`);
  ws.getCell('A2').value = `ASSOCIACIÓ XAFACAMINS DE ${pobleCiutat.toUpperCase()}`;

  const dataRef = parsejarDataUtc(dades.dataReferencia);
  const exprDataRef = dataRef ? '$H$3' : 'TODAY()';
  if (dataRef) {
    ws.getCell('G3').value = 'DATA CÀLCUL:';
    ws.getCell('H3').value = dataRef;
    ws.getCell('H3').numFmt = 'dd/mm/yyyy';
  }

  // Guardem estils de referència de la plantilla abans de netejar a partir de la fila 7
  const filaPlantilla = ws.getRow(7);
  const estilAnyRef = ws.getCell('I7');
  const estilCountRef = ws.getCell('J7');
  const estilNomsRef = ws.getCell('K7');
  const estilTotalAnyLbl = ws.getCell('I28');
  const estilTotalAnyVal = ws.getCell('J28');

  descombinarRangsPerSotaDeFila(ws, 6);

  const maxFilaNeteja = Math.max(ws.rowCount, 125);
  for (let r = 7; r <= maxFilaNeteja; r++) {
    const row = ws.getRow(r);
    for (let c = 1; c <= 11; c++) {
      netejarCelaCompleta(row.getCell(c));
    }
  }

  const caminadorsOrdenats = [...(dades.caminadors ?? [])].sort((a, b) => {
    const nA = Number(a.numSoci);
    const nB = Number(b.numSoci);
    if (!Number.isNaN(nA) && !Number.isNaN(nB)) return nA - nB;
    return String(a.numSoci).localeCompare(String(b.numSoci));
  });

  const filaInici = 7;
  const totalCaminadors = caminadorsOrdenats.length;
  const filaFi = Math.max(filaInici + totalCaminadors - 1, filaInici);

  // Fila 6: Mitjana general
  if (totalCaminadors > 0) {
    ws.getCell('C6').value = { formula: `SUM(C${filaInici}:C${filaFi})/COUNT(C${filaInici}:C${filaFi})` };
    ws.getCell('C6').numFmt = 'dd/mm/yyyy';

    ws.getCell('D6').value = { formula: `SUM(D${filaInici}:D${filaFi})/COUNT(D${filaInici}:D${filaFi})` };
    ws.getCell('D6').numFmt = '#,##0';

    ws.getCell('E6').value = { formula: `DATEDIF(C6,${exprDataRef},"Y")&" anys"` };
    ws.getCell('F6').value = { formula: `DATEDIF(C6,${exprDataRef},"YM")&" mesos"` };
    ws.getCell('G6').value = { formula: `DATEDIF(C6,${exprDataRef},"MD")&" dies"` };
  } else {
    ['C6', 'D6', 'E6', 'F6', 'G6'].forEach((ref) => (ws.getCell(ref).value = null));
  }

  // Bloc esquerre (A:H): caminadors
  caminadorsOrdenats.forEach((caminador, idx) => {
    const r = filaInici + idx;
    const row = ws.getRow(r);
    copiarEstilFila(filaPlantilla, row, 8);

    const numSociVal = Number(caminador.numSoci);
    row.getCell(1).value = !Number.isNaN(numSociVal) ? numSociVal : caminador.numSoci;
    row.getCell(2).value = (caminador.nomComplet || '').toUpperCase();

    const dNaix = parsejarDataUtc(caminador.dataNaixement);
    if (dNaix) {
      row.getCell(3).value = dNaix;
      row.getCell(3).numFmt = 'dd/mm/yyyy';
      row.getCell(4).value = { formula: `${exprDataRef}-C${r}` };
      row.getCell(4).numFmt = '#,##0';
      row.getCell(5).value = { formula: `DATEDIF(C${r},${exprDataRef},"Y")&" anys,"` };
      row.getCell(6).value = { formula: `DATEDIF(C${r},${exprDataRef},"YM")&" mesos,"` };
      row.getCell(7).value = { formula: `DATEDIF(C${r},${exprDataRef},"MD")&" dies"` };
    }

    const dAlta = parsejarDataUtc(caminador.dataAlta);
    if (dAlta) {
      row.getCell(8).value = dAlta;
      row.getCell(8).numFmt = 'dd/mm/yyyy';
    }
  });

  // Bloc dret (I:K): resum per any de naixement
  const perAny = new Map<number, string[]>();
  caminadorsOrdenats.forEach((c) => {
    const dNaix = parsejarDataUtc(c.dataNaixement);
    if (!dNaix) return;
    const anyNaix = dNaix.getUTCFullYear();
    const llista = perAny.get(anyNaix) ?? [];
    llista.push(obtenirNomCurt(c));
    perAny.set(anyNaix, llista);
  });

  const anysDetectats = Array.from(perAny.keys()).sort((a, b) => a - b);
  const filesAnys: Array<{ etiqueta: string; recompte: number; noms: string }> = [];
  if (anysDetectats.length > 0) {
    for (let any = anysDetectats[0]; any <= anysDetectats[anysDetectats.length - 1]; any++) {
      const noms = perAny.get(any) ?? [];
      filesAnys.push({
        etiqueta: `NASCUTS L'ANY ${any}`,
        recompte: noms.length,
        noms: noms.join(', ')
      });
    }
  }

  filesAnys.forEach((item, idx) => {
    const r = filaInici + idx;
    const cI = ws.getCell(r, 9);
    const cJ = ws.getCell(r, 10);
    const cK = ws.getCell(r, 11);

    cI.value = item.etiqueta;
    if (estilAnyRef.font) cI.font = { ...estilAnyRef.font };
    if (estilAnyRef.border) cI.border = { ...estilAnyRef.border };

    cJ.value = item.recompte;
    if (estilCountRef.font) cJ.font = { ...estilCountRef.font };
    cJ.alignment = { horizontal: 'center', vertical: 'middle' };
    if (estilCountRef.border) cJ.border = { ...estilCountRef.border };

    cK.value = item.noms;
    if (estilNomsRef.font) cK.font = { ...estilNomsRef.font };
    cK.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    if (estilNomsRef.border) cK.border = { ...estilNomsRef.border };
  });

  if (filesAnys.length > 0) {
    const filaTotalAnys = filaInici + filesAnys.length;
    const cLbl = ws.getCell(filaTotalAnys, 9);
    const cSum = ws.getCell(filaTotalAnys, 10);

    cLbl.value = 'TOTAL CAMINADORS';
    cLbl.font = estilTotalAnyLbl.font
      ? { ...estilTotalAnyLbl.font, bold: true }
      : { name: 'Perpetua', size: 9, bold: true };
    if (estilTotalAnyLbl.border) cLbl.border = { ...estilTotalAnyLbl.border };

    cSum.value = { formula: `SUM(J${filaInici}:J${filaTotalAnys - 1})` };
    cSum.numFmt = '0';
    if (estilTotalAnyVal.font) cSum.font = { ...estilTotalAnyVal.font };
    cSum.alignment = { horizontal: 'center', vertical: 'middle' };
    if (estilTotalAnyVal.border) cSum.border = { ...estilTotalAnyVal.border };
  }

  // Peu de totals del bloc esquerre (just sota l'últim caminador)
  const filaTotalEsq = filaFi + 1;
  const filaHoresEsq = filaFi + 2;

  ws.getCell(`A${filaTotalEsq}`).value = totalCaminadors > 0 ? { formula: `COUNT(A${filaInici}:A${filaFi})` } : 0;
  ws.getCell(`A${filaTotalEsq}`).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.getCell(`B${filaTotalEsq}`).value = 'TOTAL XAFACAMINS CAMINADORS';
  ws.getCell(`B${filaTotalEsq}`).font = { name: 'Perpetua', size: 9, bold: true };

  ws.getCell(`C${filaTotalEsq}`).value = { formula: `IFERROR(D${filaTotalEsq}/A${filaTotalEsq},0)` };
  ws.getCell(`C${filaTotalEsq}`).numFmt = '#,##0';

  ws.getCell(`D${filaTotalEsq}`).value = totalCaminadors > 0 ? { formula: `SUM(D${filaInici}:D${filaFi})` } : 0;
  ws.getCell(`D${filaTotalEsq}`).numFmt = '#,##0';

  ws.getCell(`E${filaTotalEsq}`).value = 'DIES VISCUTS EN CONJUNT';
  ws.mergeCells(`E${filaTotalEsq}:G${filaTotalEsq}`);

  ws.getCell(`A${filaHoresEsq}`).value = "MITJANA D'HORES VISCUDES CADA XAFACAMINS";
  ws.getCell(`A${filaHoresEsq}`).font = { name: 'Perpetua', size: 8 };
  ws.mergeCells(`A${filaHoresEsq}:B${filaHoresEsq}`);

  ws.getCell(`C${filaHoresEsq}`).value = { formula: `IFERROR(D${filaHoresEsq}/A${filaTotalEsq},0)` };
  ws.getCell(`C${filaHoresEsq}`).numFmt = '#,##0';

  ws.getCell(`D${filaHoresEsq}`).value = { formula: `D${filaTotalEsq}*24` };
  ws.getCell(`D${filaHoresEsq}`).numFmt = '#,##0';

  ws.getCell(`E${filaHoresEsq}`).value = 'HORES VISCUDES EN CONJUNT';
  ws.mergeCells(`E${filaHoresEsq}:G${filaHoresEsq}`);

  // Data i localitat al peu
  const filaDataPeu = Math.max(filaHoresEsq, filaInici + filesAnys.length) + 2;
  const cellDataPeu = ws.getCell(`B${filaDataPeu}`);
  cellDataPeu.value = formatarDataPeuLocalitat(dataRef ?? new Date(), pobleCiutat);
  cellDataPeu.font = { name: 'Perpetua', size: 10 };

  workbook.calcProperties.fullCalcOnLoad = true;
  return workbook;
}