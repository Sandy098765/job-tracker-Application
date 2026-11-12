package com.jobtracker.backend;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;

@Entity
@Data
public class JobApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String company;
    private String role;
    private String status;       // Applied, Interview, Offer, Rejected
    private LocalDate appliedDate;
    private String notes;
}