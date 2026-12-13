package com.taskflow.taskpro.controller;

import com.taskflow.taskpro.dto.LoginRequest;
import com.taskflow.taskpro.dto.SignupRequest;
import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.repository.UserRepository;
import com.taskflow.taskpro.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {
    @Mock UserRepository userRepository;
    @Mock JwtUtil jwtUtil;
    @Mock PasswordEncoder passwordEncoder;

    private AuthController controller;

    @BeforeEach
    void setUp() {
        controller = new AuthController(userRepository, jwtUtil, passwordEncoder, "manager-invite-token");
    }

    @Test
    void signupAlwaysAssignsMemberRoleAndStoresOnlyEncodedPassword() {
        when(userRepository.findByUsername("alice")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("valid-password")).thenReturn("bcrypt-hash");

        var response = controller.signup(new SignupRequest("alice", "valid-password", "Java", "Alice", "Engineer", null));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        assertEquals("TEAM_MEMBER", saved.getValue().getRole());
        assertEquals("bcrypt-hash", saved.getValue().getPassword());
        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertFalse(response.getBody().toString().contains("password"));
    }

    @Test
    void duplicateSignupReturnsConflictWithoutSaving() {
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(new User()));

        var response = controller.signup(new SignupRequest("alice", "valid-password", null, null, null, null));

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    void signupRaceOnUniqueConstraintReturnsConflict() {
        when(userRepository.findByUsername("alice")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("valid-password")).thenReturn("bcrypt-hash");
        when(userRepository.save(any(User.class))).thenThrow(new DataIntegrityViolationException("duplicate"));

        var response = controller.signup(new SignupRequest("alice", "valid-password", null, null, null, null));

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        assertFalse(response.getBody().toString().contains("duplicate"));
    }

    @Test
    void managerRoleRequiresConfiguredInvitationToken() {
        when(userRepository.findByUsername("alice")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("valid-password")).thenReturn("bcrypt-hash");

        controller.signup(new SignupRequest("alice", "valid-password", null, null, null, "manager-invite-token"));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        assertEquals("TEAM_LEAD", saved.getValue().getRole());
    }

    @Test
    void loginUsesSameGenericErrorForUnknownUserAndWrongPassword() {
        when(userRepository.findByUsername("missing")).thenReturn(Optional.empty());
        var missing = controller.login(new LoginRequest("missing", "wrong-password"));

        User user = new User("alice", "bcrypt-hash", "TEAM_MEMBER", null);
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-password", "bcrypt-hash")).thenReturn(false);
        var wrongPassword = controller.login(new LoginRequest("alice", "wrong-password"));

        assertEquals(HttpStatus.UNAUTHORIZED, missing.getStatusCode());
        assertEquals(missing.getBody(), wrongPassword.getBody());
    }

    @Test
    void successfulLoginReturnsToken() {
        User user = new User("alice", "bcrypt-hash", "TEAM_MEMBER", null);
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("valid-password", "bcrypt-hash")).thenReturn(true);
        when(jwtUtil.generateToken("alice", "TEAM_MEMBER")).thenReturn("signed-token");

        var response = controller.login(new LoginRequest("alice", "valid-password"));

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("signed-token", response.getBody());
    }
}
