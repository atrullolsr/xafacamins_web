export type CelaInforme = string | number;

export interface TaulaInforme {
  nomFulla: string;
  titol: string;
  columnes: string[];
  files: CelaInforme[][];
}

export interface KpiInforme {
  etiqueta: string;
  valor: CelaInforme;
}



export interface InformeCalculat {
  nomFitxerBase: string;
  titolGeneral: string;
  kpis?: KpiInforme[];
  fulles: TaulaInforme[];
  historialIndividual?: DadesHistorialIndividual | DadesHistorialIndividual[];
  detallCaminadorMes?: DadesDetallCaminadorMes;
  mitjanaEdatCaminadors?: DadesMitjanaEdatCaminadors;
}

export interface FilaCaminadorMes {
  idUsuari: string;
  numSoci: string | number;
  nomComplet: string;
  mesos: number[];
  total: number;
}

export interface DadesDetallCaminadorMes {
  any: number;
  titol: string;
  filesCaminadors: FilaCaminadorMes[];
  participacionsMes: number[];
  etapesMes: number[];
}

export interface DadesHistorialIndividual {
  any: number;
  numSoci: number | string;
  nomCaminador: string;
  etapesConjuntAny: number;
  etapesSociAny: number;
  mitjanaParticipantsConjunt?: number;
  kmConjuntMesos: number[];
  kmSociMesos: number[];
  horesConjuntMesos: number[];
  horesSociMesos: number[];
  dataPeu?: string;
}

export interface FilaMitjanaEdatCaminador {
  numSoci: number | string;
  nomComplet: string;
  /** Nom curt per al resum per any de naixement (p. ex. "Emili Cambrodí"). Si no s'informa, s'extreu de nomComplet. */
  nomCurt?: string;
  dataNaixement: string | Date;
  dataAlta?: string | Date | null;
}

export interface DadesMitjanaEdatCaminadors {
  any?: number;
  /** Data de referència per calcular l'edat (per defecte avui, o p. ex. "2025-12-31" per tancament d'any). */
  dataReferencia?: string | Date;
  caminadors: FilaMitjanaEdatCaminador[];
}