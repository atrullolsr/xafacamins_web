import { InjectionToken } from '@angular/core';
import { InformeCalculat } from '../models/informe-calculat.model';
import { FiltreInforme } from '../models/filtre-informe.model';

export interface IExcelExporterPort {
  exportarInformeCalculat(informe: InformeCalculat, filtre: FiltreInforme): Promise<void>;
}

export const EXCEL_EXPORTER_PORT = new InjectionToken<IExcelExporterPort>('EXCEL_EXPORTER_PORT');