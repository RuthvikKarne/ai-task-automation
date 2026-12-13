package com.taskflow.taskpro.exception;

public class AssignmentNotEligibleException extends RuntimeException {
    public AssignmentNotEligibleException() {
        super("The selected employee is no longer eligible for this task");
    }
}
