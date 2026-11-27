/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "o0gzmvkm",
    "name": "descripcio",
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

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "bokccyrx",
    "name": "ubicacio",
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

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "dxy5wino",
    "name": "titol",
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

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "asa5pjvp",
    "name": "inscrits",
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

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "b3lbqmda",
    "name": "assistentes",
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
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  // remove
  collection.schema.removeField("o0gzmvkm")

  // remove
  collection.schema.removeField("bokccyrx")

  // remove
  collection.schema.removeField("dxy5wino")

  // remove
  collection.schema.removeField("vypkeapf")

  // remove
  collection.schema.removeField("asa5pjvp")

  // remove
  collection.schema.removeField("b3lbqmda")

  return dao.saveCollection(collection)
})
