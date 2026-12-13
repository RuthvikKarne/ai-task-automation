package com.taskflow.taskpro.service;

import com.taskflow.taskpro.dto.AssignmentCandidate;
import com.taskflow.taskpro.dto.AssignmentRecommendationResult;
import com.taskflow.taskpro.dto.RecommendationFeedbackRequest;
import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {
    @Mock TaskRepository taskRepository;
    @Mock UserRepository userRepository;
    @Mock AssignmentRecommendationService recommendationService;
    @Mock ActivityRepository activityRepository;
    @Mock AssignmentHistoryRepository historyRepository;

    TaskService service;
    Task task;
    User user;

    @BeforeEach
    void setUp() {
        service = new TaskService(taskRepository, userRepository, recommendationService, activityRepository, historyRepository);
        task = new Task();
        task.setTitle("Implement endpoint");
        task.setRequiredSkills("Java");
        ReflectionTestUtils.setField(task, "id", 10L);
        user = new User("member", "hash", "TEAM_MEMBER", "Java");
        ReflectionTestUtils.setField(user, "id", 20L);
        lenient().when(recommendationService.recommend(task)).thenReturn(new AssignmentRecommendationResult(
                List.of(new AssignmentCandidate(20L, "member", List.of("java"), List.of(), 0, 0, 40, 100, 0, List.of())),
                List.of(), 5, "deterministic-exact-skill"));
    }

    @Test
    void recordsManagerOverrideWithReasonOnlyForEligibleCandidate() {
        when(taskRepository.findLockedById(10L)).thenReturn(Optional.of(task));
        when(userRepository.findLockedById(20L)).thenReturn(Optional.of(user));
        when(taskRepository.countActiveTasksForUser(20L)).thenReturn(0L);
        when(taskRepository.save(task)).thenReturn(task);

        service.assignTask(10L, 20L, "OVERRIDDEN", "Chosen for current service ownership");

        verify(historyRepository).save(argThat(history -> history.getDecision().equals("OVERRIDDEN")
                && history.getReason().equals("Chosen for current service ownership") && history.getTaskId().equals(10L)));
    }

    @Test
    void rejectsFeedbackForCandidateWhoIsNotCurrentlyEligible() {
        when(taskRepository.findById(10L)).thenReturn(Optional.of(task));
        when(recommendationService.recommend(task)).thenReturn(new AssignmentRecommendationResult(List.of(), List.of(), 5,
                "deterministic-exact-skill"));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.rejectRecommendation(10L, new RecommendationFeedbackRequest(20L, "Capacity changed")));

        assertEquals(409, error.getStatusCode().value());
        verify(historyRepository, never()).save(any());
    }

    @Test
    void preventsCompletionBeforePrerequisiteIsComplete() {
        Task prerequisite = new Task();
        prerequisite.setStatus("ACTIVE");
        task.setAssignedUser(user);
        task.setDependencies(java.util.Set.of(prerequisite));
        when(taskRepository.findLockedById(10L)).thenReturn(Optional.of(task));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.completeTask(10L, "member"));

        assertEquals(409, error.getStatusCode().value());
        verify(taskRepository, never()).save(any());
    }
}
