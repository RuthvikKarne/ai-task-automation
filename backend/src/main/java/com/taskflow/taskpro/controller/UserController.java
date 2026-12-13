package com.taskflow.taskpro.controller;

import com.taskflow.taskpro.dto.PasswordUpdateRequest;
import com.taskflow.taskpro.dto.ProfileUpdateRequest;
import com.taskflow.taskpro.dto.UserResponse;
import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserController(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping("/me")
    public ResponseEntity<?> getMe() {
        return userRepository.findByUsername(currentUsername())
                .<ResponseEntity<?>>map(user -> ResponseEntity.ok(UserResponse.from(user)))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found")));
    }

    @GetMapping("/team")
    @PreAuthorize("hasRole('TEAM_LEAD')")
    public List<UserResponse> getTeam() {
        return userRepository.findAllByRole("TEAM_MEMBER").stream().map(UserResponse::from).toList();
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        return userRepository.findByUsername(currentUsername())
                .<ResponseEntity<?>>map(user -> {
                    user.setFullName(request.fullName());
                    user.setDesignation(request.designation());
                    user.setSkills(request.skills());
                    user.setWeeklyCapacityHours(request.weeklyCapacityHours());
                    user.setHighDensityMode(request.highDensityMode());
                    user.setEmailNotifications(request.emailNotifications());
                    userRepository.save(user);
                    return ResponseEntity.ok(Map.of("message", "Profile updated successfully"));
                })
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found")));
    }

    @PutMapping("/password")
    public ResponseEntity<?> updatePassword(@Valid @RequestBody PasswordUpdateRequest request) {
        if (request.newKey().getBytes(StandardCharsets.UTF_8).length > 72) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be no more than 72 UTF-8 bytes"));
        }
        return userRepository.findByUsername(currentUsername())
                .<ResponseEntity<?>>map(user -> {
                    if (!passwordEncoder.matches(request.currentKey(), user.getPassword())) {
                        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid current password"));
                    }
                    user.setPassword(passwordEncoder.encode(request.newKey()));
                    userRepository.save(user);
                    return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
                })
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found")));
    }

    private String currentUsername() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }
}
