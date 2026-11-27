/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a")

  collection.updateRule = "@request.auth.rol = \"admin\" "
  collection.deleteRule = "@request.auth.rol = \"admin\" "

  return dao.saveCollection(collection)
}, (db) => {
  const dao = new Dao(db)
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a")

  collection.updateRule = ""
  collection.deleteRule = ""

  return dao.saveCollection(collection)
})
