package com.taskflow.taskpro.service;

import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.repository.ActivityRepository;
import com.taskflow.taskpro.repository.TaskRepository;
import com.taskflow.taskpro.repository.UserRepository;
import com.taskflow.taskpro.model.Activity;
import com.taskflow.taskpro.dto.TaskStatsDTO;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final AIAssignmentService aiAssignmentService;
    private final ActivityRepository activityRepository;

    public TaskService(TaskRepository taskRepository,
                       UserRepository userRepository,
                       AIAssignmentService aiAssignmentService,
                       ActivityRepository activityRepository) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.aiAssignmentService = aiAssignmentService;
        this.activityRepository = activityRepository;
    }

    public Map<String, Object> createTask(Task task) {

        Map<String, Object> aiResult =
                aiAssignmentService.findBestUser(task.getRequiredSkills());

        String username = (String) aiResult.get("assignedUser");

        User user = userRepository.findByUsername(username).orElse(null);

        if (user != null) {
            task.setAssignedUser(user);
            user.setCurrentTasks(user.getCurrentTasks() + 1);
        }

        Task saved = taskRepository.save(task);

        // LOG ACTIVITY
        activityRepository.save(new Activity(
            "System", "created new task", saved.getTitle(), "➕"
        ));
        if (user != null) {
            activityRepository.save(new Activity(
                user.getUsername(), "was assigned to", saved.getTitle(), "👤"
            ));
        }

        Map<String, Object> response = new HashMap<>();
        response.put("id", saved.getId());
        response.put("title", saved.getTitle());
        response.put("assignedUser", username);
        response.put("confidence", aiResult.get("confidence"));
        response.put("reason", aiResult.get("reason"));

        return response;
    }

    public List<Task> getAllTasks() {
        return taskRepository.findAll();
    }

    public void deleteTask(Long id) {
        taskRepository.findById(id).ifPresent(task -> {
            User user = task.getAssignedUser();
            if (user != null) {
                user.setCurrentTasks(Math.max(0, user.getCurrentTasks() - 1));
            }
            // LOG ACTIVITY
            activityRepository.save(new Activity(
                "System", "aborted task", task.getTitle(), "🗑️"
            ));
            taskRepository.deleteById(id);
        });
    }

    public TaskStatsDTO getStats() {
        // Use a more robust way to count active tasks including those with null status
        long active = taskRepository.findAll().stream()
                .filter(t -> t.getStatus() == null || t.getStatus().equals("ACTIVE"))
                .count();
        long completed = taskRepository.countByStatus("COMPLETED");
        long overdue = taskRepository.countByStatus("OVERDUE");
        long total = taskRepository.count();
        
        // Mock automation rate calculation
        int automationRate = total > 0 ? (int)((completed * 100) / total) : 0;
        if (automationRate == 0 && total > 0) automationRate = 68; // Initial UI mock value

        return new TaskStatsDTO(active, completed, overdue, total, automationRate);
    }

    public List<Activity> getActivities() {
        return activityRepository.findTop10ByOrderByTimestampDesc();
    }
}