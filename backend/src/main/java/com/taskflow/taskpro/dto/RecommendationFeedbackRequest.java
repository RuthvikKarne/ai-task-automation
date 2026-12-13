package com.taskflow.taskpro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RecommendationFeedbackRequest(@NotNull Long userId, @NotBlank @Size(max = 1000) String reason) {}
