package com.taskflow.taskpro.dto;

import jakarta.validation.constraints.NotNull;

public record TaskAssignmentRequest(@NotNull Long userId) {}
