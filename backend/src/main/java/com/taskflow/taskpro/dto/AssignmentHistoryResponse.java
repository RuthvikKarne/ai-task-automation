package com.taskflow.taskpro.dto;

import com.taskflow.taskpro.model.AssignmentHistory;
import java.time.LocalDateTime;

public record AssignmentHistoryResponse(Long id, Long taskId, String taskTitle, Long userId, String username,
                                        String decision, String actor, String reason, LocalDateTime createdAt) {
    public static AssignmentHistoryResponse from(AssignmentHistory history) {
        return new AssignmentHistoryResponse(history.getId(), history.getTaskId(), history.getTaskTitle(),
                history.getUserId(), history.getUsername(), history.getDecision(), history.getActor(),
                history.getReason(), history.getCreatedAt());
    }
}
