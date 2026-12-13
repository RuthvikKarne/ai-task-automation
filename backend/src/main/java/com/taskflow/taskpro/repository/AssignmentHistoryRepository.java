package com.taskflow.taskpro.repository;

import com.taskflow.taskpro.model.AssignmentHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AssignmentHistoryRepository extends JpaRepository<AssignmentHistory, Long> {
    List<AssignmentHistory> findTop100ByTaskIdOrderByCreatedAtDesc(Long taskId);
}
