package id.lantai7.game;

/** Alamat halaman ke nama berkas di dalam APK, plus jenis isinya. Tanpa kelas Android supaya bisa diuji di komputer. */
final class Berkas {
    static final String HOST = "appassets.androidplatform.net", AWAL = "https://" + HOST + "/index.html";

    private Berkas() { }

    /** null bila alamat tidak sah. */
    static String nama(String host, String path) {
        if (!HOST.equals(host) || path == null || path.isEmpty() || path.charAt(0) != '/') return null;
        String p = path.substring(1);
        if (p.isEmpty()) p = "index.html";
        if (p.contains("..") || p.contains("//") || p.indexOf('\\') >= 0) return null;
        return "web/" + p;
    }

    static String mime(String n) {
        String e = n.substring(n.lastIndexOf('.') + 1);
        switch (e) {
            case "html": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "txt": return "text/plain";
            case "png": return "image/png";
            case "webp": return "image/webp";
            case "jpg": return "image/jpeg";
            case "svg": return "image/svg+xml";
            case "mp3": return "audio/mpeg";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }

    static boolean teks(String m) { return m.startsWith("text/") || m.endsWith("json") || m.endsWith("xml"); }
}
