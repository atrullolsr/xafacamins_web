/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  // update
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

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  // update
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "kio2mx4e",
    "name": "any",
    "type": "number",
    "required": false,
    "presentable": false,
    "unique": false,
    "options": {
      "min": null,
      "max": 4,
      "noDecimal": true
    }
  }))

  return dao.saveCollection(collection)
})
