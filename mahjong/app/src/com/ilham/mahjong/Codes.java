package com.ilham.mahjong;

import java.security.KeyFactory;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;

/** Memeriksa tanda tangan kode koin dengan kunci publik. */
public final class Codes {
    public static boolean verify(byte[] publicKey, String message, byte[] signature) {
        try {
            Signature s = Signature.getInstance("SHA256withECDSA");
            s.initVerify(KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(publicKey)));
            s.update(message.getBytes("UTF-8"));
            return s.verify(signature);
        } catch (Exception e) {
            return false;
        }
    }
}
