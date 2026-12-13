package com.taskflow.taskpro.controller;

import com.taskflow.taskpro.dto.PasswordUpdateRequest;
import com.taskflow.taskpro.dto.ProfileUpdateRequest;
import com.taskflow.taskpro.dto.UserResponse;
import com.taskflow.taskpro.dto.AvailabilityDayRequest;
import com.taskflow.taskpro.dto.AvailabilityDayResponse;
import com.taskflow.taskpro.dto.AvailabilityUpdateRequest;
import com.taskflow.taskpro.model.EmployeeAvailability;
import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.repository.EmployeeAvailabilityRepository;
import com.taskflow.taskpro.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmployeeAvailabilityRepository availabilityRepository;
    private final Clock clock;

    public UserController(UserRepository userRepository, PasswordEncoder passwordEncoder,
                          EmployeeAvailabilityRepository availabilityRepository, Clock clock) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.availabilityRepository = availabilityRepository;
        this.clock = clock;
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

    @GetMapping("/availability")
    public List<AvailabilityDayResponse> getAvailability() {
        Long userId = currentUser().getId();
        LocalDate today = LocalDate.now(clock);
        return availabilityRepository.findByUser_IdAndDateBetweenOrderByDateAsc(userId, today, today.plusDays(89))
                .stream().map(AvailabilityDayResponse::from).toList();
    }

    @PutMapping("/availability")
    @Transactional
    public List<AvailabilityDayResponse> updateAvailability(@Valid @RequestBody AvailabilityUpdateRequest request) {
        User user = currentUser();
        LocalDate today = LocalDate.now(clock);
        Set<LocalDate> seenDates = new HashSet<>();
        for (AvailabilityDayRequest day : request.days()) {
            DayOfWeek weekday = day.date().getDayOfWeek();
            if (day.date().isBefore(today) || day.date().isAfter(today.plusDays(89))
                    || weekday == DayOfWeek.SATURDAY || weekday == DayOfWeek.SUNDAY) {
                throw new org.springframework.web.server.ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Availability overrides must be weekdays within the next 90 days");
            }
            if (!seenDates.add(day.date())) {
                throw new org.springframework.web.server.ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Availability dates must be unique");
            }
            EmployeeAvailability availability = availabilityRepository.findByUser_IdAndDate(user.getId(), day.date())
                    .orElseGet(() -> new EmployeeAvailability(user, day.date(), day.availableHours()));
            availability.setAvailableHours(day.availableHours());
            availabilityRepository.save(availability);
        }
        return getAvailability();
    }

    @DeleteMapping("/availability/{date}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clearAvailability(@PathVariable LocalDate date) {
        User user = currentUser();
        availabilityRepository.deleteByUser_IdAndDate(user.getId(), date);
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

    private User currentUser() {
        return userRepository.findByUsername(currentUsername())
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }
}
