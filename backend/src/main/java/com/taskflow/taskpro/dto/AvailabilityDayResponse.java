package com.taskflow.taskpro.dto;

import com.taskflow.taskpro.model.EmployeeAvailability;
import java.time.LocalDate;

public record AvailabilityDayResponse(LocalDate date, int availableHours) {
    public static AvailabilityDayResponse from(EmployeeAvailability item) {
        return new AvailabilityDayResponse(item.getDate(), item.getAvailableHours());
    }
}
