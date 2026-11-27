// 1. ABANS DE CREAR
onRecordCreateRequest((e) => {
    const { COLLECTIONS } = require(`${__hooks}/constants.js`);

    const dateVal = e.record.get("data");
    const dataCaminada = dateVal ? new Date(dateVal) : new Date();
    const anyActual = String(dataCaminada.getFullYear());

    if (!e.record.get("id_caminada")) {
        const result = new DynamicModel({ max_codi: "" });

        try {
            $app.db()
                .select("MAX(id_caminada) as max_codi")
                .from(COLLECTIONS.CAMINADES)
                .where($dbx.like("id_caminada", anyActual + "%"))
                .one(result);
        } catch (_) {
            // Si no hi ha cap registre previ, max_codi queda ""
        }

        let seguentNum = 1;
        if (result.max_codi) {
            const numActual = parseInt(String(result.max_codi).substring(4), 10);
            if (!isNaN(numActual)) {
                seguentNum = numActual + 1;
            }
        }

        const numFormatat = String(seguentNum).padStart(4, "0");
        e.record.set("id_caminada", `${anyActual}${numFormatat}`);
    } else {
        const anyCodi = String(e.record.get("id_caminada")).substring(0, 4);
        if (anyActual !== anyCodi) {
            throw new BadRequestError(
                `L'any de la data (${anyActual}) no coincideix amb el prefix del id_caminada (${anyCodi}).`
            );
        }
    }

    e.next();
}, "caminades");

// 2. ABANS DE MODIFICAR
onRecordUpdateRequest((e) => {
    const dataNova = e.record.get("data");
    const codiActual = e.record.get("id_caminada");

    if (dataNova && codiActual) {
        const anyNou = String(new Date(dataNova).getFullYear());
        const anyCodi = String(codiActual).substring(0, 4);

        if (anyNou !== anyCodi) {
            throw new BadRequestError(
                `No es pot canviar l'exercici/any d'una caminada ja registrada (Codi: ${codiActual}).`
            );
        }
    }

    e.next();
}, "caminades");