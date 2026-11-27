/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  // remove
  collection.schema.removeField("7z5ofqcz")

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "rkwqwz4a",
    "name": "dificultat",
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

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "7z5ofqcz",
    "name": "dificultat",
    "type": "select",
    "required": false,
    "presentable": false,
    "unique": false,
    "options": {
      "maxSelect": 1,
      "values": [
        "1",
        "2",
        "3"
      ]
    }
  }))

  // remove
  collection.schema.removeField("rkwqwz4a")

  return dao.saveCollection(collection)
})
