package com.taskflow.taskpro.dto;

import java.util.List;

public record AssignmentCandidate(
        Long userId,
        String username,
        List<String> matchedSkills,
        List<String> missingSkills,
        int activeTaskCount,
        double activeEffortHours,
        double availableEffortHours,
        int skillMatchScore,
        double semanticScore,
        List<String> reasons
) {}
