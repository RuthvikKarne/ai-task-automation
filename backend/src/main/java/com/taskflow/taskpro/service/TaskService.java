package com.taskflow.taskpro.service;

import com.taskflow.taskpro.dto.AssignmentRecommendationResult;
import com.taskflow.taskpro.dto.TaskCreateRequest;
import com.taskflow.taskpro.exception.AssignmentNotEligibleException;
import com.taskflow.taskpro.model.Activity;
import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.dto.TaskStatsDTO;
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

@Service
@Transactional
public class TaskService {
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final AssignmentRecommendationService recommendationService;
    private final ActivityRepository activityRepository;

    public TaskService(TaskRepository taskRepository,
                       UserRepository userRepository,
                       AssignmentRecommendationService recommendationService,
                       ActivityRepository activityRepository) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.recommendationService = recommendationService;
        this.activityRepository = activityRepository;
    }

    public Task createTask(TaskCreateRequest request) {
        Task task = new Task();
        task.setTitle(request.title().trim());
        task.setDescription(request.description());
        task.setPriority(request.priority());
        task.setRequiredSkills(request.requiredSkills());
        task.setEstimatedHours(request.estimatedHours());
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
        activityRepository.save(new Activity(actor(), "approved assignment to", saved.getTitle() + " → " + user.getUsername(), "👤"));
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
        task.setStatus("COMPLETED");
        User employee = userRepository.findLockedById(task.getAssignedUser().getId()).orElseThrow();
        employee.setCurrentTasks((int) taskRepository.countActiveTasksForUser(employee.getId()));
        Task saved = taskRepository.save(task);
        activityRepository.save(new Activity(actor(), "completed task", saved.getTitle(), "✓"));
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Task> getTasksFor(String username, boolean teamLead) {
        return teamLead ? taskRepository.findAll() : taskRepository.findByAssignedUser_Username(username);
    }

    public void deleteTask(Long id) {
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

    private Task findTask(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
    }

    private String actor() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication == null ? "System" : authentication.getName();
    }
}
