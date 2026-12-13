package com.taskflow.taskpro.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record TaskAssignmentRequest(@NotNull Long userId,
                                    @Pattern(regexp = "APPROVED|OVERRIDDEN") String decision,
                                    @Size(max = 1000) String reason) {}
