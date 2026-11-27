/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("_pb_users_auth_")

  collection.indexes = []

  // remove
  collection.schema.removeField("p5yi66lo")

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "5bzbzvac",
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
  const collection = dao.findCollectionByNameOrId("_pb_users_auth_")

  collection.indexes = [
    "CREATE UNIQUE INDEX `idx_dEbCFyA` ON `usuaris` (`id_soci`)"
  ]

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "p5yi66lo",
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
  collection.schema.removeField("5bzbzvac")

  return dao.saveCollection(collection)
})
