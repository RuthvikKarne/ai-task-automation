package com.taskflow.taskpro.dto;

import java.util.List;

public record AssignmentRecommendationResult(
        List<AssignmentCandidate> recommendations,
        List<ExcludedCandidate> excluded,
        int maxActiveTasksPerEmployee,
        String rankingMode
) {}
