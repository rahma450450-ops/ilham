import id.skyball.game.LanNet;
import java.io.DataOutputStream;
import java.net.Socket;
import java.net.DatagramSocket;
import java.util.List;
/** Desktop check of the room code over loopback: run android/test/run.sh */
public class LanTest {
    static int bad = 0;
    static class E implements LanNet.Env { public List<Object> wifi() { return null; } public void bind(Object n, Socket s) { } public void bind(Object n, DatagramSocket s) { } public String gateway() { return "127.0.0.1"; } }
    static void ok(boolean b, String w) { System.out.println((b ? "ok   " : "FAIL ") + w); if (!b) bad++; }
    interface Until { boolean is(String all); }
    static String wait(LanNet n, String need, int ms) throws Exception { StringBuilder b = new StringBuilder(); long t = System.currentTimeMillis() + ms; while (System.currentTimeMillis() < t) { b.append(n.poll()); if (b.indexOf(need) >= 0) break; Thread.sleep(5); } return b.toString(); }
    public static void main(String[] a) throws Exception {
        LanNet h = new LanNet(new E()), g = new LanNet(new E()), g2 = new LanNet(new E());
        ok(h.start("Bu\"di").equals("ok"), "host starts"); h.info("{\"n\":1,\"m\":6}"); ok(!g2.start("x").equals("ok"), "second room on one phone refused");
        g.scan(true); String f = "[]"; for (int i = 0; i < 100 && f.equals("[]"); i++) { Thread.sleep(20); f = g.found(); } System.out.println("     " + f); ok(f.contains("\"name\":\"Bu\\\"di\"") && f.contains("{\\\"n\\\":1"), "room found by itself"); g.scan(false);
        g.join("127.0.0.1"); ok(wait(g, "[\"o\",0", 2000).contains("[\"o\",0"), "guest connected"); ok(wait(h, "[\"o\",1", 2000).contains("[\"o\",1"), "host sees guest 1");
        g2.join("127.0.0.1"); wait(g2, "[\"o\"", 2000); ok(wait(h, "[\"o\",2", 2000).contains("[\"o\",2"), "host sees guest 2");
        String odd = "{\"nick\":\"\u00c9mo\ud83c\udfd0\\\"\n\u2028\"}"; g.send(0, odd); String r = wait(h, "[\"m\",1", 2000); System.out.println("     " + r); ok(r.contains("\\ud83c\\udfd0") && r.contains("\\u000a\\u2028"), "unusual text survives");
        h.send(2, "only two"); h.send(0, "all"); String r1 = wait(g, "all", 2000), r2 = wait(g2, "all", 2000); ok(!r1.contains("only two") && r2.contains("only two"), "message to one guest only");
        StringBuilder big = new StringBuilder("F"); for (int i = 0; i < 2300; i++) big.append('a'); String F = big.toString(); long t0 = System.nanoTime(); int got = 0; long worst = 0;
        for (int i = 0; i < 120; i++) { long t = System.nanoTime(); h.send(0, F); String p; while ((p = g.poll()).isEmpty() && System.nanoTime() - t < 100000000L) Thread.yield(); if (!p.isEmpty()) got++; worst = Math.max(worst, System.nanoTime() - t); Thread.sleep(3); } ok(got == 120, "120 pose frames, slowest " + worst / 1000 + " us");
        for (int i = 0; i < 3000; i++) { h.send(0, F); if (i % 50 == 0) Thread.sleep(1); } h.send(0, "after"); String s = wait(g2, "after", 3000); int n = s.split("\\[\"m\"").length - 1; ok(s.contains("after") && n <= 92, "sleeping page keeps " + n + " messages, control message kept");
        h.kick(2); ok(wait(h, "[\"c\",2", 2000).contains("[\"c\",2") && wait(g2, "[\"c\",0", 2000).contains("[\"c\",0"), "kick closes both ends");
        Socket x = new Socket("127.0.0.1", LanNet.PORT); x.getOutputStream().write("GET / HTTP/1.1\r\n\r\n".getBytes()); Thread.sleep(200); ok(!h.poll().contains("\"o\""), "stranger ignored"); x.close();
        x = new Socket("127.0.0.1", LanNet.PORT); DataOutputStream d = new DataOutputStream(x.getOutputStream()); d.writeInt(0x534B5931); d.writeInt(500000000); d.flush(); ok(wait(h, "[\"c\"", 2000).contains("[\"c\""), "oversized message cut off"); x.close();
        Thread.sleep(2600); h.poll(); g.send(0, "still"); ok(wait(h, "still", 2000).contains("still"), "quiet connection stays open");
        h.send(0, "bye"); Thread.sleep(150); h.stop(); String e = wait(g, "[\"c\",0", 2000); ok(e.contains("bye") && e.contains("[\"c\",0"), "host leaves: goodbye, then closed");
        g.join("127.0.0.1"); ok(wait(g, "[\"x\"", 6000).contains("tidak ditemukan"), "no room there"); ok(!g.join("abc").equals("ok"), "bad address refused");
        ok(h.start("lagi").equals("ok"), "room can be opened again"); h.stop(); g.stop(); g2.stop(); System.out.println("ips: " + LanNet.ips()); System.out.println(bad == 0 ? "ALL OK" : bad + " FAILED"); System.exit(bad);
    }
}
