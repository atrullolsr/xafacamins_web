/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  collection.indexes = [
    "CREATE UNIQUE INDEX `idx_skvP5rN` ON `caminades` (`id_caminada`)"
  ]

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  collection.indexes = []

  return dao.saveCollection(collection)
})
