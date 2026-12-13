package com.taskflow.taskpro.controller;

import com.taskflow.taskpro.dto.LoginRequest;
import com.taskflow.taskpro.dto.SignupRequest;
import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.repository.UserRepository;
import com.taskflow.taskpro.security.JwtUtil;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController
@RequestMapping("/auth")
public class AuthController {
    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;
    private final String managerInviteToken;

    public AuthController(UserRepository userRepository, JwtUtil jwtUtil, PasswordEncoder passwordEncoder,
                          @Value("${security.manager-invite-token:}") String managerInviteToken) {
        this.userRepository = userRepository;
        this.jwtUtil = jwtUtil;
        this.passwordEncoder = passwordEncoder;
        this.managerInviteToken = managerInviteToken;
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@Valid @RequestBody SignupRequest request) {
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be no more than 72 UTF-8 bytes"));
        }
        String role = "TEAM_MEMBER";
        if (request.managerInviteToken() != null && !request.managerInviteToken().isBlank()) {
            boolean validInvite = !managerInviteToken.isBlank() && MessageDigest.isEqual(
                    managerInviteToken.getBytes(StandardCharsets.UTF_8),
                    request.managerInviteToken().getBytes(StandardCharsets.UTF_8));
            if (!validInvite) {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid manager invitation"));
            }
            role = "TEAM_LEAD";
        }
        String username = request.username().trim();
        if (userRepository.findByUsername(username).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Username already exists"));
        }

        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(role);
        user.setSkills(request.skills());
        user.setFullName(request.fullName());
        user.setDesignation(request.designation());
        try {
            userRepository.save(user);
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Username already exists"));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "User registered successfully"));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid username or password"));
        }
        return userRepository.findByUsername(request.username().trim())
                .filter(user -> passwordEncoder.matches(request.password(), user.getPassword()))
                .<ResponseEntity<?>>map(user -> ResponseEntity.ok(jwtUtil.generateToken(user.getUsername(), user.getRole())))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("error", "Invalid username or password")));
    }
}
