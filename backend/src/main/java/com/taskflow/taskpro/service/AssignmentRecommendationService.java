package com.taskflow.taskpro.service;

import com.taskflow.taskpro.dto.AssignmentCandidate;
import com.taskflow.taskpro.dto.AssignmentRecommendationResult;
import com.taskflow.taskpro.dto.ExcludedCandidate;
import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.repository.TaskRepository;
import com.taskflow.taskpro.repository.EmployeeAvailabilityRepository;
import com.taskflow.taskpro.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;

@Service
public class AssignmentRecommendationService {
    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final int maxActiveTasksPerEmployee;
    private final Clock clock;
    private final SemanticRankingClient semanticRankingClient;
    private final EmployeeAvailabilityRepository availabilityRepository;

    public AssignmentRecommendationService(UserRepository userRepository,
                                           TaskRepository taskRepository,
                                           @Value("${assignment.max-active-tasks-per-employee:5}") int maxActiveTasksPerEmployee,
                                           Clock clock,
                                           SemanticRankingClient semanticRankingClient,
                                           EmployeeAvailabilityRepository availabilityRepository) {
        if (maxActiveTasksPerEmployee < 1) {
            throw new IllegalArgumentException("Maximum active task count must be positive");
        }
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.maxActiveTasksPerEmployee = maxActiveTasksPerEmployee;
        this.clock = clock;
        this.semanticRankingClient = semanticRankingClient;
        this.availabilityRepository = availabilityRepository;
    }

    public AssignmentRecommendationResult recommend(Task task) {
        List<String> requiredSkills = skills(task.getRequiredSkills());
        String dependencyBlock = task.getDependencies().stream()
                .filter(dependency -> !"COMPLETED".equals(dependency.getStatus()))
                .map(dependency -> "Task #" + dependency.getId())
                .sorted().collect(Collectors.joining(", "));

        Map<Long, Workload> workloads = taskRepository.countActiveTasksByUser().stream()
                .collect(Collectors.toMap(row -> ((Number) row[0]).longValue(),
                        row -> new Workload(((Number) row[1]).intValue(), ((Number) row[2]).doubleValue())));
        List<AssignmentCandidate> eligible = new ArrayList<>();
        List<User> eligibleUsers = new ArrayList<>();
        List<ExcludedCandidate> excluded = new ArrayList<>();
        List<User> team = userRepository.findAll();
        LocalDate today = LocalDate.now(clock);
        LocalDate horizon = availabilityHorizon(today, task.getDueDate());
        Map<Long, Map<LocalDate, Integer>> overridesByUser = new HashMap<>();
        if (!horizon.isBefore(today) && !team.isEmpty()) {
            availabilityRepository.findByUser_IdInAndDateBetween(
                            team.stream().map(User::getId).filter(Objects::nonNull).toList(), today, horizon)
                    .forEach(override -> overridesByUser.computeIfAbsent(override.getUser().getId(), ignored -> new HashMap<>())
                            .put(override.getDate(), override.getAvailableHours()));
        }

        for (User user : team) {
            if (!"TEAM_MEMBER".equals(user.getRole())) {
                excluded.add(new ExcludedCandidate(user.getId(), user.getUsername(),
                        List.of("Account role is not eligible for task assignment")));
                continue;
            }
            Workload workload = workloads.getOrDefault(user.getId(), new Workload(0, 0));
            Set<String> employeeSkills = new HashSet<>(skills(user.getSkills()));
            List<String> missing = requiredSkills.stream().filter(skill -> !employeeSkills.contains(skill)).toList();
            List<String> reasons = new ArrayList<>();
            if (!dependencyBlock.isBlank()) {
                reasons.add("Blocked by incomplete prerequisite tasks: " + dependencyBlock);
            }
            if (requiredSkills.isEmpty()) {
                reasons.add("Task has no valid required skill tokens");
            }
            if (!missing.isEmpty()) {
                reasons.add("Missing required skills: " + String.join(", ", missing));
            }
            if (workload.activeTasks() >= maxActiveTasksPerEmployee) {
                reasons.add("At maximum active task capacity (" + maxActiveTasksPerEmployee + ")");
            }
            double availableEffort = availableEffortHours(user.getWeeklyCapacityHours(), today, horizon,
                    overridesByUser.getOrDefault(user.getId(), Map.of()));
            double projectedEffort = workload.activeEffortHours() + task.getEstimatedHours();
            if (projectedEffort > availableEffort) {
                reasons.add(String.format(Locale.ROOT,
                        "Effort infeasible by deadline: %.1f projected hours exceed %.1f available hours",
                        projectedEffort, availableEffort));
            }
            if (reasons.isEmpty()) {
                int score = (int) Math.round(100.0 * (requiredSkills.size() - missing.size()) / requiredSkills.size());
                eligible.add(new AssignmentCandidate(user.getId(), user.getUsername(), requiredSkills, List.of(), workload.activeTasks(),
                        workload.activeEffortHours(), availableEffort, score, 0.0,
                        List.of("All required skill tokens match",
                                String.format(Locale.ROOT, "Projected effort %.1f/%.1f available hours", projectedEffort, availableEffort))));
                eligibleUsers.add(user);
            } else {
                excluded.add(new ExcludedCandidate(user.getId(), user.getUsername(), reasons));
            }
        }

        Optional<SemanticRankingClient.Ranking> semantic = semanticRankingClient.rank(task, eligibleUsers);
        if (semantic.isPresent()) {
            Map<Long, Double> scores = semantic.get().scores();
            eligible = eligible.stream().map(candidate -> new AssignmentCandidate(candidate.userId(), candidate.username(),
                    candidate.matchedSkills(), candidate.missingSkills(), candidate.activeTaskCount(), candidate.activeEffortHours(),
                    candidate.availableEffortHours(), candidate.skillMatchScore(), scores.get(candidate.userId()),
                    appendReason(candidate.reasons(), "Semantic relevance score: " + String.format(Locale.ROOT, "%.3f", scores.get(candidate.userId())))))
                    .collect(Collectors.toCollection(ArrayList::new));
            eligible.sort(Comparator.comparingDouble(AssignmentCandidate::semanticScore).reversed()
                    .thenComparingDouble(AssignmentCandidate::activeEffortHours)
                    .thenComparingInt(AssignmentCandidate::activeTaskCount)
                    .thenComparing(AssignmentCandidate::username, String.CASE_INSENSITIVE_ORDER));
        } else {
            eligible.sort(Comparator.comparingInt(AssignmentCandidate::skillMatchScore).reversed()
                .thenComparingDouble(AssignmentCandidate::activeEffortHours)
                .thenComparingInt(AssignmentCandidate::activeTaskCount)
                .thenComparing(AssignmentCandidate::username, String.CASE_INSENSITIVE_ORDER));
        }
        excluded.sort(Comparator.comparing(ExcludedCandidate::username, String.CASE_INSENSITIVE_ORDER));
        String rankingMode = semantic.map(result -> result.degraded() ? "lexical-fallback" : result.model())
                .orElse("deterministic-exact-skill");
        return new AssignmentRecommendationResult(List.copyOf(eligible), List.copyOf(excluded), maxActiveTasksPerEmployee, rankingMode);
    }

    private List<String> appendReason(List<String> reasons, String reason) {
        List<String> updated = new ArrayList<>(reasons);
        updated.add(reason);
        return List.copyOf(updated);
    }

    private List<String> skills(String value) {
        if (value == null || value.isBlank()) return List.of();
        return Arrays.stream(value.split("[,;]"))
                .map(String::trim)
                .filter(token -> !token.isEmpty())
                .map(token -> token.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9+#.]", ""))
                .filter(token -> !token.isBlank())
                .distinct()
                .toList();
    }

    private LocalDate availabilityHorizon(LocalDate today, LocalDate dueDate) {
        LocalDate horizon = dueDate;
        if (horizon == null) {
            horizon = today;
            int weekdays = 0;
            while (weekdays < 5) {
                DayOfWeek day = horizon.getDayOfWeek();
                if (day != DayOfWeek.SATURDAY && day != DayOfWeek.SUNDAY) weekdays++;
                if (weekdays < 5) horizon = horizon.plusDays(1);
            }
        }
        return horizon;
    }

    private double availableEffortHours(int weeklyCapacityHours, LocalDate today, LocalDate horizon,
                                        Map<LocalDate, Integer> overrides) {
        if (horizon.isBefore(today)) return 0;
        long workingDays = 0;
        double availableHours = 0;
        for (LocalDate day = today; !day.isAfter(horizon); day = day.plusDays(1)) {
            DayOfWeek dayOfWeek = day.getDayOfWeek();
            if (dayOfWeek != DayOfWeek.SATURDAY && dayOfWeek != DayOfWeek.SUNDAY) {
                workingDays++;
                availableHours += overrides.containsKey(day) ? overrides.get(day) : weeklyCapacityHours / 5.0;
            }
        }
        return workingDays == 0 ? 0 : availableHours;
    }

    private record Workload(int activeTasks, double activeEffortHours) {}
}
