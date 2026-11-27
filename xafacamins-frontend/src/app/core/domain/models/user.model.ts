export type SexeSoci = 'H' | 'D' | 'NB' | '';

export interface User {
  idUsuari: number;
  nom: string;
  cognoms: string;
  email: string;
  rol: 'admin' | 'soci';
  dni?: string;
  sexe?: SexeSoci;
  poblacio?: string;
  provincia?: string;
  dataNaixement?: Date | string | null;
  dataAlta?: Date | string | null;
  dataBaixa?: Date | string | null;
  motiuBaixa?: string;
  created?: Date;
}