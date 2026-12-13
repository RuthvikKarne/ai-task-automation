package com.taskflow.taskpro.dto;

import com.taskflow.taskpro.model.User;

public record UserResponse(
        Long id,
        String username,
        String role,
        String skills,
        int currentTasks,
        int weeklyCapacityHours,
        String fullName,
        String designation,
        boolean highDensityMode,
        boolean emailNotifications
) {
    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getUsername(), user.getRole(), user.getSkills(),
                user.getCurrentTasks(), user.getWeeklyCapacityHours(), user.getFullName(), user.getDesignation(),
                user.isHighDensityMode(), user.isEmailNotifications());
    }
}
