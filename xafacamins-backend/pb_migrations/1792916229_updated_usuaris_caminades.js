/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a")

  collection.indexes = [
    "CREATE INDEX `idx_jeBy2B3` ON `usuaris_caminades` (\n  `id_soci`,\n  `id_caminada`\n)"
  ]

  // remove
  collection.schema.removeField("r8ofao3w")

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "8iv40ks5",
    "name": "id_soci",
    "type": "text",
    "required": false,
    "presentable": false,
    "unique": false,
    "options": {
      "min": null,
      "max": null,
      "pattern": ""
    }
  }))

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a")

  collection.indexes = [
    "CREATE INDEX `idx_8R9R0dl` ON `usuaris_caminades` (\n  `id_soci`,\n  `id_caminada`\n)"
  ]

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "r8ofao3w",
    "name": "id_soci",
    "type": "number",
    "required": false,
    "presentable": false,
    "unique": false,
    "options": {
      "min": null,
      "max": null,
      "noDecimal": false
    }
  }))

  // remove
  collection.schema.removeField("8iv40ks5")

  return dao.saveCollection(collection)
})
