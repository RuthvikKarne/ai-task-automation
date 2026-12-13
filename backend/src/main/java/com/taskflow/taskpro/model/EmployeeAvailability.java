package com.taskflow.taskpro.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "employee_availability", uniqueConstraints =
        @UniqueConstraint(name = "uq_employee_availability_user_date", columnNames = {"user_id", "availability_date"}))
public class EmployeeAvailability {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "availability_date", nullable = false)
    private LocalDate date;

    @Column(name = "available_hours", nullable = false)
    private int availableHours;

    protected EmployeeAvailability() {}

    public EmployeeAvailability(User user, LocalDate date, int availableHours) {
        this.user = user;
        this.date = date;
        this.availableHours = availableHours;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public LocalDate getDate() { return date; }
    public int getAvailableHours() { return availableHours; }
    public void setAvailableHours(int availableHours) { this.availableHours = availableHours; }
}
