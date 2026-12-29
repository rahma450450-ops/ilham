package com.ilham.mahjongadmin;

import java.security.KeyFactory;
import java.security.Signature;
import java.security.spec.PKCS8EncodedKeySpec;

/** Menandatangani kode koin dengan kunci privat. */
public final class Signer {
    public static byte[] sign(byte[] privateKey, String message) throws Exception {
        Signature s = Signature.getInstance("SHA256withECDSA");
        s.initSign(KeyFactory.getInstance("EC").generatePrivate(new PKCS8EncodedKeySpec(privateKey)));
        s.update(message.getBytes("UTF-8"));
        return s.sign();
    }
}
