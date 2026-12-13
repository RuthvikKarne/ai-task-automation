package com.taskflow.taskpro.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskflow.taskpro.dto.AssignmentCandidate;
import com.taskflow.taskpro.dto.AssignmentRecommendationResult;
import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.repository.TaskRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class BatchAssignmentPlanningServiceTest {
    @Test
    void deterministicFallbackRespectsCombinedCapacityAndReturnsApprovalSuggestions() {
        TaskRepository tasks = mock(TaskRepository.class);
        AssignmentRecommendationService recommendations = mock(AssignmentRecommendationService.class);
        Task first = task(1L, "First", 5);
        Task second = task(2L, "Second", 5);
        when(tasks.findUnassignedActive(any(Pageable.class))).thenReturn(List.of(first, second));
        AssignmentCandidate candidate = new AssignmentCandidate(7L, "member", List.of("java"), List.of(),
                0, 0.0, 8.0, 100, 0.0, List.of());
        AssignmentRecommendationResult result = new AssignmentRecommendationResult(List.of(candidate), List.of(), 5,
                "deterministic-exact-skill");
        when(recommendations.recommend(any(Task.class))).thenReturn(result);
        BatchAssignmentPlanningService service = new BatchAssignmentPlanningService(tasks, recommendations,
                new ObjectMapper(), "", 5);

        var plan = service.plan();

        assertEquals("deterministic-greedy-fallback", plan.optimizer());
        assertEquals(1, plan.assignments().size());
        assertEquals(1L, plan.assignments().getFirst().taskId());
        assertEquals(List.of(2L), plan.unassignedTaskIds());
        verify(tasks).findUnassignedActive(any(Pageable.class));
    }

    private Task task(long id, String title, int hours) {
        Task task = new Task();
        ReflectionTestUtils.setField(task, "id", id);
        task.setTitle(title);
        task.setEstimatedHours(hours);
        return task;
    }
}
