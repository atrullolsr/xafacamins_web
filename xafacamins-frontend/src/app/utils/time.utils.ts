export class TimeUtils {
  /**
   * Converteix minuts (de la BDDD) al format "HH:mm:ss"
   * Exemple: 90.5 minuts -> "01:30:30"
  */
  static formatMinutsAHores(minuts: number | null | undefined): string {
    if (minuts === null || minuts === undefined || isNaN(minuts) || minuts <= 0) {
      return '00:00:00';
    }

    let hores = Math.floor(minuts / 60);
    let minutsResta = Math.floor(minuts % 60);
    let segons = Math.round((minuts % 1) * 60);

    if (segons === 60) {
      segons = 0;
      minutsResta += 1;
    }
    if (minutsResta === 60) {
      minutsResta = 0;
      hores += 1;
    }

    const hh = String(hores).padStart(2, '0');
    const mm = String(minutsResta).padStart(2, '0');
    const ss = String(segons).padStart(2, '0');

    return `${hh}:${mm}:${ss}`;
  }

  /**
   * Converteix cadenes "HH:mm:ss" o "HH:mm" a minuts totals
   */
  static hhmmToMinuts(tempsStr: string): number {
    if (!tempsStr) return 0;

    const parts = tempsStr.split(':').map(p => Number(p) || 0);
    const hores = parts[0] || 0;
    const minuts = parts[1] || 0;
    const segons = parts[2] || 0;

    return hores * 60 + minuts + segons / 60;
  }
  
  /**
   * Formata una data a string localitzat (per defecte ca-ES)
   */
  static formatData(dataStr?: string | Date | null, locale = 'ca-ES'): string {
    if (!dataStr) return '';
    const d = typeof dataStr === 'string' ? new Date(dataStr) : dataStr;
    return isNaN(d.getTime())
      ? ''
      : d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
}