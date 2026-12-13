package com.taskflow.taskpro.dto;

import com.taskflow.taskpro.model.Task;

public record TaskResponse(Long id, String title, String assignedUser, String status, String reason) {
    public static TaskResponse from(Task task, String reason) {
        return new TaskResponse(task.getId(), task.getTitle(),
                task.getAssignedUser() == null ? null : task.getAssignedUser().getUsername(),
                task.getStatus(), reason);
    }
}
