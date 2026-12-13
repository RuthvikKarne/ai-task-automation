package com.taskflow.taskpro.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "users") // ✅ FIX: avoid reserved keyword "user"
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false)
    @JsonIgnore
    private String password;

    @Column(nullable = false)
    private String role;

    @Column(length = 1000)
    private String skills;

    private int currentTasks = 0;

    @Column(nullable = false)
    private int weeklyCapacityHours = 40;

    private String fullName;

    private String designation;

    private boolean highDensityMode = true;

    private boolean emailNotifications = true;

    // 🔹 Constructors
    public User() {}

    public User(String username, String password, String role, String skills) {
        this.username = username;
        this.password = password;
        this.role = role;
        this.skills = skills;
        this.currentTasks = 0;
    }

    // 🔹 Getters & Setters

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getSkills() {
        return skills;
    }

    public void setSkills(String skills) {
        this.skills = skills;
    }

    public int getCurrentTasks() {
        return currentTasks;
    }

    public void setCurrentTasks(int currentTasks) {
        this.currentTasks = currentTasks;
    }

    public int getWeeklyCapacityHours() { return weeklyCapacityHours; }

    public void setWeeklyCapacityHours(int weeklyCapacityHours) { this.weeklyCapacityHours = weeklyCapacityHours; }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }

    public boolean isHighDensityMode() {
        return highDensityMode;
    }

    public void setHighDensityMode(boolean highDensityMode) {
        this.highDensityMode = highDensityMode;
    }

    public boolean isEmailNotifications() {
        return emailNotifications;
    }

    public void setEmailNotifications(boolean emailNotifications) {
        this.emailNotifications = emailNotifications;
    }
}
