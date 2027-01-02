package id.hukum5;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;

/** Server kecil di HP tuan rumah: membagikan berkas game lewat HTTP dan meneruskan pesan WebSocket antar pemain.
 *  Hanya java.*, jadi bisa diuji di komputer: java id.hukum5.Server <folder game> */
public class Server {
  public interface Files { InputStream open(String path) throws IOException; }
  static final int PORT = 8765, MAX_PLAYERS = 4, MAX_MSG = 1 << 16;
  static final byte[] ASK = "HUKUM5?".getBytes(), YES = "HUKUM5!".getBytes();
  final Files files;
  final Map<Integer, Client> room = new LinkedHashMap<Integer, Client>();
  int nextId = 1;

  Server(Files f) { files = f; }

  class Client {
    final int id; final boolean host; final Socket s;
    final BlockingQueue<byte[]> out = new LinkedBlockingQueue<byte[]>(600);
    Client(int id, boolean host, Socket s) { this.id = id; this.host = host; this.s = s; }
    void send(String m) { if (!out.offer(frame(1, m.getBytes(StandardCharsets.UTF_8)))) close(); } // antrean penuh: sambungan macet, putus
    void close() { try { s.close(); } catch (IOException e) { } }
  }

  void start() throws IOException {
    final ServerSocket ss = new ServerSocket();
    ss.setReuseAddress(true);
    ss.bind(new InetSocketAddress(PORT), 50);
    run(new Job() { public void go() throws Exception { while (true) { final Socket s = ss.accept(); run(new Job() { public void go() throws Exception { try { serve(s); } finally { s.close(); } } }); } } });
    run(new Job() { public void go() throws Exception { beacon(); } });
  }

  interface Job { void go() throws Exception; }
  static void run(final Job j) {
    Thread t = new Thread() { public void run() { try { j.go(); } catch (Exception e) { /* sambungan putus */ } } };
    t.setDaemon(true); t.start();
  }

  // ---------- HTTP
  void serve(Socket s) throws Exception {
    s.setTcpNoDelay(true); s.setSoTimeout(20000);
    InputStream in = new BufferedInputStream(s.getInputStream(), 1 << 14);
    OutputStream out = new BufferedOutputStream(s.getOutputStream(), 1 << 16);
    while (true) {
      String req = line(in); if (req == null || req.isEmpty()) return;
      String key = null, l; int n = 0;
      while ((l = line(in)) != null && !l.isEmpty()) { if (++n > 100) return; if (l.toLowerCase(Locale.ROOT).startsWith("sec-websocket-key:")) key = l.substring(18).trim(); }
      String[] p = req.split(" "); if (p.length < 2 || !p[0].equals("GET")) { head(out, 405, "text/plain", 0); return; }
      int q = p[1].indexOf('?'); String path = q < 0 ? p[1] : p[1].substring(0, q), query = q < 0 ? "" : p[1].substring(q + 1);
      if (path.equals("/ws") && key != null) { socket(s, in, out, key, query); return; }
      if (path.equals("/lan")) { byte[] b = lan(query.contains("scan=1")).getBytes(StandardCharsets.UTF_8); head(out, 200, "application/json", b.length); out.write(b); out.flush(); continue; }
      file(out, path);
    }
  }
  static String line(InputStream in) throws IOException {
    StringBuilder b = new StringBuilder(); int c;
    while ((c = in.read()) >= 0) { if (c == '\n') return b.toString(); if (c != '\r') b.append((char) c); if (b.length() > 8192) throw new IOException("panjang"); }
    return null;
  }
  static void head(OutputStream o, int code, String type, int len) throws IOException {
    o.write(("HTTP/1.1 " + code + (code == 200 ? " OK" : " X") + "\r\nContent-Type: " + type + "\r\nContent-Length: " + len + "\r\nCache-Control: no-cache\r\n\r\n").getBytes()); o.flush();
  }
  void file(OutputStream out, String path) throws IOException {
    if (path.equals("/")) path = "/index.html";
    byte[] b = null;
    if (!path.contains("..") && path.matches("/[A-Za-z0-9_./-]+")) try { InputStream f = files.open(path.substring(1)); try { ByteArrayOutputStream t = new ByteArrayOutputStream(); byte[] buf = new byte[1 << 15]; int n; while ((n = f.read(buf)) > 0) t.write(buf, 0, n); b = t.toByteArray(); } finally { f.close(); } } catch (IOException e) { }
    if (b == null) { head(out, 404, "text/plain", 0); return; }
    head(out, 200, type(path), b.length); out.write(b); out.flush();
  }
  static String type(String p) {
    return p.endsWith(".html") ? "text/html; charset=utf-8" : p.endsWith(".js") ? "text/javascript; charset=utf-8" : p.endsWith(".css") ? "text/css; charset=utf-8" : p.endsWith(".webp") ? "image/webp" : p.endsWith(".mp3") ? "audio/mpeg" : p.endsWith(".woff2") ? "font/woff2" : p.endsWith(".glb") ? "model/gltf-binary" : "application/octet-stream";
  }

  // ---------- WebSocket
  void socket(Socket s, InputStream in, final OutputStream out, String key, String query) throws Exception {
    byte[] d = MessageDigest.getInstance("SHA-1").digest((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes());
    out.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + b64(d) + "\r\n\r\n").getBytes()); out.flush();
    boolean host = query.contains("host=1") && s.getInetAddress().isLoopbackAddress();
    final Client c;
    synchronized (room) {
      if (host) { for (Client o : room.values()) o.close(); room.clear(); } // ruang baru
      else if (room.isEmpty() || room.size() >= MAX_PLAYERS) { out.write(frame(1, "0|{\"t\":\"full\"}".getBytes())); out.flush(); return; }
      c = new Client(nextId++, host, s); room.put(c.id, c);
    }
    s.setSoTimeout(0);
    run(new Job() { public void go() throws Exception { try { while (true) { byte[] b = c.out.take(); if (b.length == 0) return; out.write(b); if (c.out.isEmpty()) out.flush(); } } finally { c.close(); } } });
    c.send("0|{\"t\":\"hi\",\"id\":" + c.id + ",\"host\":" + host + "}"); others(c, "0|{\"t\":\"join\",\"id\":" + c.id + "}");
    try { read(c, in); } finally {
      boolean was; synchronized (room) { was = room.get(c.id) == c; if (was) room.remove(c.id); }
      if (was) others(c, "0|{\"t\":\"left\",\"id\":" + c.id + ",\"host\":" + host + "}");
      if (was && host) synchronized (room) { room.clear(); }
      c.out.offer(new byte[0]); c.close();
    }
  }
  static String b64(byte[] d) { // java.util.Base64 tidak ada di android.jar yang dipakai membangun
    String t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; StringBuilder r = new StringBuilder();
    for (int i = 0; i < d.length; i += 3) { int v = (d[i] & 255) << 16 | (i + 1 < d.length ? (d[i + 1] & 255) << 8 : 0) | (i + 2 < d.length ? d[i + 2] & 255 : 0);
      r.append(t.charAt(v >> 18)).append(t.charAt(v >> 12 & 63)).append(i + 1 < d.length ? t.charAt(v >> 6 & 63) : '=').append(i + 2 < d.length ? t.charAt(v & 63) : '='); }
    return r.toString();
  }
  void others(Client from, String m) { List<Client> l; synchronized (room) { l = new ArrayList<Client>(room.values()); } for (Client o : l) if (o != from) o.send(m); }
  void read(Client c, InputStream raw) throws IOException {
    DataInputStream in = new DataInputStream(raw); ByteArrayOutputStream msg = new ByteArrayOutputStream();
    while (true) {
      int a = in.readUnsignedByte(), b = in.readUnsignedByte(), op = a & 15; long n = b & 127;
      if (n == 126) n = in.readUnsignedShort(); else if (n == 127) n = in.readLong();
      if ((b & 128) == 0 || n < 0 || n + msg.size() > MAX_MSG) return; // klien wajib memakai topeng
      byte[] k = new byte[4], p = new byte[(int) n]; in.readFully(k); in.readFully(p);
      for (int i = 0; i < p.length; i++) p[i] ^= k[i & 3];
      if (op == 8) return;
      if (op == 9) { c.out.offer(frame(10, p)); continue; }
      if (op > 2) continue;
      msg.write(p);
      if ((a & 128) != 0) { others(c, c.id + "|" + new String(msg.toByteArray(), StandardCharsets.UTF_8)); msg.reset(); }
    }
  }
  static byte[] frame(int op, byte[] d) {
    int n = d.length, h = n < 126 ? 2 : n < 65536 ? 4 : 10; byte[] r = new byte[h + n]; r[0] = (byte) (128 | op);
    if (h == 2) r[1] = (byte) n; else if (h == 4) { r[1] = 126; r[2] = (byte) (n >> 8); r[3] = (byte) n; } else { r[1] = 127; for (int i = 0; i < 4; i++) r[6 + i] = (byte) (n >> (24 - 8 * i)); }
    System.arraycopy(d, 0, r, h, n); return r;
  }

  // ---------- menemukan tuan rumah di WiFi yang sama
  static List<InterfaceAddress> nets() {
    List<InterfaceAddress> r = new ArrayList<InterfaceAddress>();
    try { for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) if (n.isUp() && !n.isLoopback() && !n.getName().startsWith("rmnet") && !n.getName().startsWith("ccmni") && !n.getName().startsWith("tun")) for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getAddress() instanceof Inet4Address) r.add(a); } catch (SocketException e) { }
    return r;
  }
  void beacon() throws IOException {
    DatagramSocket u = new DatagramSocket(null); u.setReuseAddress(true); u.bind(new InetSocketAddress(PORT + 1)); byte[] b = new byte[64];
    while (true) { DatagramPacket p = new DatagramPacket(b, b.length); u.receive(p); boolean open; synchronized (room) { open = !room.isEmpty() && room.size() < MAX_PLAYERS; } if (open && new String(b, 0, p.getLength()).equals("HUKUM5?")) u.send(new DatagramPacket(YES, YES.length, p.getSocketAddress())); }
  }
  String lan(boolean scan) {
    Set<String> me = new LinkedHashSet<String>(), hosts = new LinkedHashSet<String>(); List<InterfaceAddress> nets = nets();
    for (InterfaceAddress a : nets) me.add(a.getAddress().getHostAddress());
    if (scan) try { DatagramSocket u = new DatagramSocket(); try { u.setBroadcast(true); u.setSoTimeout(250);
        for (InterfaceAddress a : nets) { Set<InetAddress> to = new LinkedHashSet<InetAddress>(); if (a.getBroadcast() != null) to.add(a.getBroadcast()); byte[] g = a.getAddress().getAddress(); g[3] = 1; to.add(InetAddress.getByAddress(g)); // alamat .1 = pemilik hotspot
          for (InetAddress t : to) try { u.send(new DatagramPacket(ASK, ASK.length, t, PORT + 1)); } catch (IOException e) { } }
        long end = System.currentTimeMillis() + 700; byte[] b = new byte[64];
        while (System.currentTimeMillis() < end) try { DatagramPacket p = new DatagramPacket(b, b.length); u.receive(p); String h = p.getAddress().getHostAddress(); if (new String(b, 0, p.getLength()).equals("HUKUM5!") && !me.contains(h)) hosts.add(h); } catch (SocketTimeoutException e) { }
      } finally { u.close(); } } catch (IOException e) { }
    return "{\"ips\":" + json(me) + ",\"hosts\":" + json(hosts) + "}";
  }
  static String json(Collection<String> c) { StringBuilder b = new StringBuilder("["); for (String s : c) b.append(b.length() > 1 ? "," : "").append('"').append(s).append('"'); return b.append("]").toString(); }

  public static void main(final String[] a) throws Exception {
    new Server(new Files() { public InputStream open(String p) throws IOException { return new FileInputStream(new File(a[0], p)); } }).start();
    System.out.println("http://127.0.0.1:" + PORT); Thread.sleep(Long.MAX_VALUE);
  }
}
