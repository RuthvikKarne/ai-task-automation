package com.taskflow.taskpro.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record AvailabilityDayRequest(@NotNull LocalDate date, @Min(0) @Max(24) int availableHours) {}
