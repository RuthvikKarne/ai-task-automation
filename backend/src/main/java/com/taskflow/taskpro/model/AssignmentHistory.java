package com.taskflow.taskpro.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "assignment_history", indexes = @Index(name = "idx_assignment_history_task_created", columnList = "task_id, created_at"))
public class AssignmentHistory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "task_id", nullable = false)
    private Long taskId;

    @Column(name = "task_title", nullable = false, length = 255)
    private String taskTitle;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false)
    private String username;

    @Column(nullable = false, length = 24)
    private String decision;

    @Column(nullable = false)
    private String actor;

    @Column(length = 1000)
    private String reason;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    protected AssignmentHistory() {}

    public AssignmentHistory(Long taskId, String taskTitle, Long userId, String username,
                             String decision, String actor, String reason, LocalDateTime createdAt) {
        this.taskId = taskId;
        this.taskTitle = taskTitle;
        this.userId = userId;
        this.username = username;
        this.decision = decision;
        this.actor = actor;
        this.reason = reason;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public Long getTaskId() { return taskId; }
    public String getTaskTitle() { return taskTitle; }
    public Long getUserId() { return userId; }
    public String getUsername() { return username; }
    public String getDecision() { return decision; }
    public String getActor() { return actor; }
    public String getReason() { return reason; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
