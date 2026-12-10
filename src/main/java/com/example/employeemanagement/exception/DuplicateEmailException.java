package com.example.employeemanagement.exception;

public class DuplicateEmailException extends RuntimeException {

    public DuplicateEmailException() {
        super("An employee with this email already exists");
    }
}
