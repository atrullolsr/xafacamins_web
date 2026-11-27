export interface Caminada {
  idCaminada: string;
  nomCaminada: string;
  data: Date | null;
  descripcio: string;
  kmReals?: number;
  tempsReal?: number;
  ubicacio?: string;
  dificultat?: 1 | 2 | 3;
}