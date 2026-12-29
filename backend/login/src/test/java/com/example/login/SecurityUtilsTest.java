package com.example.login;

import static org.junit.jupiter.api.Assertions.*;

import com.example.login.security.PasswordHasher;
import com.example.login.security.TokenUtil;
import com.example.login.security.UserAgentParser;
import org.junit.jupiter.api.Test;

class SecurityUtilsTest {

    @Test
    void passwordHashingAndVerificationWorkSafely() {
        String hash1 = PasswordHasher.hash("OmNamahShivaya108");
        String hash2 = PasswordHasher.hash("OmNamahShivaya108");

        assertNotEquals(hash1, hash2, "Unique random salts must produce different hashes");
        assertTrue(hash1.startsWith("pbkdf2$120000$"));
        assertTrue(PasswordHasher.verify("OmNamahShivaya108", hash1));
        assertFalse(PasswordHasher.verify("WrongPassword", hash1));
        assertFalse(PasswordHasher.verify("", hash1));
        assertFalse(PasswordHasher.verify("test", "corrupt"));
    }

    @Test
    void tokensAreUniqueAndHashedDeterministically() {
        String t1 = TokenUtil.generateToken();
        String t2 = TokenUtil.generateToken();
        assertNotEquals(t1, t2);
        assertEquals(64, TokenUtil.sha256(t1).length());
        assertEquals(TokenUtil.sha256(t1), TokenUtil.sha256(t1));
        assertNotEquals(TokenUtil.sha256(t1), TokenUtil.sha256(t2));
    }

    @Test
    void userAgentParserExtractsBrowserAndOs() {
        var winChrome = UserAgentParser.parse(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
        );
        assertEquals("Chrome", winChrome.browser());
        assertEquals("Windows", winChrome.os());

        var androidEdge = UserAgentParser.parse(
            "Mozilla/5.0 (Linux; Android 14) Chrome/130.0.0.0 Edg/130.0.0.0 Mobile Safari/537.36"
        );
        assertEquals("Edge", androidEdge.browser());
        assertEquals("Android", androidEdge.os());

        var macSafari = UserAgentParser.parse(
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15"
        );
        assertEquals("Safari", macSafari.browser());
        assertEquals("macOS", macSafari.os());
    }
}
