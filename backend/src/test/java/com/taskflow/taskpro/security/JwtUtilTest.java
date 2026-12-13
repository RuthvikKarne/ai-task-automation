package com.taskflow.taskpro.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtUtilTest {
    @Test
    void rejectsMissingOrShortSigningSecret() {
        assertThrows(IllegalStateException.class, () -> new JwtUtil("", 60_000));
        assertThrows(IllegalStateException.class, () -> new JwtUtil("too-short", 60_000));
    }

    @Test
    void signsAndValidatesJwtWithConfiguredExpiry() {
        JwtUtil jwtUtil = new JwtUtil("test-only-signing-secret-with-at-least-32-bytes", 60_000);
        String token = jwtUtil.generateToken("alice", "TEAM_MEMBER");

        assertTrue(jwtUtil.validateToken(token));
        assertEquals("alice", jwtUtil.extractUsername(token));
        assertEquals("TEAM_MEMBER", jwtUtil.extractRole(token));
        assertFalse(jwtUtil.validateToken(token + "corrupt"));
    }
}
