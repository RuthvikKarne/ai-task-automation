package com.taskflow.taskpro.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.util.List;

public record TaskCreateRequest(
        @NotBlank @Size(max = 255) String title,
        @Size(max = 4000) String description,
        @Min(1) @Max(5) int priority,
        @NotBlank @Size(max = 500) String requiredSkills,
        @Min(1) @Max(1000) int estimatedHours,
        @Size(max = 10) String dueDate,
        @Size(max = 100) List<@NotNull @Positive Long> dependencyIds
) {}
