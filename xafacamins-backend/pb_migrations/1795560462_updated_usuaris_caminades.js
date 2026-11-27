/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("z61vno4iw3i0j0a")

  // add field
  collection.fields.addAt(3, new Field({
    "help": "",
    "hidden": false,
    "id": "number2587898852",
    "max": null,
    "min": null,
    "name": "id_soci_2",
    "onlyInt": false,
    "presentable": false,
    "required": false,
    "system": false,
    "type": "number"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("z61vno4iw3i0j0a")

  // remove field
  collection.fields.removeById("number2587898852")

  return app.save(collection)
})
