/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  collection.indexes = []

  // remove
  collection.schema.removeField("kio2mx4e")

  // remove
  collection.schema.removeField("fuu94stq")

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "ije5cjaf",
    "name": "id_caminada",
    "type": "text",
    "required": false,
    "presentable": false,
    "unique": false,
    "options": {
      "min": null,
      "max": 8,
      "pattern": ""
    }
  }))

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  collection.indexes = [
    "CREATE INDEX `idx_sGrlyl2` ON `caminades` (\n  `any`,\n  `id_caminada`\n)"
  ]

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "kio2mx4e",
    "name": "any",
    "type": "number",
    "required": true,
    "presentable": false,
    "unique": false,
    "options": {
      "min": null,
      "max": null,
      "noDecimal": true
    }
  }))

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "fuu94stq",
    "name": "id_caminada",
    "type": "number",
    "required": true,
    "presentable": false,
    "unique": false,
    "options": {
      "min": null,
      "max": null,
      "noDecimal": true
    }
  }))

  // remove
  collection.schema.removeField("ije5cjaf")

  return dao.saveCollection(collection)
})
