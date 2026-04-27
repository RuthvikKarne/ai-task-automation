package com.taskflow.taskpro.dto;

public class TaskStatsDTO {
    private long active;
    private long completed;
    private long overdue;
    private long total;
    private int automationRate;

    public TaskStatsDTO(long active, long completed, long overdue, long total, int automationRate) {
        this.active = active;
        this.completed = completed;
        this.overdue = overdue;
        this.total = total;
        this.automationRate = automationRate;
    }

    public long getActive() { return active; }
    public long getCompleted() { return completed; }
    public long getOverdue() { return overdue; }
    public long getTotal() { return total; }
    public int getAutomationRate() { return automationRate; }
}
