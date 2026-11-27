onRecordCreateRequest((e) => {
    const { COLLECTIONS } = require(`${__hooks}/constants.js`);

    // Només generem un id_soci si no s'ha especificat un de manual
    if (!e.record.get("id_soci")) {
        const result = new DynamicModel({ max_id: 0 });

        try {
            $app.db()
                .select("MAX(CAST(id_soci AS INTEGER)) as max_id")
                .from(COLLECTIONS.USUARIS)
                .one(result);
        } catch (_) {
            // Si la taula és buida, max_id es manté a 0
        }

        const maxId = Number(result.max_id) || 0;
        const nouSociId = maxId + 1;

        // Assignem el nou número consecutiu (1, 2, 3...)
        e.record.set("id_soci", nouSociId);
    }

    e.next();
}, "usuaris");