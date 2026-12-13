package com.taskflow.taskpro.repository;

import com.taskflow.taskpro.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Task t where t.id = :id")
    Optional<Task> findLockedById(@Param("id") Long id);

    long countByStatus(String status);
    long countByStatusIsNull();

    List<Task> findByAssignedUser_Username(String username);

    @Query("select u.id, count(t.id), coalesce(sum(t.estimatedHours), 0) from User u left join Task t on t.assignedUser = u and coalesce(t.status, 'ACTIVE') = 'ACTIVE' group by u.id")
    List<Object[]> countActiveTasksByUser();

    @Query("select count(t) from Task t where t.assignedUser.id = :userId and coalesce(t.status, 'ACTIVE') = 'ACTIVE'")
    long countActiveTasksForUser(@org.springframework.data.repository.query.Param("userId") Long userId);
}
