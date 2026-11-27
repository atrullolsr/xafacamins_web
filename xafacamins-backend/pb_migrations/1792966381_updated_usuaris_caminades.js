/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a")

  collection.indexes = [
    "CREATE UNIQUE INDEX `idx_jeBy2B3` ON `usuaris_caminades` (\n  `id_soci`,\n  `id_caminada`\n)"
  ]

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a")

  collection.indexes = [
    "CREATE INDEX `idx_jeBy2B3` ON `usuaris_caminades` (\n  `id_soci`,\n  `id_caminada`\n)"
  ]

  return dao.saveCollection(collection)
})
