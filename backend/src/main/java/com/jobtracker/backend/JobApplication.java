package com.jobtracker.backend;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import java.time.LocalDate;

@Entity
@Data
public class JobApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Company is required")
    private String company;

    @NotBlank(message = "Role is required")
    private String role;

    private String status;       // Applied, Interview, Offer, Rejected
    private LocalDate appliedDate;
    private String notes;

    private String resumeFileName;    // name the user sees, e.g. Resume_Java.pdf
    private String resumeStoredName;  // name of the file on disk
}