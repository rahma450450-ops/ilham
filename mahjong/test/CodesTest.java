import com.ilham.mahjong.Codes;
import com.ilham.mahjongadmin.Signer;
import java.security.*;
import java.security.spec.ECGenParameterSpec;

public class CodesTest {
    public static void main(String[] args) throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("EC");
        g.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair k = g.generateKeyPair();
        String msg = "MJ1|ABCDEF0123|50|abc123";
        byte[] sig = Signer.sign(k.getPrivate().getEncoded(), msg);
        byte[] pub = k.getPublic().getEncoded();
        check(Codes.verify(pub, msg, sig), "kode asli diterima");
        check(!Codes.verify(pub, msg.replace("|50|", "|350|"), sig), "jumlah diubah ditolak");
        check(!Codes.verify(pub, msg.replace("ABCDEF0123", "ABCDEF0124"), sig), "perangkat lain ditolak");
        check(!Codes.verify(g.generateKeyPair().getPublic().getEncoded(), msg, sig), "kunci lain ditolak");
        System.out.println("LULUS kode");
    }
    static void check(boolean ok, String name) { if (!ok) throw new AssertionError(name); }
}
