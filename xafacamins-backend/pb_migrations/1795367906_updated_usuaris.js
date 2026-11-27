/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("_pb_users_auth_")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `__pb_users_auth__username_idx` ON `usuaris` (username COLLATE NOCASE)",
      "CREATE UNIQUE INDEX `__pb_users_auth__email_idx` ON `usuaris` (`email`) WHERE `email` != ''",
      "CREATE UNIQUE INDEX `__pb_users_auth__tokenKey_idx` ON `usuaris` (`tokenKey`)"
    ]
  }, collection)

  // remove field
  collection.fields.removeById("5bzbzvac")

  // add field
  collection.fields.addAt(5, new Field({
    "help": "",
    "hidden": false,
    "id": "number3940262377",
    "max": null,
    "min": null,
    "name": "id_soci",
    "onlyInt": false,
    "presentable": false,
    "required": false,
    "system": false,
    "type": "number"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("_pb_users_auth_")

  // update collection data
  unmarshal({
    "indexes": [
      "CREATE UNIQUE INDEX `__pb_users_auth__username_idx` ON `usuaris` (username COLLATE NOCASE)",
      "CREATE UNIQUE INDEX `__pb_users_auth__email_idx` ON `usuaris` (`email`) WHERE `email` != ''",
      "CREATE UNIQUE INDEX `__pb_users_auth__tokenKey_idx` ON `usuaris` (`tokenKey`)",
      "CREATE UNIQUE INDEX `idx_UUuemI3` ON `usuaris` (`id_soci`)"
    ]
  }, collection)

  // add field
  collection.fields.addAt(5, new Field({
    "autogeneratePattern": "",
    "help": "",
    "hidden": false,
    "id": "5bzbzvac",
    "max": 0,
    "min": 0,
    "name": "id_soci",
    "pattern": "",
    "presentable": false,
    "primaryKey": false,
    "required": true,
    "system": false,
    "type": "text"
  }))

  // remove field
  collection.fields.removeById("number3940262377")

  return app.save(collection)
})
