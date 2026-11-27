/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  collection.createRule = "@request.auth.rol = \"admin\" "
  collection.updateRule = "@request.auth.rol = \"admin\" "
  collection.deleteRule = "@request.auth.rol = \"admin\" "

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("agzbj6al18kwjqm")

  collection.createRule = ""
  collection.updateRule = ""
  collection.deleteRule = ""

  return dao.saveCollection(collection)
})
