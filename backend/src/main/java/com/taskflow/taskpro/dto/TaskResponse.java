package com.taskflow.taskpro.dto;

public class TaskResponse {

    private Long id;
    private String title;
    private String assignedUser;
    private int confidence;
    private String reason;

    public TaskResponse(Long id, String title, String assignedUser, int confidence, String reason) {
        this.id = id;
        this.title = title;
        this.assignedUser = assignedUser;
        this.confidence = confidence;
        this.reason = reason;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getAssignedUser() { return assignedUser; }
    public int getConfidence() { return confidence; }
    public String getReason() { return reason; }
}