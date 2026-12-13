package com.taskflow.taskpro.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record AvailabilityUpdateRequest(@NotEmpty @Size(max = 90) List<@NotNull @Valid AvailabilityDayRequest> days) {}
