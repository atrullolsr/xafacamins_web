/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a")

  // add
  collection.schema.addField(new SchemaField({
    "system": false,
    "id": "ud6xx2jh",
    "name": "soci",
    "type": "relation",
    "required": false,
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
    "id": "h5w3fg5x",
    "name": "caminada",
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

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a")

  // remove
  collection.schema.removeField("ud6xx2jh")

  // remove
  collection.schema.removeField("h5w3fg5x")

  return dao.saveCollection(collection)
})
