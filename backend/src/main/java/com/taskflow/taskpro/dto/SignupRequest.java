package com.taskflow.taskpro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignupRequest(
        @NotBlank @Size(min = 3, max = 50) String username,
        @NotBlank @Size(min = 8, max = 72) String password,
        @Size(max = 1000) String skills,
        @Size(max = 120) String fullName,
        @Size(max = 120) String designation,
        @Size(max = 256) String managerInviteToken
) {}
