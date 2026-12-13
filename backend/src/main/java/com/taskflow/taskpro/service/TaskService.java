package com.taskflow.taskpro.service;

import com.taskflow.taskpro.dto.AssignmentRecommendationResult;
import com.taskflow.taskpro.dto.AssignmentCandidate;
import com.taskflow.taskpro.dto.TaskCreateRequest;
import com.taskflow.taskpro.exception.AssignmentNotEligibleException;
import com.taskflow.taskpro.model.Activity;
import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.dto.TaskStatsDTO;
import com.taskflow.taskpro.dto.AssignmentHistoryResponse;
import com.taskflow.taskpro.dto.RecommendationFeedbackRequest;
import com.taskflow.taskpro.model.AssignmentHistory;
import com.taskflow.taskpro.repository.AssignmentHistoryRepository;
import com.taskflow.taskpro.repository.ActivityRepository;
import com.taskflow.taskpro.repository.TaskRepository;
import com.taskflow.taskpro.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Set;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@Transactional
public class TaskService {
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final AssignmentRecommendationService recommendationService;
    private final ActivityRepository activityRepository;
    private final AssignmentHistoryRepository assignmentHistoryRepository;

    public TaskService(TaskRepository taskRepository,
                       UserRepository userRepository,
                       AssignmentRecommendationService recommendationService,
                       ActivityRepository activityRepository,
                       AssignmentHistoryRepository assignmentHistoryRepository) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.recommendationService = recommendationService;
        this.activityRepository = activityRepository;
        this.assignmentHistoryRepository = assignmentHistoryRepository;
    }

    public Task createTask(TaskCreateRequest request) {
        Task task = new Task();
        task.setTitle(request.title().trim());
        task.setDescription(request.description());
        task.setPriority(request.priority());
        task.setRequiredSkills(request.requiredSkills());
        task.setEstimatedHours(request.estimatedHours());
        if (request.dependencyIds() != null && !request.dependencyIds().isEmpty()) {
            Set<Long> ids = request.dependencyIds().stream().filter(Objects::nonNull).collect(Collectors.toSet());
            if (ids.size() != request.dependencyIds().size()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dependency IDs must be unique and non-empty");
            }
            List<Task> dependencies = taskRepository.findAllById(ids);
            if (dependencies.size() != ids.size()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "One or more dependency tasks do not exist");
            }
            task.setDependencies(new java.util.LinkedHashSet<>(dependencies));
        }
        if (request.dueDate() != null && !request.dueDate().isBlank()) {
            try {
                task.setDueDate(LocalDate.parse(request.dueDate()));
            } catch (DateTimeParseException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Due date must use YYYY-MM-DD format");
            }
        }
        Task saved = taskRepository.save(task);
        activityRepository.save(new Activity(actor(), "created an unassigned task", saved.getTitle(), "➕"));
        return saved;
    }

    @Transactional(readOnly = true)
    public AssignmentRecommendationResult getRecommendations(Long taskId) {
        return recommendationService.recommend(findTask(taskId));
    }

    public Task assignTask(Long taskId, Long userId) {
        return assignTask(taskId, userId, "APPROVED", null);
    }

    public Task assignTask(Long taskId, Long userId, String decision, String reason) {
        Task task = taskRepository.findLockedById(taskId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
        User user = userRepository.findLockedById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found"));
        AssignmentRecommendationResult latest = recommendationService.recommend(task);
        boolean eligible = latest.recommendations().stream().anyMatch(candidate -> candidate.userId().equals(userId));
        if (!eligible || task.getAssignedUser() != null) {
            throw new AssignmentNotEligibleException();
        }
        long activeBeforeAssignment = taskRepository.countActiveTasksForUser(userId);
        task.setAssignedUser(user);
        user.setCurrentTasks((int) activeBeforeAssignment + 1);
        Task saved = taskRepository.save(task);
        String event = "OVERRIDDEN".equals(decision) ? "OVERRIDDEN" : "APPROVED";
        if ("OVERRIDDEN".equals(event) && (reason == null || reason.isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "An override reason is required");
        }
        saveAssignmentHistory(saved, user, event, reason);
        activityRepository.save(new Activity(actor(), "OVERRIDDEN".equals(event) ? "overrode ranking and assigned" : "approved assignment to",
                saved.getTitle() + " → " + user.getUsername(), "👤"));
        return saved;
    }

    public Task completeTask(Long taskId, String username) {
        Task task = taskRepository.findLockedById(taskId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
        if (task.getAssignedUser() == null || !task.getAssignedUser().getUsername().equals(username)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only complete tasks assigned to you");
        }
        if (task.getStatus() != null && !"ACTIVE".equals(task.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only active tasks can be completed");
        }
        if (hasIncompleteDependencies(task)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Complete prerequisite tasks before this task");
        }
        task.setStatus("COMPLETED");
        User employee = userRepository.findLockedById(task.getAssignedUser().getId()).orElseThrow();
        employee.setCurrentTasks((int) taskRepository.countActiveTasksForUser(employee.getId()));
        Task saved = taskRepository.save(task);
        saveAssignmentHistory(saved, employee, "COMPLETED", null);
        activityRepository.save(new Activity(actor(), "completed task", saved.getTitle(), "✓"));
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Task> getTasksFor(String username, boolean teamLead) {
        return teamLead ? taskRepository.findAll() : taskRepository.findByAssignedUser_Username(username);
    }

    public void deleteTask(Long id) {
        if (taskRepository.hasDependentTasks(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot delete a task while other tasks depend on it");
        }
        taskRepository.findById(id).ifPresent(task -> {
            User user = task.getAssignedUser();
            if (user != null && (task.getStatus() == null || "ACTIVE".equals(task.getStatus()))) {
                user.setCurrentTasks((int) Math.max(0, taskRepository.countActiveTasksForUser(user.getId()) - 1));
            }
            activityRepository.save(new Activity(actor(), "deleted task", task.getTitle(), "🗑️"));
            taskRepository.delete(task);
        });
    }

    @Transactional(readOnly = true)
    public TaskStatsDTO getStats() {
        long active = taskRepository.countByStatus("ACTIVE") + taskRepository.countByStatusIsNull();
        long completed = taskRepository.countByStatus("COMPLETED");
        long overdue = taskRepository.countByStatus("OVERDUE");
        long total = taskRepository.count();
        int completionRate = total == 0 ? 0 : (int) ((completed * 100) / total);
        return new TaskStatsDTO(active, completed, overdue, total, completionRate);
    }

    @Transactional(readOnly = true)
    public List<Activity> getActivities() {
        return activityRepository.findTop10ByOrderByTimestampDesc();
    }

    public void rejectRecommendation(Long taskId, RecommendationFeedbackRequest request) {
        Task task = findTask(taskId);
        if (task.getAssignedUser() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Task is already assigned");
        }
        AssignmentRecommendationResult result = recommendationService.recommend(task);
        AssignmentCandidate candidate = result.recommendations().stream()
                .filter(item -> item.userId().equals(request.userId())).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Candidate is not currently eligible"));
        saveAssignmentHistory(task, userRepository.findById(candidate.userId()).orElseThrow(), "REJECTED", request.reason().trim());
        activityRepository.save(new Activity(actor(), "rejected recommendation for", task.getTitle() + " → " + candidate.username(), "↩"));
    }

    @Transactional(readOnly = true)
    public List<AssignmentHistoryResponse> getAssignmentHistory(Long taskId) {
        findTask(taskId);
        return assignmentHistoryRepository.findTop100ByTaskIdOrderByCreatedAtDesc(taskId).stream()
                .map(AssignmentHistoryResponse::from).toList();
    }

    private Task findTask(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
    }

    private boolean hasIncompleteDependencies(Task task) {
        return task.getDependencies().stream().anyMatch(dependency -> !"COMPLETED".equals(dependency.getStatus()));
    }

    private void saveAssignmentHistory(Task task, User user, String decision, String reason) {
        assignmentHistoryRepository.save(new AssignmentHistory(task.getId(), task.getTitle(), user.getId(),
                user.getUsername(), decision, actor(), reason, java.time.LocalDateTime.now()));
    }

    private String actor() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication == null ? "System" : authentication.getName();
    }
}
