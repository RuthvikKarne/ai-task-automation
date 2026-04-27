package com.taskflow.taskpro.controller;

import com.taskflow.taskpro.dto.TaskResponse;
import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    // 🔹 CREATE TASK (AI-powered)
    @PostMapping
    public TaskResponse createTask(@Valid @RequestBody Task task) {

        Map<String, Object> result = taskService.createTask(task);

        return new TaskResponse(
                (Long) result.get("id"),
                (String) result.get("title"),
                (String) result.get("assignedUser"),
                (int) result.get("confidence"),
                (String) result.get("reason")
        );
    }

    // 🔹 GET ALL TASKS
    @GetMapping
    public List<Task> getAllTasks() {
        return taskService.getAllTasks();
    }

    // 🔹 DELETE TASK
    @DeleteMapping("/{id}")
    public void deleteTask(@PathVariable Long id) {
        taskService.deleteTask(id);
    }

    // 🔹 GET TASK STATS
    @GetMapping("/stats")
    public com.taskflow.taskpro.dto.TaskStatsDTO getStats() {
        return taskService.getStats();
    }

    // 🔹 GET RECENT ACTIVITIES
    @GetMapping("/activities")
    public List<com.taskflow.taskpro.model.Activity> getActivities() {
        return taskService.getActivities();
    }
}