/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("z61vno4iw3i0j0a")

  // remove field
  collection.fields.removeById("ud6xx2jh")

  // remove field
  collection.fields.removeById("h5w3fg5x")

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("z61vno4iw3i0j0a")

  // add field
  collection.fields.addAt(3, new Field({
    "cascadeDelete": false,
    "collectionId": "_pb_users_auth_",
    "help": "",
    "hidden": false,
    "id": "ud6xx2jh",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "soci",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  // add field
  collection.fields.addAt(4, new Field({
    "cascadeDelete": false,
    "collectionId": "agzbj6al18kwjqm",
    "help": "",
    "hidden": false,
    "id": "h5w3fg5x",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "caminada",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  return app.save(collection)
})
