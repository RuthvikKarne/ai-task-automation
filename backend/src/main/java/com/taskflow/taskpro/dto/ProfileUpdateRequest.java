package com.taskflow.taskpro.dto;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;

public record ProfileUpdateRequest(
        @Size(max = 120) String fullName,
        @Size(max = 120) String designation,
        @Size(max = 1000) String skills,
        @Min(1) @Max(80) int weeklyCapacityHours,
        boolean highDensityMode,
        boolean emailNotifications
) {}
