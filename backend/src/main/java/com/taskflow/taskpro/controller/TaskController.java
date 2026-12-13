package com.taskflow.taskpro.controller;

import com.taskflow.taskpro.dto.AssignmentRecommendationResult;
import com.taskflow.taskpro.dto.AssignmentHistoryResponse;
import com.taskflow.taskpro.dto.BatchAssignmentPlan;
import com.taskflow.taskpro.dto.RecommendationFeedbackRequest;
import com.taskflow.taskpro.dto.TaskAssignmentRequest;
import com.taskflow.taskpro.dto.TaskCreateRequest;
import com.taskflow.taskpro.dto.TaskResponse;
import com.taskflow.taskpro.dto.TaskStatsDTO;
import com.taskflow.taskpro.model.Activity;
import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.service.TaskService;
import com.taskflow.taskpro.service.BatchAssignmentPlanningService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {
    private final TaskService taskService;
    private final BatchAssignmentPlanningService batchAssignmentPlanningService;

    public TaskController(TaskService taskService, BatchAssignmentPlanningService batchAssignmentPlanningService) {
        this.taskService = taskService;
        this.batchAssignmentPlanningService = batchAssignmentPlanningService;
    }

    @PostMapping
    @PreAuthorize("hasRole('TEAM_LEAD')")
    @ResponseStatus(HttpStatus.CREATED)
    public TaskResponse createTask(@Valid @RequestBody TaskCreateRequest request) {
        return TaskResponse.from(taskService.createTask(request),
                "Task created without assignment. Review recommendations before assigning.");
    }

    @GetMapping
    public List<Task> getAllTasks(Authentication authentication) {
        boolean teamLead = authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_TEAM_LEAD"));
        return taskService.getTasksFor(authentication.getName(), teamLead);
    }

    @GetMapping("/{taskId}/recommendations")
    @PreAuthorize("hasRole('TEAM_LEAD')")
    public AssignmentRecommendationResult getRecommendations(@PathVariable Long taskId) {
        return taskService.getRecommendations(taskId);
    }

    @GetMapping("/plan")
    @PreAuthorize("hasRole('TEAM_LEAD')")
    public BatchAssignmentPlan planUnassignedTasks() {
        return batchAssignmentPlanningService.plan();
    }

    @PostMapping("/{taskId}/assignment")
    @PreAuthorize("hasRole('TEAM_LEAD')")
    public TaskResponse assignTask(@PathVariable Long taskId, @Valid @RequestBody TaskAssignmentRequest request) {
        return TaskResponse.from(taskService.assignTask(taskId, request.userId(), request.decision(), request.reason()),
                "Manager reviewed and approved this assignment.");
    }

    @PostMapping("/{taskId}/recommendation-feedback")
    @PreAuthorize("hasRole('TEAM_LEAD')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void rejectRecommendation(@PathVariable Long taskId, @Valid @RequestBody RecommendationFeedbackRequest request) {
        taskService.rejectRecommendation(taskId, request);
    }

    @GetMapping("/{taskId}/history")
    @PreAuthorize("hasRole('TEAM_LEAD')")
    public List<AssignmentHistoryResponse> getAssignmentHistory(@PathVariable Long taskId) {
        return taskService.getAssignmentHistory(taskId);
    }

    @PostMapping("/{taskId}/completion")
    public TaskResponse completeTask(@PathVariable Long taskId, Authentication authentication) {
        return TaskResponse.from(taskService.completeTask(taskId, authentication.getName()), "Task marked complete.");
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('TEAM_LEAD')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(@PathVariable Long id) {
        taskService.deleteTask(id);
    }

    @GetMapping("/stats")
    @PreAuthorize("hasRole('TEAM_LEAD')")
    public TaskStatsDTO getStats() {
        return taskService.getStats();
    }

    @GetMapping("/activities")
    @PreAuthorize("hasRole('TEAM_LEAD')")
    public List<Activity> getActivities() {
        return taskService.getActivities();
    }
}
