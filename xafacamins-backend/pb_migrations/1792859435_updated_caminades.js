/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  collection.indexes = [
    "CREATE INDEX `idx_sGrlyl2` ON `caminades` (\n  `any`,\n  `id_caminada`\n)"
  ]

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  collection.indexes = []

  return dao.saveCollection(collection)
})
