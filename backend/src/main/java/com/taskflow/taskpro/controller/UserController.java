package com.taskflow.taskpro.controller;

import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserController(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // DTO for profile updates to avoid entity conflicts
    public static class ProfileUpdateDTO {
        public String fullName;
        public String designation;
        public boolean highDensityMode;
        public boolean emailNotifications;
    }

    @GetMapping("/me")
    public ResponseEntity<?> getMe() {
        try {
            String username = SecurityContextHolder.getContext().getAuthentication().getName();
            return userRepository.findByUsername(username)
                    .<ResponseEntity<?>>map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.status(404).body("User not found in system"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Auth session error: " + e.getMessage());
        }
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody ProfileUpdateDTO data) {
        try {
            String username = SecurityContextHolder.getContext().getAuthentication().getName();
            return userRepository.findByUsername(username)
                    .<ResponseEntity<?>>map(user -> {
                        user.setFullName(data.fullName);
                        user.setDesignation(data.designation);
                        user.setHighDensityMode(data.highDensityMode);
                        user.setEmailNotifications(data.emailNotifications);
                        userRepository.save(user);
                        return ResponseEntity.ok("Profile updated successfully");
                    })
                    .orElseGet(() -> ResponseEntity.status(404).body("Operator not found"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Profile update failure: " + e.getMessage());
        }
    }

    @PutMapping("/password")
    public ResponseEntity<?> updatePassword(@RequestBody Map<String, String> keys) {
        try {
            String username = SecurityContextHolder.getContext().getAuthentication().getName();
            String currentKey = keys.get("currentKey");
            String newKey = keys.get("newKey");

            return userRepository.findByUsername(username)
                    .<ResponseEntity<?>>map(user -> {
                        if (!passwordEncoder.matches(currentKey, user.getPassword())) {
                            return ResponseEntity.status(401).body("Invalid current security key");
                        }
                        user.setPassword(passwordEncoder.encode(newKey));
                        userRepository.save(user);
                        return ResponseEntity.ok("Security key updated successfully");
                    })
                    .orElseGet(() -> ResponseEntity.status(404).body("Operator not found"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Security update failure: " + e.getMessage());
        }
    }
}
