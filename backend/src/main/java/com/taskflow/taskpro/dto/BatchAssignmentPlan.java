package com.taskflow.taskpro.dto;

import java.util.List;

public record BatchAssignmentPlan(List<PlannedAssignment> assignments, List<Long> unassignedTaskIds, String optimizer) {
    public record PlannedAssignment(Long taskId, String taskTitle, Long userId, String username, int estimatedHours, double score) {}
}
