package com.taskflow.taskpro.dto;

public class TaskStatsDTO {
    private long active;
    private long completed;
    private long overdue;
    private long total;
    private int completionRate;

    public TaskStatsDTO(long active, long completed, long overdue, long total, int completionRate) {
        this.active = active;
        this.completed = completed;
        this.overdue = overdue;
        this.total = total;
        this.completionRate = completionRate;
    }

    public long getActive() { return active; }
    public long getCompleted() { return completed; }
    public long getOverdue() { return overdue; }
    public long getTotal() { return total; }
    public int getCompletionRate() { return completionRate; }
}
