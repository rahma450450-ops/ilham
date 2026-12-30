package id.skyball.game;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.Charset;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.LinkedBlockingDeque;
import java.util.concurrent.TimeUnit;

/**
 * Rooms on a hotspot or wifi. No Android classes here, so the desktop test can run it.
 * TCP carries messages: 4 byte length + UTF-8, length 0 is a heartbeat. UDP finds rooms: a guest asks, the host answers.
 * Messages starting with 'F' are pose frames: the newest matters, so they are dropped when a phone cannot keep up.
 */
public class LanNet {
    /** what only the phone knows; every method may return null or do nothing */
    public interface Env {
        List<Object> wifi();
        void bind(Object net, Socket s) throws IOException;
        void bind(Object net, DatagramSocket s) throws IOException;
        String gateway();
    }

    public static final int PORT = 47777, MAX_CONN = 8, MAX_MSG = 65536;
    static final Charset UTF = Charset.forName("UTF-8");
    static final String ASK = "SKYBALL?1", ANS = "SKYBALL!1";
    static final int MAGIC = 0x534B5931, IDLE = 12000, BEAT = 2000, FRAMES = 5, INBOX = 4000;

    private final Env env;
    private final int port;
    private final Object lock = new Object();
    private final ArrayDeque<String[]> in = new ArrayDeque<String[]>();
    private int frames;
    private Session ses;
    private Scan scan;
    private volatile String name = "", info = "{}";

    public LanNet(Env env) { this(env, PORT); }
    public LanNet(Env env, int port) { this.env = env; this.port = port; }

    // ---------- used by the page ----------
    public String start(String who) {
        stop();
        Session s = new Session(true);
        try { s.server = new ServerSocket(); s.server.setReuseAddress(true); s.server.bind(new InetSocketAddress(port)); }
        catch (IOException e) { shut(s.server); return "port sedang dipakai aplikasi lain"; }
        name = cut(who, 24);
        synchronized (lock) { ses = s; }
        s.listen();
        return "ok";
    }
    public void info(String s) { info = cut(s, 200); }
    public String join(final String ip) {
        stop();
        if (ip == null || !ip.matches("\\d{1,3}(\\.\\d{1,3}){3}")) return "Alamat tidak benar.";
        final Session s = new Session(false);
        synchronized (lock) { ses = s; }
        thread("join", new Runnable() { public void run() { s.connect(ip); } });
        return "ok";
    }
    public void stop() {
        Session s;
        synchronized (lock) { s = ses; ses = null; in.clear(); frames = 0; }
        if (s != null) s.end();
    }
    /** id 0: everyone connected */
    public void send(int id, String msg) {
        Session s = ses;
        if (s == null || msg == null) return;
        byte[] b = msg.getBytes(UTF);
        if (b.length == 0 || b.length > MAX_MSG) return;
        boolean f = b[0] == 'F';
        for (Conn c : s.conns()) if (id == 0 || c.id == id) c.push(b, f);
    }
    public void kick(int id) { Session s = ses; if (s != null) for (Conn c : s.conns()) if (c.id == id) c.close(""); }
    /** everything that happened since the last call: [["o",id,ip],["m",id,text],["c",id,why],["x",0,why]] or "" */
    public String poll() {
        ArrayList<String[]> l;
        synchronized (lock) { if (in.isEmpty()) return ""; l = new ArrayList<String[]>(in); in.clear(); frames = 0; }
        StringBuilder b = new StringBuilder(l.size() * 64).append('[');
        for (int i = 0; i < l.size(); i++) { String[] e = l.get(i); if (i > 0) b.append(','); b.append("[\"").append(e[0]).append("\",").append(e[1]).append(','); quote(b, e[2]); b.append(']'); }
        return b.append(']').toString();
    }
    public synchronized void scan(boolean on) {
        if (on == (scan != null)) return;
        if (on) { scan = new Scan(); scan.go(); } else { scan.end(); scan = null; }
    }
    public synchronized String found() { return scan == null ? "[]" : scan.list(); }
    /** addresses friends can type in, hotspot and wifi before anything else */
    public static String ips() {
        StringBuilder b = new StringBuilder();
        for (InterfaceAddress a : addrs()) { if (b.length() > 0) b.append(" atau "); b.append(a.getAddress().getHostAddress()); }
        return b.toString();
    }

    // ---------- helpers ----------
    static List<InterfaceAddress> addrs() {
        ArrayList<InterfaceAddress> l = new ArrayList<InterfaceAddress>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                String s = n.getName().toLowerCase();
                if (!n.isUp() || n.isLoopback() || n.isPointToPoint() || s.startsWith("rmnet") || s.startsWith("ccmni") || s.startsWith("pdp") || s.startsWith("tun") || s.startsWith("v4-") || s.startsWith("dummy")) continue;
                for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getAddress() instanceof Inet4Address && a.getAddress().isSiteLocalAddress()) l.add(a);
            }
        } catch (Exception e) { /* no network at all */ }
        return l;
    }
    static String cut(String s, int n) { return s == null ? "" : s.length() > n ? s.substring(0, n) : s; }
    static void quote(StringBuilder b, String s) {
        b.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 32 || c == 0x2028 || c == 0x2029 || Character.isSurrogate(c)) { String h = Integer.toHexString(c); b.append("\\u"); for (int k = h.length(); k < 4; k++) b.append('0'); b.append(h); }
            else b.append(c);
        }
        b.append('"');
    }
    static void thread(String n, Runnable r) { Thread t = new Thread(r, "sky-" + n); t.setDaemon(true); t.start(); }
    static void shut(java.io.Closeable c) { try { if (c != null) c.close(); } catch (IOException e) { /* already gone */ } }
    void event(Session s, String kind, int id, String text) {
        synchronized (lock) {
            if (s != ses) return;
            boolean f = kind.equals("m") && text.startsWith("F");
            if (f && ++frames > 90) { // the page sleeps: keep only fresh poses
                for (java.util.Iterator<String[]> i = in.iterator(); i.hasNext();) { String[] e = i.next(); if (e[0].equals("m") && e[2].startsWith("F")) { i.remove(); frames--; if (frames <= 45) break; } }
            }
            if (in.size() < INBOX) in.add(new String[] { kind, String.valueOf(id), text });
        }
    }

    // ---------- one room, as host or as guest ----------
    class Session {
        final boolean host; ServerSocket server; DatagramSocket udp; volatile boolean dead; private int last;
        private final ArrayList<Conn> list = new ArrayList<Conn>();
        Session(boolean host) { this.host = host; }
        List<Conn> conns() { synchronized (list) { return new ArrayList<Conn>(list); } }
        void listen() {
            thread("accept", new Runnable() { public void run() {
                while (!dead) try {
                    Socket k = server.accept();
                    synchronized (list) { if (list.size() >= MAX_CONN) { shut(k); continue; } Conn c = new Conn(Session.this, k, ++last); list.add(c); c.go(); }
                } catch (IOException e) { if (!dead) try { Thread.sleep(200); } catch (InterruptedException x) { return; } }
            } });
            thread("answer", new Runnable() { public void run() { answer(); } });
        }
        void answer() {
            try { udp = new DatagramSocket(null); udp.setReuseAddress(true); udp.setBroadcast(true); udp.bind(new InetSocketAddress(port)); } catch (IOException e) { return; }
            byte[] b = new byte[64];
            while (!dead) try {
                DatagramPacket p = new DatagramPacket(b, b.length); udp.receive(p);
                if (!new String(b, 0, p.getLength(), UTF).equals(ASK)) continue;
                StringBuilder s = new StringBuilder(ANS).append("{\"name\":"); quote(s, name); s.append(",\"info\":"); quote(s, info); s.append('}');
                byte[] o = s.toString().getBytes(UTF); DatagramPacket r = new DatagramPacket(o, o.length, p.getSocketAddress());
                try { udp.send(r); } catch (IOException e) { /* the default route may be mobile data */ }
                for (Object n : nets()) { DatagramSocket d = null; try { d = new DatagramSocket(); env.bind(n, d); d.send(r); } catch (IOException e) { /* next */ } finally { if (d != null) d.close(); } }
            } catch (IOException e) { if (!dead) try { Thread.sleep(200); } catch (InterruptedException x) { return; } }
        }
        /** a hotspot without internet is not the default route while mobile data is on, so wifi is tried by name first */
        void connect(String ip) {
            ArrayList<Object> n = new ArrayList<Object>(nets()); n.add(null); Socket k = null;
            for (Object net : n) {
                if (dead) return;
                k = new Socket();
                try { if (net != null) env.bind(net, k); k.connect(new InetSocketAddress(InetAddress.getByName(ip), port), 4000); break; } catch (IOException e) { shut(k); k = null; }
            }
            if (k == null) { event(this, "x", 0, "Ruang tidak ditemukan di " + ip + ". Cek lagi sambungan wifi."); return; }
            Conn c = new Conn(this, k, 0); synchronized (list) { list.add(c); } if (dead) { shut(k); return; } c.go();
        }
        void gone(Conn c, String why) { boolean had; synchronized (list) { had = list.remove(c); } if (had) event(this, "c", c.id, why); }
        void end() { dead = true; shut(server); if (udp != null) udp.close(); for (Conn c : conns()) c.close(""); }
    }
    List<Object> nets() { List<Object> l = env == null ? null : env.wifi(); return l == null ? new ArrayList<Object>() : l; }

    class Conn {
        final Session s; final Socket k; final int id; final LinkedBlockingDeque<byte[]> out = new LinkedBlockingDeque<byte[]>(3000); volatile boolean closed; private int waiting;
        Conn(Session s, Socket k, int id) { this.s = s; this.k = k; this.id = id; }
        void push(byte[] b, boolean frame) {
            if (closed) return;
            synchronized (this) { if (frame) { if (waiting >= FRAMES) return; waiting++; } }
            if (!out.offer(b)) close("Sambungan terlalu lambat.");
        }
        void go() {
            thread("read" + id, new Runnable() { public void run() { read(); } });
            thread("write" + id, new Runnable() { public void run() { write(); } });
        }
        void write() {
            try {
                k.setTcpNoDelay(true); DataOutputStream o = new DataOutputStream(new BufferedOutputStream(k.getOutputStream(), 16384)); o.writeInt(MAGIC); o.flush();
                while (!closed) {
                    byte[] b = out.poll(BEAT, TimeUnit.MILLISECONDS);
                    if (b == null) { o.writeInt(0); o.flush(); continue; }
                    if (b[0] == 'F') synchronized (this) { waiting--; }
                    o.writeInt(b.length); o.write(b); if (out.isEmpty()) o.flush();
                }
            } catch (IOException e) { close(""); } catch (InterruptedException e) { close(""); }
        }
        void read() {
            try {
                k.setSoTimeout(IDLE); DataInputStream i = new DataInputStream(new BufferedInputStream(k.getInputStream(), 16384));
                if (i.readInt() != MAGIC) throw new IOException("not a game");
                event(s, "o", id, k.getInetAddress().getHostAddress());
                while (!closed) { int n = i.readInt(); if (n == 0) continue; if (n < 0 || n > MAX_MSG) throw new IOException("size"); byte[] b = new byte[n]; i.readFully(b); event(s, "m", id, new String(b, UTF)); }
            } catch (IOException e) { close(""); }
        }
        /** messages already queued get a moment to leave first */
        void close(String why) {
            synchronized (this) { if (closed) return; closed = true; }
            shut(k); s.gone(this, why);
        }
    }

    // ---------- looking for rooms ----------
    class Scan {
        volatile boolean dead; final Map<String, String> rooms = new LinkedHashMap<String, String>(); final Map<String, Long> seen = new LinkedHashMap<String, Long>(); final ArrayList<DatagramSocket> socks = new ArrayList<DatagramSocket>();
        void go() { thread("scan", new Runnable() { public void run() { ask(); } }); }
        void ask() {
            Set<Object> known = new HashSet<Object>(); open(null);
            while (!dead) {
                for (Object n : nets()) if (known.add(n)) open(n);
                Set<InetAddress> to = new HashSet<InetAddress>(); add(to, "255.255.255.255"); if (env != null) add(to, env.gateway());
                for (InterfaceAddress a : addrs()) { if (a.getBroadcast() != null) to.add(a.getBroadcast()); byte[] b = a.getAddress().getAddress(); b[3] = 1; try { to.add(InetAddress.getByAddress(b)); } catch (IOException e) { /* never */ } }
                byte[] q = ASK.getBytes(UTF); ArrayList<DatagramSocket> l; synchronized (socks) { l = new ArrayList<DatagramSocket>(socks); }
                for (DatagramSocket d : l) for (InetAddress a : to) try { d.send(new DatagramPacket(q, q.length, a, port)); } catch (IOException e) { /* unreachable from this network */ }
                try { Thread.sleep(900); } catch (InterruptedException e) { return; }
            }
        }
        void add(Set<InetAddress> to, String ip) { try { if (ip != null) to.add(InetAddress.getByName(ip)); } catch (IOException e) { /* skip */ } }
        void open(Object net) {
            final DatagramSocket d;
            try { d = new DatagramSocket(); d.setBroadcast(true); if (net != null) env.bind(net, d); } catch (IOException e) { return; }
            synchronized (socks) { if (dead) { d.close(); return; } socks.add(d); }
            thread("hear", new Runnable() { public void run() {
                byte[] b = new byte[2048];
                while (!dead) try {
                    DatagramPacket p = new DatagramPacket(b, b.length); d.receive(p); String s = new String(b, 0, p.getLength(), UTF);
                    if (!s.startsWith(ANS + "{") || !s.endsWith("}")) continue;
                    String ip = p.getAddress().getHostAddress();
                    synchronized (rooms) { if (rooms.size() < 30 || rooms.containsKey(ip)) { rooms.put(ip, "{\"ip\":\"" + ip + "\"," + s.substring(ANS.length() + 1)); seen.put(ip, System.nanoTime()); } }
                } catch (IOException e) { if (d.isClosed()) return; }
            } });
        }
        String list() {
            StringBuilder b = new StringBuilder("[");
            synchronized (rooms) { for (Map.Entry<String, String> e : rooms.entrySet()) if (System.nanoTime() - seen.get(e.getKey()) < 4000000000L) { if (b.length() > 1) b.append(','); b.append(e.getValue()); } }
            return b.append(']').toString();
        }
        void end() { dead = true; synchronized (socks) { for (DatagramSocket d : socks) d.close(); } }
    }
}
