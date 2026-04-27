package com.taskflow.taskpro.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class Activity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String actor;
    private String action;
    private String subject;
    private String icon; // Icon identifier for UI
    private LocalDateTime timestamp;

    public Activity() {}

    public Activity(String actor, String action, String subject, String icon) {
        this.actor = actor;
        this.action = action;
        this.subject = subject;
        this.icon = icon;
        this.timestamp = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getId() { return id; }
    public String getActor() { return actor; }
    public String getAction() { return action; }
    public String getSubject() { return subject; }
    public String getIcon() { return icon; }
    public LocalDateTime getTimestamp() { return timestamp; }
}
