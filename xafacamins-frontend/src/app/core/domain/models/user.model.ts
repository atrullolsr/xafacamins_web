export type SexeSoci = 'H' | 'D' | 'A' | '';

export interface User {
  idUsuari: number;
  username?: string;
  nom: string;
  cognoms: string;
  email: string;
  rol: 'admin' | 'soci';
  dni?: string;
  telefon?: string;
  targetaSanitaria?: string;
  sexe?: SexeSoci;
  codiPostal?: string;
  municipi?: string;
  dataNaixement?: Date | string | null;
  dataAlta?: Date | string | null;
  dataBaixa?: Date | string | null;
  motiuBaixa?: string;
  created?: Date;
}