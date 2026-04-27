package com.taskflow.taskpro.repository;

import com.taskflow.taskpro.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, Long> {
    long countByStatus(String status);
}