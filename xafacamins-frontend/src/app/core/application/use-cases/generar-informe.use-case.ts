import { Injectable, inject } from '@angular/core';
import { EXCEL_EXPORTER_PORT } from '../../domain/ports/excel-exporter.port';
import { CAMINADES_SERVICE } from '../../domain/ports/caminades-service.interface';
import { SOCIS_SERVICE } from '../../domain/ports/socis-service.interface';
import { FiltreInforme } from '../../domain/models';
import {
  InformeCalculat,
  TaulaInforme,
  CelaInforme,
  DadesHistorialIndividual,
  DadesMitjanaEdatCaminadors,
  FilaMitjanaEdatCaminador
} from '../../domain/models/informe-calculat.model';
import { TimeUtils } from '../../../utils/time.utils';

export type TipusInforme =
  | 'resum-anys'
  | 'detall-individual'
  | 'detall-caminador-mes'
  | 'mitjana-edat';

function parseDataSegura(valor?: Date | string | null): Date | null {
  if (!valor) return null;
  const d = valor instanceof Date ? valor : new Date(valor);
  return isNaN(d.getTime()) ? null : d;
}

function esSociActiuEnAny(soci: any, any: number): boolean {
  const alta = parseDataSegura(soci?.dataAlta);
  const baixa = parseDataSegura(soci?.dataBaixa);

  if (alta && alta.getFullYear() > any) {
    return false;
  }

  if (baixa && baixa.getFullYear() < any) {
    return false;
  }

  return true;
}

@Injectable({
  providedIn: 'root'
})
export class GenerarInformeUseCase {
  private excelExporter = inject(EXCEL_EXPORTER_PORT);
  private caminadesRepo = inject(CAMINADES_SERVICE);
  private socisRepo = inject(SOCIS_SERVICE);

  async calcular(filtre: FiltreInforme): Promise<InformeCalculat> {
    const [caminades] = await Promise.all([
      this.caminadesRepo.getCaminades(),
      this.socisRepo.carregarSocis()
    ]);

    const socis = this.socisRepo.socis();
    const llistaCaminades = Array.isArray(caminades) ? caminades : [];
    const assistenciesMap = await this.obtenirMapaAssistencies(llistaCaminades);

    const anyActual = filtre.any || new Date().getFullYear();
    const tipus = ((filtre as any).tipusInforme || 'resum-anys') as TipusInforme;

    return this.construirInforme(
      tipus,
      { caminades: llistaCaminades, socis, assistenciesMap },
      filtre,
      anyActual
    );
  }

  async exportar(filtre: FiltreInforme, informePrecalculat?: InformeCalculat): Promise<void> {
    const informe = informePrecalculat ?? await this.calcular(filtre);
    await this.excelExporter.exportarInformeCalculat(informe, filtre);
  }

  private async obtenirMapaAssistencies(caminades: any[]): Promise<any> {
    const assistenciesMap = new Map<string, string[]>();

    await Promise.all(
      caminades.map(async (caminada) => {
        const id = String(caminada.idCaminada);
        const userIds = await this.caminadesRepo.getAssistentsByCaminadaId(caminada.idCaminada);
        assistenciesMap.set(id, Array.isArray(userIds) ? userIds.map(String) : []);
      })
    );

    return assistenciesMap;
  }

  private construirInforme(
    tipus: TipusInforme,
    dades: { caminades: any[]; socis: any[]; assistenciesMap: Map<string, string[]> },
    filtre: FiltreInforme,
    _anyActual: number
  ): InformeCalculat {
    switch (tipus) {
      case 'detall-individual': {
        const caminadesBase = filtre.any
          ? this.filtrarCaminadesPerAny(dades.caminades, filtre.any)
          : this.filtrarCaminadesPerAny(dades.caminades);
        const etiquetaPeriode = filtre.any ? String(filtre.any) : 'HISTÒRIC';
        return this.construirInformePerUsuari(dades, caminadesBase, filtre, etiquetaPeriode);
      }

      case 'detall-caminador-mes': {
        const anyTriat = Number(filtre.any || new Date().getFullYear());
        const caminadesAny = this.filtrarCaminadesPerAny(dades.caminades, anyTriat);
        return this.construirDetallCaminadorMes(dades, caminadesAny, anyTriat);
      }

      case 'mitjana-edat': {
        return this.construirMitjanaEdat(dades, filtre);
      }

      default:
        return this.construirResumAnys(dades);
    }
  }

  private construirMitjanaEdat(
    dades: { socis: any[] },
    filtre: FiltreInforme
  ): InformeCalculat {
    const anyCalcul = Number(filtre.any || new Date().getFullYear());
    const avui = new Date();
    const esAnyPassat = anyCalcul < avui.getFullYear();

    const dataReferencia = esAnyPassat
      ? new Date(Date.UTC(anyCalcul, 11, 31))
      : new Date(Date.UTC(avui.getFullYear(), avui.getMonth(), avui.getDate()));

    const caminadors: FilaMitjanaEdatCaminador[] = (dades.socis || [])
      .filter((s: any) => s?.rol === 'soci' || s?.rol === undefined)
      .filter((s: any) => esSociActiuEnAny(s, anyCalcul))
      .map((s: any) => {
        const nomComplet =
          `${s.nom || ''} ${s.cognoms || ''}`.trim() ||
          s.nomComplet ||
          s.email ||
          String(s.idUsuari ?? '');

        const numSoci =
          s.id_soci ??
          s.idSoci ??
          s.numSoci ??
          s.numeroSoci ??
          s.idUsuari ??
          '';

        return {
          numSoci,
          nomComplet,
          nomCurt: s.nomCurt || `${s.nom || ''} ${(s.cognoms || '').split(/\s+/)[0] || ''}`.trim(),
          dataNaixement: s.dataNaixement ?? s.data_naixement ?? s.naixement ?? null,
          dataAlta: s.dataAlta ?? s.data_alta ?? s.alta ?? null
        };
      });

    const dadesMitjanaEdat: DadesMitjanaEdatCaminadors = {
      any: anyCalcul,
      dataReferencia,
      caminadors
    };

    const titol = `MITJANA D'EDAT DELS CAMINADORS - ${anyCalcul}`;

    return {
      nomFitxerBase: 'Mitjana_Edat_Caminadors',
      titolGeneral: titol,
      kpis: [
        { etiqueta: 'Caminadors actius', valor: caminadors.length }
      ],
      fulles: [],
      mitjanaEdatCaminadors: dadesMitjanaEdat
    };
  }

  private construirResumAnys(dades: {
    caminades: any[];
    assistenciesMap: Map<string, string[]>;
  }): InformeCalculat {
    const anysMap = new Map<number, { etapes: number; km: number; minuts: number; participacions: number }>();

    for (const c of this.filtrarCaminadesPerAny(dades.caminades)) {
      const any = new Date(c.data).getFullYear();
      const actual = anysMap.get(any) ?? { etapes: 0, km: 0, minuts: 0, participacions: 0 };
      const assistents = dades.assistenciesMap.get(String(c.idCaminada)) ?? [];

      actual.etapes += 1;
      actual.km += Number(c.kmReals || 0);
      actual.minuts += Number(c.tempsReal || 0);
      actual.participacions += assistents.length;
      anysMap.set(any, actual);
    }

    const anysOrdenats = Array.from(anysMap.keys()).sort((a, b) => b - a);
    let totalEtapes = 0;
    let totalKm = 0;
    let totalMinuts = 0;

    const files: CelaInforme[][] = anysOrdenats.map(any => {
      const d = anysMap.get(any)!;
      totalEtapes += d.etapes;
      totalKm += d.km;
      totalMinuts += d.minuts;
      const mitjanaKmCaminada = d.etapes ? Number((d.km / d.etapes).toFixed(2)) : 0;

      return [
        `ANY ${any}`,
        d.etapes,
        Number(d.km.toFixed(2)),
        mitjanaKmCaminada,
        TimeUtils.formatMinutsAHores(d.minuts),
        d.participacions
      ];
    });

    const fullaResum: TaulaInforme = {
      nomFulla: 'Resum Anys',
      titol: 'RESUM CAMINADES PER ANYS',
      columnes: ['Any', 'Caminades fetes', 'Km totals', 'Mitjana km/caminada', 'Temps total', 'Participacions'],
      files
    };

    return {
      nomFitxerBase: 'Resum_Caminades_Anys',
      titolGeneral: fullaResum.titol,
      kpis: [
        { etiqueta: 'Total caminades', valor: totalEtapes },
        { etiqueta: 'Km acumulats', valor: Number(totalKm.toFixed(2)) },
        { etiqueta: 'Temps acumulat', valor: TimeUtils.formatMinutsAHores(totalMinuts) }
      ],
      fulles: [fullaResum]
    };
  }

  private formatejarDataPeu(anyNum: number): string {
    const mesos = [
      'gener', 'febrer', 'març', 'abril', 'maig', 'juny',
      'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'
    ];

    const avui = new Date();
    const anyActual = avui.getFullYear();

    if (anyNum < anyActual) {
      return `Les Borges Blanques, 31 de desembre de ${anyNum}`;
    }

    const dia = avui.getDate();
    const mes = mesos[avui.getMonth()];
    return `Les Borges Blanques, ${dia} de ${mes} de ${anyActual}`;
  }

  private construirInformePerUsuari(
    dades: { caminades: any[]; socis: any[]; assistenciesMap: Map<string, string[]> },
    caminadesBase: any[],
    filtre: FiltreInforme,
    etiquetaPeriode: string
  ): InformeCalculat {
    const esHistoric = filtre.any === undefined || filtre.any === null;

    const socisMap = new Map<string, any>();
    for (const s of dades.socis || []) {
      if (s?.idUsuari !== undefined && s?.idUsuari !== null) {
        socisMap.set(String(s.idUsuari), s);
      }
    }

    const obtenirNomUsuari = (idUsuari: string) => {
      const soci = socisMap.get(idUsuari);
      return soci
        ? `${soci.nom || ''} ${soci.cognoms || ''}`.trim() || soci.nomComplet || soci.email || idUsuari
        : idUsuari;
    };

    const estadistiques = new Map<
      string,
      { any: string; nom: string; caminades: number; km: number; minuts: number }
    >();

    const assegurarEntrada = (anyEtiqueta: string, idUsuari: string) => {
      const clau = `${anyEtiqueta}__${idUsuari}`;
      if (!estadistiques.has(clau)) {
        estadistiques.set(clau, {
          any: anyEtiqueta,
          nom: obtenirNomUsuari(idUsuari),
          caminades: 0,
          km: 0,
          minuts: 0
        });
      }
      return estadistiques.get(clau)!;
    };

    for (const c of caminadesBase) {
      const anyCaminada = c.data ? String(new Date(c.data).getFullYear()) : 'Sense any';
      const anyEtiqueta = esHistoric ? anyCaminada : String(filtre.any);
      const assistents = dades.assistenciesMap.get(String(c.idCaminada)) ?? [];

      for (const rawUserId of assistents) {
        const userId = String(rawUserId);
        if (filtre.idUsuari !== undefined && filtre.idUsuari !== null && userId !== String(filtre.idUsuari)) {
          continue;
        }

        const stats = assegurarEntrada(anyEtiqueta, userId);
        stats.caminades += 1;
        stats.km += Number(c.kmReals || 0);
        stats.minuts += Number(c.tempsReal || 0);
      }
    }

    if (estadistiques.size === 0 && filtre.idUsuari !== undefined && filtre.idUsuari !== null) {
      assegurarEntrada(esHistoric ? 'HISTÒRIC' : String(filtre.any), String(filtre.idUsuari));
    }

    const llista = Array.from(estadistiques.values()).sort((a, b) => {
      if (esHistoric && a.any !== b.any) {
        return Number(b.any) - Number(a.any);
      }
      return b.km - a.km;
    });

    let totalCaminades = 0;
    let totalKm = 0;
    let totalMinuts = 0;

    const files: CelaInforme[][] = llista.map(u => {
      totalCaminades += u.caminades;
      totalKm += u.km;
      totalMinuts += u.minuts;
      const mitjanaKm = u.caminades ? Number((u.km / u.caminades).toFixed(2)) : 0;

      return [
        u.any,
        u.nom,
        u.caminades,
        Number(u.km.toFixed(2)),
        mitjanaKm,
        TimeUtils.formatMinutsAHores(u.minuts)
      ];
    });

    const nomBase = filtre.idUsuari !== undefined && filtre.idUsuari !== null
      ? (llista[0]?.nom || String(filtre.idUsuari))
      : 'TOTS';

    const titol = filtre.idUsuari !== undefined && filtre.idUsuari !== null
      ? `INFORME D'USUARI (${nomBase}) - ${etiquetaPeriode}`
      : `INFORME PER USUARI - ${etiquetaPeriode}`;

    const fulla: TaulaInforme = {
      nomFulla: 'Informe Usuaris',
      titol,
      columnes: ['Any', 'Soci / Usuari', 'Caminades', 'Km totals', 'Mitjana km/caminada', 'Temps total'],
      files
    };

    let historialIndividual: DadesHistorialIndividual | DadesHistorialIndividual[] | undefined;

    if (filtre.idUsuari !== undefined && filtre.idUsuari !== null) {
      const idObj = String(filtre.idUsuari);
      const soci = socisMap.get(idObj);
      const numSoci =
        soci?.id_soci ??
        soci?.idSoci ??
        soci?.numSoci ??
        soci?.numeroSoci ??
        idObj;

      const construirDadesAny = (anyNum: number, caminadesAny: any[]): DadesHistorialIndividual => {
        const kmClubMes = Array<number>(12).fill(0);
        const kmSociMes = Array<number>(12).fill(0);
        const minutsClubMes = Array<number>(12).fill(0);
        const minutsSociMes = Array<number>(12).fill(0);

        let etapesClub = 0;
        let etapesSoci = 0;
        let participacionsTotals = 0;

        for (const c of caminadesAny) {
          if (!c.data) continue;
          const d = new Date(c.data);
          if (isNaN(d.getTime())) continue;

          const mesIdx = d.getMonth();
          const km = Number(c.kmReals || 0);
          const min = Number(c.tempsReal || 0);
          const assistents = (dades.assistenciesMap.get(String(c.idCaminada)) ?? []).map(String);

          etapesClub += 1;
          participacionsTotals += assistents.length;
          kmClubMes[mesIdx] += km;
          minutsClubMes[mesIdx] += min;

          if (assistents.includes(idObj)) {
            etapesSoci += 1;
            kmSociMes[mesIdx] += km;
            minutsSociMes[mesIdx] += min;
          }
        }

        return {
          any: anyNum,
          numSoci,
          nomCaminador: nomBase,
          etapesConjuntAny: etapesClub,
          etapesSociAny: etapesSoci,
          mitjanaParticipantsConjunt:
            etapesClub > 0 ? Number((participacionsTotals / etapesClub).toFixed(2)) : 0,
          kmConjuntMesos: kmClubMes.map(v => Number(v.toFixed(2))),
          kmSociMesos: kmSociMes.map(v => Number(v.toFixed(2))),
          horesConjuntMesos: minutsClubMes.map(m => m / 1440),
          horesSociMesos: minutsSociMes.map(m => m / 1440),
          dataPeu: this.formatejarDataPeu(anyNum)
        };
      };

      if (filtre.any) {
        historialIndividual = construirDadesAny(Number(filtre.any), caminadesBase);
      } else {
        const perAny = new Map<number, any[]>();
        for (const c of caminadesBase) {
          if (!c.data) continue;
          const d = new Date(c.data);
          if (isNaN(d.getTime())) continue;
          const anyNum = d.getFullYear();
          const llistaAny = perAny.get(anyNum) ?? [];
          llistaAny.push(c);
          perAny.set(anyNum, llistaAny);
        }

        const anysExistents = Array.from(perAny.keys());
        const anyMax = anysExistents.length ? Math.max(...anysExistents) : new Date().getFullYear();
        const anyMin = anysExistents.length ? Math.min(...anysExistents) : anyMax;

        const anysOrdenats: number[] = [];
        for (let any = anyMax; any >= anyMin; any--) {
          anysOrdenats.push(any);
        }

        historialIndividual = anysOrdenats.map(anyNum =>
          construirDadesAny(anyNum, perAny.get(anyNum) ?? [])
        );
      }
    }

    return {
      nomFitxerBase: filtre.idUsuari !== undefined && filtre.idUsuari !== null ? 'Informe_Usuari' : 'Informe_Per_Usuari',
      titolGeneral: titol,
      kpis: [
        { etiqueta: 'Participacions', valor: totalCaminades },
        { etiqueta: 'Km totals', valor: Number(totalKm.toFixed(2)) },
        { etiqueta: 'Temps total', valor: TimeUtils.formatMinutsAHores(totalMinuts) }
      ],
      fulles: [fulla],
      historialIndividual
    };
  }

  private construirDetallCaminadorMes(
    dades: { caminades: any[]; socis: any[]; assistenciesMap: Map<string, string[]> },
    caminadesAny: any[],
    any: number
  ): InformeCalculat {
    const socisMap = new Map<string, any>();
    for (const s of dades.socis || []) {
      if (s?.idUsuari !== undefined && s?.idUsuari !== null) {
        socisMap.set(String(s.idUsuari), s);
      }
    }

    const perUsuari = new Map<
      string,
      {
        idUsuari: string;
        numSoci: string | number;
        nomComplet: string;
        mesos: number[];
        total: number;
      }
    >();

    const participacionsMes = Array<number>(12).fill(0);
    const etapesMes = Array<number>(12).fill(0);

    for (const c of caminadesAny) {
      if (!c.data) continue;
      const d = new Date(c.data);
      if (isNaN(d.getTime())) continue;

      const mesIdx = d.getMonth();
      etapesMes[mesIdx] += 1;

      const assistents = Array.from(
        new Set((dades.assistenciesMap.get(String(c.idCaminada)) ?? []).map(String))
      );

      participacionsMes[mesIdx] += assistents.length;

      for (const userId of assistents) {
        if (!perUsuari.has(userId)) {
          const soci = socisMap.get(userId);
          const nomComplet = soci
            ? `${soci.nom || ''} ${soci.cognoms || ''}`.trim() || soci.nomComplet || soci.email || userId
            : userId;
          const numSoci =
            soci?.id_soci ??
            soci?.idSoci ??
            soci?.numSoci ??
            soci?.numeroSoci ??
            userId;

          perUsuari.set(userId, {
            idUsuari: userId,
            numSoci,
            nomComplet,
            mesos: Array<number>(12).fill(0),
            total: 0
          });
        }

        const fila = perUsuari.get(userId)!;
        fila.mesos[mesIdx] += 1;
        fila.total += 1;
      }
    }

    const filesCaminadors = Array.from(perUsuari.values()).sort((a, b) => {
      const numA = Number(a.numSoci);
      const numB = Number(b.numSoci);
      if (!isNaN(numA) && !isNaN(numB) && numA !== numB) {
        return numA - numB;
      }
      return a.nomComplet.localeCompare(b.nomComplet, 'ca');
    });

    const totalParticipacionsAny = participacionsMes.reduce((acc, n) => acc + n, 0);
    const totalEtapesAny = etapesMes.reduce((acc, n) => acc + n, 0);

    const titol = `DETALL CAMINADES FETES PER CAMINADOR I MES - ${any}`;

    return {
      nomFitxerBase: 'Detall_Caminades_Caminador_Mes',
      titolGeneral: titol,
      kpis: [
        { etiqueta: 'Caminadors actius', valor: filesCaminadors.length },
        { etiqueta: 'Etapes', valor: totalEtapesAny },
        { etiqueta: 'Participacions', valor: totalParticipacionsAny }
      ],
      fulles: [],
      detallCaminadorMes: {
        any,
        titol,
        filesCaminadors,
        participacionsMes,
        etapesMes
      }
    };
  }

  private filtrarCaminadesPerAny(caminades: any[], anyFiltre?: number) {
    if (!caminades) return [];
    const avui = new Date();
    avui.setHours(23, 59, 59, 999);

    return caminades.filter(c => {
      if (!c.data) return false;
      const dataCaminada = new Date(c.data);
      if (isNaN(dataCaminada.getTime())) return false;
      if (anyFiltre && dataCaminada.getFullYear() !== Number(anyFiltre)) return false;
      if (dataCaminada > avui) return false;
      return true;
    });
  }
}