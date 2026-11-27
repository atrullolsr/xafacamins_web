/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a")

  // remove
  collection.schema.removeField("nkm3rzkm")

  // remove
  collection.schema.removeField("n4vv8age")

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

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "bb767zvx",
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
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a")

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "nkm3rzkm",
    "name": "id_soci",
    "type": "relation",
    "required": true,
    "presentable": false,
    "unique": false,
    "options": {
      "collectionId": "_pb_users_auth_",
      "cascadeDelete": false,
      "minSelect": null,
      "maxSelect": 1,
      "displayFields": null
    }
  }))

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "n4vv8age",
    "name": "id_caminada",
    "type": "relation",
    "required": false,
    "presentable": false,
    "unique": false,
    "options": {
      "collectionId": "agzbj6al18kwjqm",
      "cascadeDelete": false,
      "minSelect": null,
      "maxSelect": 1,
      "displayFields": null
    }
  }))

  // remove
  collection.schema.removeField("r8ofao3w")

  // remove
  collection.schema.removeField("bb767zvx")

  return dao.saveCollection(collection)
})
