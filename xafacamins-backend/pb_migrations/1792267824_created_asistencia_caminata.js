/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const collection = new Collection({
    "id": "z61vno4iw3i0j0a",
    "created": "2026-10-17 20:10:24.205Z",
    "updated": "2026-10-17 20:10:24.205Z",
    "name": "asistencia_caminata",
    "type": "base",
    "system": false,
    "schema": [
      {
        "system": false,
        "id": "8dr46ors",
        "name": "soci_id",
        "type": "text",
        "required": false,
        "presentable": false,
        "unique": false,
        "options": {
          "min": null,
          "max": null,
          "pattern": ""
        }
      },
      {
        "system": false,
        "id": "bycjitsp",
        "name": "caminada_id",
        "type": "text",
        "required": false,
        "presentable": false,
        "unique": false,
        "options": {
          "min": null,
          "max": null,
          "pattern": ""
        }
      }
    ],
    "indexes": [],
    "listRule": null,
    "viewRule": null,
    "createRule": null,
    "updateRule": null,
    "deleteRule": null,
    "options": {}
  });

  return Dao(db).saveCollection(collection);
}, (db) => {
  const dao = new Dao(db);
  const collection = dao.findCollectionByNameOrId("z61vno4iw3i0j0a");

  return dao.deleteCollection(collection);
})
