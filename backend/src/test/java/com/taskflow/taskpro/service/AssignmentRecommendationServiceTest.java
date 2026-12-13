package com.taskflow.taskpro.service;

import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.repository.TaskRepository;
import com.taskflow.taskpro.repository.UserRepository;
import com.taskflow.taskpro.repository.EmployeeAvailabilityRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Arrays;
import java.util.List;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AssignmentRecommendationServiceTest {
    @Mock UserRepository userRepository;
    @Mock TaskRepository taskRepository;
    @Mock SemanticRankingClient semanticRankingClient;
    @Mock EmployeeAvailabilityRepository availabilityRepository;

    private AssignmentRecommendationService service;

    @BeforeEach
    void setUp() {
        service = new AssignmentRecommendationService(userRepository, taskRepository, 2,
                Clock.fixed(Instant.parse("2026-12-14T00:00:00Z"), ZoneOffset.UTC), semanticRankingClient, availabilityRepository);
    }

    @Test
    void recommendsOnlyEmployeesCoveringEveryRequiredSkillAndRanksByWorkload() {
        User busy = employee(1L, "busy", "Java, PostgreSQL");
        User free = employee(2L, "free", "Java; PostgreSQL");
        User partial = employee(3L, "partial", "Java");
        when(userRepository.findAll()).thenReturn(List.of(busy, free, partial));
        when(taskRepository.countActiveTasksByUser()).thenReturn(Arrays.asList(
                new Object[]{1L, 1L, 5L}, new Object[]{2L, 0L, 0L}, new Object[]{3L, 0L, 0L}));
        Task task = new Task();
        task.setRequiredSkills("java, postgresql");

        var result = service.recommend(task);

        assertEquals(List.of("free", "busy"), result.recommendations().stream().map(c -> c.username()).toList());
        assertEquals(100, result.recommendations().getFirst().skillMatchScore());
        assertEquals(1, result.excluded().size());
        assertTrue(result.excluded().getFirst().reasons().getFirst().contains("postgresql"));
    }

    @Test
    void excludesEmployeesAtHardCapacityEvenWhenSkillsMatch() {
        User overloaded = employee(8L, "overloaded", "Java");
        when(userRepository.findAll()).thenReturn(List.of(overloaded));
        when(taskRepository.countActiveTasksByUser()).thenReturn(List.<Object[]>of(new Object[]{8L, 2L, 1L}));
        Task task = new Task();
        task.setRequiredSkills("Java");

        var result = service.recommend(task);

        assertTrue(result.recommendations().isEmpty());
        assertTrue(result.excluded().getFirst().reasons().getFirst().contains("capacity"));
    }

    @Test
    void explainsMissingRequirements() {
        User employee = employee(11L, "no-skills-needed", "Java");
        when(userRepository.findAll()).thenReturn(List.of(employee));
        when(taskRepository.countActiveTasksByUser()).thenReturn(List.of());
        Task task = new Task();
        task.setRequiredSkills(" , ; ");

        var result = service.recommend(task);

        assertTrue(result.recommendations().isEmpty());
        assertTrue(result.excluded().getFirst().reasons().getFirst().contains("no valid required skill"));
    }

    @Test
    void ignoresManagersInCandidatePool() {
        User manager = employee(9L, "manager", "Java");
        manager.setRole("TEAM_LEAD");
        when(userRepository.findAll()).thenReturn(List.of(manager));
        when(taskRepository.countActiveTasksByUser()).thenReturn(List.of());
        Task task = new Task();
        task.setRequiredSkills("Java");

        assertTrue(service.recommend(task).recommendations().isEmpty());
    }

    @Test
    void semanticRankerOnlyReranksHardEligibleCandidates() {
        User first = employee(21L, "first", "Java");
        User second = employee(22L, "second", "Java");
        when(userRepository.findAll()).thenReturn(List.of(first, second));
        when(taskRepository.countActiveTasksByUser()).thenReturn(List.of());
        when(semanticRankingClient.rank(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.anyList()))
                .thenReturn(java.util.Optional.of(new SemanticRankingClient.Ranking(Map.of(21L, 0.2, 22L, 0.9), "test-model", false)));
        Task task = new Task();
        task.setRequiredSkills("Java");

        var result = service.recommend(task);

        assertEquals("test-model", result.rankingMode());
        assertEquals("second", result.recommendations().getFirst().username());
        assertEquals(0.9, result.recommendations().getFirst().semanticScore());
    }

    @Test
    void excludesEmployeeWhenEstimatedEffortCannotFitBeforeDeadline() {
        User loaded = employee(10L, "loaded", "Java");
        when(userRepository.findAll()).thenReturn(List.of(loaded));
        when(taskRepository.countActiveTasksByUser()).thenReturn(List.<Object[]>of(new Object[]{10L, 1L, 6L}));
        Task task = new Task();
        task.setRequiredSkills("Java");
        task.setEstimatedHours(3);
        task.setDueDate(java.time.LocalDate.parse("2026-12-14"));

        var result = service.recommend(task);

        assertTrue(result.recommendations().isEmpty());
        assertTrue(result.excluded().getFirst().reasons().getLast().contains("exceed 8.0 available hours"));
    }

    @Test
    void blocksCandidatesUntilEveryPrerequisiteIsCompleted() {
        User employee = employee(31L, "developer", "Java");
        when(userRepository.findAll()).thenReturn(List.of(employee));
        when(taskRepository.countActiveTasksByUser()).thenReturn(List.of());
        Task prerequisite = new Task();
        ReflectionTestUtils.setField(prerequisite, "id", 30L);
        prerequisite.setStatus("ACTIVE");
        Task task = new Task();
        task.setRequiredSkills("Java");
        task.setDependencies(java.util.Set.of(prerequisite));

        var result = service.recommend(task);

        assertTrue(result.recommendations().isEmpty());
        assertTrue(result.excluded().getFirst().reasons().getFirst().contains("prerequisite tasks"));
    }

    @Test
    void respectsEmployeeDailyAvailabilityOverrides() {
        User employee = employee(41L, "part-time", "Java");
        when(userRepository.findAll()).thenReturn(List.of(employee));
        when(taskRepository.countActiveTasksByUser()).thenReturn(List.of());
        when(availabilityRepository.findByUser_IdInAndDateBetween(List.of(41L),
                java.time.LocalDate.parse("2026-12-14"), java.time.LocalDate.parse("2026-12-14")))
                .thenReturn(List.of(new com.taskflow.taskpro.model.EmployeeAvailability(employee,
                        java.time.LocalDate.parse("2026-12-14"), 2)));
        Task task = new Task();
        task.setRequiredSkills("Java");
        task.setEstimatedHours(4);
        task.setDueDate(java.time.LocalDate.parse("2026-12-14"));

        var result = service.recommend(task);

        assertTrue(result.recommendations().isEmpty());
        assertTrue(result.excluded().getFirst().reasons().stream().anyMatch(reason -> reason.contains("available hours")));
    }

    private User employee(long id, String username, String skills) {
        User user = new User(username, "ignored", "TEAM_MEMBER", skills);
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }
}
