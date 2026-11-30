/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("_pb_users_auth_")

  // update field
  collection.fields.addAt(12, new Field({
    "help": "",
    "hidden": false,
    "id": "select3438067596",
    "maxSelect": 0,
    "name": "sexe",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "select",
    "values": [
      "H",
      "D",
      "A"
    ]
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("_pb_users_auth_")

  // update field
  collection.fields.addAt(12, new Field({
    "help": "",
    "hidden": false,
    "id": "select3438067596",
    "maxSelect": 0,
    "name": "sexe",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "select",
    "values": [
      "H",
      "D",
      "NB"
    ]
  }))

  return app.save(collection)
})
