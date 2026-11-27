import * as ExcelJS from 'exceljs';
import { DadesHistorialIndividual } from '../../../../domain/models/informe-calculat.model';
import {
  carregarPlantilla,
  convertirAFraccioDia,
  copiarFullaAWorkbook,
  formatarDataPeuLocalitat,
  MES_COLS,
  PLANTILLES_INFORME,
  POBLE_CIUTAT_DEFECTE,
  sanititzarNomFulla
} from '../exceljs-helpers';

export function omplirFullaHistorialIndividual(
  ws: ExcelJS.Worksheet,
  dades: DadesHistorialIndividual
): void {
  const numSoci = dades.numSoci;
  const nomSoci = (dades.nomCaminador || '').trim();
  const nomUpper = nomSoci.toUpperCase();

  ws.getCell('A1').value = `ASSOCIACIÓ XAFACAMINS - ${dades.any}`;
  ws.getCell('F1').value = `HISTORIAL INDIVIDUAL: ${nomUpper}`;
  ws.getCell('L1').value = 'XCN';
  ws.getCell('M1').value = Number(numSoci) || numSoci;

  ws.getCell('A5').value = `KILÒMETRES CAMINATS AL MES PER ${nomUpper}`;
  ws.getCell('A8').value =
    `% DELS KILÒMETRES CAMINATS AL MES PER ${nomUpper}, AMB RELACIÓ ALS KILÒMETRES TOTALS`;
  ws.getCell('A15').value = `HORES CAMINADES AL MES PER ${nomUpper}`;
  ws.getCell('A18').value =
    `% DE LES HORES CAMINADES AL MES PER ${nomUpper}, AMB RELACIÓ A LES HORES TOTALS`;

  ws.getCell('G22').value = `ETAPES FETES PER ${nomUpper} DURANT L'ANY`;
  ws.getCell('G23').value = `MITJANA KM. FETS PER ETAPA PER ${nomUpper}`;
  ws.getCell('G24').value = `MITJANA TEMPS FET PER ETAPA PER ${nomUpper}`;
  ws.getCell('G25').value = `MITJANA TEMPS FET PER KM. PER ${nomUpper}`;

  const kmConjunt = dades.kmConjuntMesos ?? [];
  const kmSoci = dades.kmSociMesos ?? [];
  const horesConjunt = dades.horesConjuntMesos ?? [];
  const horesSoci = dades.horesSociMesos ?? [];

  MES_COLS.forEach((col, i) => {
    const kmC = Number(kmConjunt[i] ?? 0);
    const kmS = Number(kmSoci[i] ?? 0);

    ws.getCell(`${col}4`).value = Number.isNaN(kmC) ? 0 : Number(kmC.toFixed(2));
    ws.getCell(`${col}7`).value = Number.isNaN(kmS) ? 0 : Number(kmS.toFixed(2));
    ws.getCell(`${col}10`).value = { formula: `IFERROR(${col}7/${col}4,0)` };
    ws.getCell(`${col}14`).value = convertirAFraccioDia(horesConjunt[i]);
    ws.getCell(`${col}17`).value = convertirAFraccioDia(horesSoci[i]);
    ws.getCell(`${col}19`).value = { formula: `IFERROR(${col}17/${col}14,0)` };
  });

  ws.getCell('M4').value = { formula: 'SUM(A4:L4)' };
  ws.getCell('M7').value = { formula: 'SUM(A7:L7)' };
  ws.getCell('M10').value = { formula: 'IFERROR(M7/M4,0)' };
  ws.getCell('M14').value = { formula: 'SUM(A14:L14)' };
  ws.getCell('M17').value = { formula: 'SUM(A17:L17)' };
  ws.getCell('M19').value = { formula: 'IFERROR(M17/M14,0)' };

  ws.getCell('F22').value =
    typeof dades.mitjanaParticipantsConjunt === 'number'
      ? dades.mitjanaParticipantsConjunt
      : 0;
  ws.getCell('L21').value = Number(dades.etapesConjuntAny ?? 0);
  ws.getCell('L22').value = Number(dades.etapesSociAny ?? 0);
  ws.getCell('M22').value = { formula: 'IFERROR(L22/L21,0)' };

  ws.getCell('F23').value = { formula: 'IFERROR(M4/L21,0)' };
  ws.getCell('L23').value = { formula: 'IFERROR(M7/L22,0)' };
  ws.getCell('F24').value = { formula: 'IFERROR(M14/L21,0)' };
  ws.getCell('L24').value = { formula: 'IFERROR(M17/L22,0)' };
  ws.getCell('F25').value = { formula: 'IFERROR(M14/M4,0)' };
  ws.getCell('L25').value = { formula: 'IFERROR(M17/M7,0)' };

  ws.getCell('A28').value = dades.dataPeu
    ? dades.dataPeu
    : formatarDataPeuLocalitat(new Date(), POBLE_CIUTAT_DEFECTE);
}

export async function construirFullaHistorialIndividual(
  dades: DadesHistorialIndividual,
  nomPestanya: string,
  rutaPlantilla: string = PLANTILLES_INFORME.historialIndividual
): Promise<ExcelJS.Workbook> {
  const workbook = await carregarPlantilla(rutaPlantilla);
  const ws = workbook.worksheets[0];

  if (!ws) {
    throw new Error(`La plantilla no conté cap fulla: ${rutaPlantilla}`);
  }

  ws.name = sanititzarNomFulla(nomPestanya);
  omplirFullaHistorialIndividual(ws, dades);
  workbook.calcProperties.fullCalcOnLoad = true;

  return workbook;
}

export async function construirLlibreHistorialsIndividuals(
  historials: DadesHistorialIndividual[],
  rutaPlantilla: string = PLANTILLES_INFORME.historialIndividual
): Promise<ExcelJS.Workbook> {
  const workbookFinal = new ExcelJS.Workbook();
  workbookFinal.creator = 'Asociación de Caminantes Xafacamins';
  workbookFinal.created = new Date();
  workbookFinal.calcProperties.fullCalcOnLoad = true;

  for (const dadesAny of historials) {
    const plantillaWb = await carregarPlantilla(rutaPlantilla);
    const wsPlantilla = plantillaWb.worksheets[0];

    if (!wsPlantilla) {
      throw new Error(`La plantilla no conté cap fulla: ${rutaPlantilla}`);
    }

    const codiSoci = String(dadesAny.numSoci ?? '').padStart(2, '0');
    const nomPestanya = sanititzarNomFulla(`${codiSoci} - ${dadesAny.any}`);
    omplirFullaHistorialIndividual(wsPlantilla, dadesAny);

    const wsDesti = workbookFinal.addWorksheet(nomPestanya, {
      views: wsPlantilla.views?.length ? wsPlantilla.views : [{ showGridLines: true }]
    });

    copiarFullaAWorkbook(wsPlantilla, wsDesti);
  }

  return workbookFinal;
}