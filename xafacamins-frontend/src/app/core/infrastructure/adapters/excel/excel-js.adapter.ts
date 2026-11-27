import { Injectable } from '@angular/core';
import * as ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { IExcelExporterPort } from '../../../domain/ports/excel-exporter.port';
import { FiltreInforme } from '../../../domain/models';
import { InformeCalculat } from '../../../domain/models/informe-calculat.model';
import { PLANTILLES_INFORME, sanititzarNomFulla } from './exceljs-helpers';
import { construirFullaDetallCaminadorMes } from './builders/detall-camindor-mes.builder';
import {
  construirFullaHistorialIndividual,
  construirLlibreHistorialsIndividuals
} from './builders/historial-individual.builder';
import { construirFullaMitjanaEdat } from './builders/mitjana-edat.builder';
import { aplicarEstilSimple, construirFullaSimple } from './builders/taula-simple.builder';

@Injectable({
  providedIn: 'root'
})
export class ExcelJsAdapter implements IExcelExporterPort {

  async exportarInformeCalculat(informe: InformeCalculat, filtre: FiltreInforme): Promise<void> {
    let workbook = new ExcelJS.Workbook();
    workbook.creator = 'Asociación de Caminantes Xafacamins';
    workbook.created = new Date();

    if (informe.historialIndividual) {
      const llistaHistorials = Array.isArray(informe.historialIndividual)
        ? informe.historialIndividual
        : [informe.historialIndividual];

      if (llistaHistorials.length === 1) {
        const dadesHist = llistaHistorials[0];
        const anyStr = dadesHist.any ? ` (${dadesHist.any})` : '';
        const codiSoci = String(dadesHist.numSoci ?? '').padStart(2, '0');
        const nomSoci = (dadesHist.nomCaminador ?? '').trim();
        const nomPestanya = sanititzarNomFulla(
          nomSoci ? `${codiSoci} - ${nomSoci}${anyStr}` : `${codiSoci}${anyStr}`
        );
        workbook = await construirFullaHistorialIndividual(
          dadesHist,
          nomPestanya,
          PLANTILLES_INFORME.historialIndividual
        );
      } else if (llistaHistorials.length > 1) {
        workbook = await construirLlibreHistorialsIndividuals(
          llistaHistorials,
          PLANTILLES_INFORME.historialIndividual
        );
      }
    } else if (informe.detallCaminadorMes) {
      workbook = await construirFullaDetallCaminadorMes(
        informe.detallCaminadorMes,
        PLANTILLES_INFORME.detallCaminadorMes
      );
    } else if (informe.mitjanaEdatCaminadors) {
      workbook = await construirFullaMitjanaEdat(
        informe.mitjanaEdatCaminadors,
        PLANTILLES_INFORME.mitjanaEdat
      );
    } else {
      const fulla = informe.fulles?.[0];
      if (fulla) {
        const ws = construirFullaSimple(workbook, fulla);
        aplicarEstilSimple(ws, 2);
      }
    }

    if (workbook.worksheets.length === 0) {
      workbook.addWorksheet('Informe');
    }

    const nomFitxer = this.generarNomFitxer(informe.nomFitxerBase, filtre);
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    saveAs(blob, nomFitxer);
  }

  private generarNomFitxer(nomBase: string, filtre: FiltreInforme): string {
    const parts = [nomBase];
    if (filtre.any) parts.push(String(filtre.any));
    if (filtre.idUsuari) parts.push(`soci_${filtre.idUsuari}`);

    const ara = new Date();
    const stamp = `${ara.getFullYear()}${String(ara.getMonth() + 1).padStart(2, '0')}${String(ara.getDate()).padStart(2, '0')}`;
    parts.push(stamp);

    return `${parts.join('_')}.xlsx`;
  }
}