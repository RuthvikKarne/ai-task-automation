package com.taskflow.taskpro.repository;

import com.taskflow.taskpro.model.EmployeeAvailability;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Collection;

public interface EmployeeAvailabilityRepository extends JpaRepository<EmployeeAvailability, Long> {
    List<EmployeeAvailability> findByUser_IdAndDateBetween(Long userId, LocalDate from, LocalDate to);
    @EntityGraph(attributePaths = "user")
    List<EmployeeAvailability> findByUser_IdInAndDateBetween(Collection<Long> userIds, LocalDate from, LocalDate to);
    List<EmployeeAvailability> findByUser_IdAndDateBetweenOrderByDateAsc(Long userId, LocalDate from, LocalDate to);
    Optional<EmployeeAvailability> findByUser_IdAndDate(Long userId, LocalDate date);
    void deleteByUser_IdAndDate(Long userId, LocalDate date);
}
