package com.taskflow.taskpro.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskflow.taskpro.dto.AssignmentCandidate;
import com.taskflow.taskpro.dto.AssignmentRecommendationResult;
import com.taskflow.taskpro.dto.BatchAssignmentPlan;
import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.repository.TaskRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class BatchAssignmentPlanningService {
    private final TaskRepository taskRepository;
    private final AssignmentRecommendationService recommendationService;
    private final ObjectMapper objectMapper;
    private final String serviceUrl;
    private final int maxActiveTasks;
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofMillis(500)).build();

    public BatchAssignmentPlanningService(TaskRepository taskRepository,
                                          AssignmentRecommendationService recommendationService,
                                          ObjectMapper objectMapper,
                                          @Value("${assignment.semantic-service-url:}") String serviceUrl,
                                          @Value("${assignment.max-active-tasks-per-employee:5}") int maxActiveTasks) {
        this.taskRepository = taskRepository;
        this.recommendationService = recommendationService;
        this.objectMapper = objectMapper;
        this.serviceUrl = serviceUrl == null ? "" : serviceUrl.trim();
        this.maxActiveTasks = maxActiveTasks;
    }

    public BatchAssignmentPlan plan() {
        List<Task> allUnassigned = taskRepository.findUnassignedActive(PageRequest.of(0, 200));
        List<Task> tasks = allUnassigned.stream().limit(100).toList();
        List<AssignmentRecommendationResult> recommendations = tasks.stream().map(recommendationService::recommend).toList();
        Map<Long, Double> capacityHours = new HashMap<>();
        Map<Long, Double> committedHours = new HashMap<>();
        Map<Long, Integer> activeTasks = new HashMap<>();
        for (AssignmentRecommendationResult result : recommendations) {
            for (AssignmentCandidate candidate : result.recommendations()) {
                capacityHours.merge(candidate.userId(), candidate.availableEffortHours(), Math::min);
                committedHours.merge(candidate.userId(), candidate.activeEffortHours(), Math::max);
                activeTasks.merge(candidate.userId(), candidate.activeTaskCount(), Math::max);
            }
        }

        Map<Long, Long> plannedUsers = callOptimizer(tasks, recommendations, capacityHours, committedHours, activeTasks);
        String optimizer = plannedUsers == null ? "deterministic-greedy-fallback" : "ortools-cp-sat";
        if (plannedUsers == null) plannedUsers = greedyPlan(tasks, recommendations, capacityHours, committedHours, activeTasks);

        List<BatchAssignmentPlan.PlannedAssignment> assignments = new ArrayList<>();
        for (int index = 0; index < tasks.size(); index++) {
            Task task = tasks.get(index);
            Long userId = plannedUsers.get(task.getId());
            if (userId == null) continue;
            AssignmentCandidate candidate = recommendations.get(index).recommendations().stream()
                    .filter(c -> c.userId().equals(userId)).findFirst().orElse(null);
            if (candidate == null) continue;
            double score = recommendations.get(index).rankingMode().equals("deterministic-exact-skill")
                    ? candidate.skillMatchScore() / 100.0 : candidate.semanticScore();
            assignments.add(new BatchAssignmentPlan.PlannedAssignment(task.getId(), task.getTitle(), userId,
                    candidate.username(), task.getEstimatedHours(), score));
        }
        Set<Long> assignedTaskIds = assignments.stream().map(BatchAssignmentPlan.PlannedAssignment::taskId).collect(Collectors.toSet());
        List<Long> unassigned = new ArrayList<>();
        tasks.stream().map(Task::getId).filter(id -> !assignedTaskIds.contains(id)).forEach(unassigned::add);
        allUnassigned.stream().skip(tasks.size()).map(Task::getId).forEach(unassigned::add);
        return new BatchAssignmentPlan(List.copyOf(assignments), List.copyOf(unassigned), optimizer);
    }

    private Map<Long, Long> callOptimizer(List<Task> tasks, List<AssignmentRecommendationResult> recommendations,
                                          Map<Long, Double> capacity, Map<Long, Double> committed,
                                          Map<Long, Integer> currentTaskCounts) {
        if (serviceUrl.isBlank() || tasks.isEmpty()) return null;
        try {
            List<Map<String, Object>> taskPlans = new ArrayList<>();
            for (int i = 0; i < tasks.size(); i++) {
                Task task = tasks.get(i);
                AssignmentRecommendationResult result = recommendations.get(i);
                Map<String, Object> scores = new LinkedHashMap<>();
                List<String> eligible = new ArrayList<>();
                for (AssignmentCandidate candidate : result.recommendations()) {
                    String id = String.valueOf(candidate.userId());
                    eligible.add(id);
                    scores.put(id, result.rankingMode().equals("deterministic-exact-skill")
                            ? candidate.skillMatchScore() / 100.0 : candidate.semanticScore());
                }
                taskPlans.add(Map.of("id", String.valueOf(task.getId()), "priority", task.getPriority(), "estimated_hours", task.getEstimatedHours(),
                        "eligible_candidate_ids", eligible, "scores", scores));
            }
            Map<String, Integer> weekly = capacity.entrySet().stream().collect(Collectors.toMap(
                    e -> String.valueOf(e.getKey()), e -> (int) Math.floor(e.getValue())));
            Map<String, Integer> committedInt = committed.entrySet().stream().collect(Collectors.toMap(
                    e -> String.valueOf(e.getKey()), e -> (int) Math.ceil(e.getValue())));
            Map<String, Integer> taskCounts = currentTaskCounts.entrySet().stream().collect(Collectors.toMap(
                    e -> String.valueOf(e.getKey()), Map.Entry::getValue));
            byte[] body = objectMapper.writeValueAsBytes(Map.of("tasks", taskPlans, "candidate_weekly_hours", weekly,
                    "candidate_committed_hours", committedInt, "candidate_active_tasks", taskCounts,
                    "max_tasks_per_candidate", maxActiveTasks, "time_limit_seconds", 3));
            HttpRequest request = HttpRequest.newBuilder(URI.create(serviceUrl + "/optimize"))
                    .timeout(Duration.ofSeconds(5)).header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body)).build();
            HttpResponse<byte[]> response = httpClient.send(request, HttpResponse.BodyHandlers.ofByteArray());
            if (response.statusCode() != 200) return null;
            Map<?, ?> decoded = objectMapper.readValue(response.body(), Map.class);
            if (!(decoded.get("assignments") instanceof Map<?, ?> assignments)) return null;
            Map<Long, Long> result = new HashMap<>();
            for (Map.Entry<?, ?> entry : assignments.entrySet()) {
                result.put(Long.parseLong(entry.getKey().toString()), Long.parseLong(entry.getValue().toString()));
            }
            return result;
        } catch (Exception ignored) {
            return null;
        }
    }

    private Map<Long, Long> greedyPlan(List<Task> tasks, List<AssignmentRecommendationResult> recommendations,
                                       Map<Long, Double> capacity, Map<Long, Double> committed,
                                       Map<Long, Integer> currentTaskCounts) {
        Map<Long, Long> assignments = new HashMap<>();
        Map<Long, Double> remainingHours = new HashMap<>();
        capacity.forEach((id, value) -> remainingHours.put(id, value - committed.getOrDefault(id, 0.0)));
        Map<Long, Integer> assignedCounts = new HashMap<>();
        for (int i = 0; i < tasks.size(); i++) {
            Task task = tasks.get(i);
            AssignmentCandidate selected = recommendations.get(i).recommendations().stream()
                    .filter(c -> currentTaskCounts.getOrDefault(c.userId(), 0) + assignedCounts.getOrDefault(c.userId(), 0) < maxActiveTasks)
                    .filter(c -> remainingHours.getOrDefault(c.userId(), 0.0) >= task.getEstimatedHours())
                    .findFirst().orElse(null);
            if (selected != null) {
                assignments.put(task.getId(), selected.userId());
                assignedCounts.merge(selected.userId(), 1, Integer::sum);
                remainingHours.merge(selected.userId(), -(double) task.getEstimatedHours(), Double::sum);
            }
        }
        return assignments;
    }
}
