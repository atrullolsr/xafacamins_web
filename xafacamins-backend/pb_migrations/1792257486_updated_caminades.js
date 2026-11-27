/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  // remove
  collection.schema.removeField("vypkeapf")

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

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "vypkeapf",
    "name": "dificultat",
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

  // remove
  collection.schema.removeField("7z5ofqcz")

  return dao.saveCollection(collection)
})
