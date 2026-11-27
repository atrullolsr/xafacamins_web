export const PB_COLLECTIONS = {
  USUARIS: 'usuaris',
  CAMINADES: 'caminades',
  USUARIS_CAMINADES: 'usuaris_caminades',
} as const;

// Tipus derivat per si el necessites en alguna funció genèrica
export type PbCollectionName = typeof PB_COLLECTIONS[keyof typeof PB_COLLECTIONS];