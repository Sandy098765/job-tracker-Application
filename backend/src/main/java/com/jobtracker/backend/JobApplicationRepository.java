package com.jobtracker.backend;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {

    List<JobApplication> findByStatus(String status);

    List<JobApplication> findByCompanyContainingIgnoreCase(String company);

    List<JobApplication> findByStatusAndCompanyContainingIgnoreCase(String status, String company);
}