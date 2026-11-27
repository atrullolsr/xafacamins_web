routerAdd("GET", "/{path...}", (e) => {
    const path = e.request.pathValue("path");

    if (path.startsWith("api/") || path.startsWith("_/")) {
        return e.next();
    }

    e.response.header().set("Cache-Control", "no-store, no-cache, must-revalidate");
    e.response.header().set("Pragma", "no-cache");
    e.response.header().set("Expires", "0");

    const fs = $os.dirFS("./pb_public");
    try {
        const info = fs.stat(path);
        if (!info.isDir()) {
            return e.fileFS(fs, path);
        }
    } catch (_) {}

    return e.fileFS(fs, "index.html");
});