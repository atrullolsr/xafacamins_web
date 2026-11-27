import { Caminada } from '../core/domain/models/caminada.model';
import { SelectOption } from '../core/domain/models/select-option.model';

export interface OpcionsAnysConfig {
  assistenciesSociIds?: string[];
  isAdmin?: boolean;
  incloureOpcioTots?: boolean;
}

export class CaminadaUtils {
  /**
   * Calcula el nivell de dificultat (1: Fàcil, 2: Moderada, 3: Exigent)
   * en funció dels quilòmetres i els minuts estimats.
   */
  static calcularDificultat(km: number, minuts: number, desnivell = 0): number {
    if (!km || km <= 0) return 1;

    // Si disposem de desnivell, podem utilitzar els "km equivalents" (100m desnivell = 1 km pla)
    const kmEquivalents = km + (desnivell / 100);
    const hores = minuts / 60;

    // Càlcul d'índex d'esforç simplificat
    if (kmEquivalents > 16 || hores > 4.5) {
      return 3; // Exigent
    }

    if (kmEquivalents > 8 || hores > 2.5) {
      return 2; // Moderada
    }

    return 1; // Fàcil
  }

  static isCompletada(data?: string | Date | null): boolean {
    if (!data) return false;

    const d = typeof data === 'string' ? new Date(data) : data;
    return d.getTime() < Date.now();
  }

  /**
   * MÈTODE 1: Retorna únicament un array de números [2026, 2024, ...]
   * Filtra els anys amb activitat segons el rol (Admin vs Soci).
   */
  static obtenirAnysAmbDades(
    caminades: Caminada[],
    config: Pick<OpcionsAnysConfig, 'assistenciesSociIds' | 'isAdmin'> = {}
  ): number[] {
    const { assistenciesSociIds = [], isAdmin = true } = config;

    // Si no és admin, filtrem només les caminades on el soci té assistència
    const caminadesAvaluades = isAdmin
      ? caminades
      : caminades.filter(cam => assistenciesSociIds.includes(cam.idCaminada));

    const anysSet = new Set<number>();
    caminadesAvaluades.forEach(cam => {
      if (cam.data) {
        const data = typeof cam.data === 'string' ? new Date(cam.data) : cam.data;
        const anyNum = data.getFullYear();
        if (!isNaN(anyNum)) anysSet.add(anyNum);
      }
    });

    // Retorna l'array de números ordenats de més recent a més antic
    return Array.from(anysSet).sort((a, b) => b - a);
  }

  /**
   * Inclou tots els anys consecutius i marca amb 'disabled' els que no tenen activitat.
   */
  static generarOpcionsAnysSelect(
    caminades: Caminada[],
    config: OpcionsAnysConfig = {}
  ): SelectOption<number | string>[] {
    const { incloureOpcioTots = true } = config;
    const anyActual = new Date().getFullYear();

    // 1. Obtenim quins anys tenen activitat per a l'usuari actual
    const anysAmbDades = new Set(this.obtenirAnysAmbDades(caminades, config));

    // 2. Obtenim l'any més antic registrat a tot el club per fixar el límit del bucle
    const totsAnysClub = this.obtenirAnysAmbDades(caminades, { isAdmin: true });
    const minAny = totsAnysClub.length > 0
      ? Math.min(...totsAnysClub, anyActual)
      : anyActual;

    const opcions: SelectOption<number | string>[] = [];

    if (incloureOpcioTots) {
      opcions.push({ label: 'Tots els anys (Històric)', value: 'TOTS' });
    }

    // 3. Generem el rang d'anys
    for (let a = anyActual; a >= minAny; a--) {
      const teDades = anysAmbDades.has(a);
      opcions.push({
        label: teDades ? `Exercici ${a}` : `Exercici ${a} (sense activitat)`,
        value: a,
        disabled: !teDades
      });
    }

    return opcions;
  }
}