package com.jobtracker.backend;

import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "http://localhost:5173")
public class JobApplicationController {

    private final JobApplicationRepository repo;
    private final ResumeStorageService storage;

    public JobApplicationController(JobApplicationRepository repo, ResumeStorageService storage) {
        this.repo = repo;
        this.storage = storage;
    }

    @GetMapping
    public List<JobApplication> getAll(
            @RequestParam(name = "status", required = false) String status,
            @RequestParam(name = "search", required = false) String search) {

        boolean hasStatus = status != null && !status.isBlank();
        boolean hasSearch = search != null && !search.isBlank();

        if (hasStatus && hasSearch) {
            return repo.findByStatusAndCompanyContainingIgnoreCase(status, search);
        }
        if (hasStatus) {
            return repo.findByStatus(status);
        }
        if (hasSearch) {
            return repo.findByCompanyContainingIgnoreCase(search);
        }
        return repo.findAll();
    }

    @PostMapping
    public JobApplication create(@Valid @RequestBody JobApplication app) {
        // Never trust the client for these fields
        app.setId(null);
        app.setResumeFileName(null);
        app.setResumeStoredName(null);
        return repo.save(app);
    }

    @PutMapping("/{id}")
    public ResponseEntity<JobApplication> update(@PathVariable Long id,
                                                 @Valid @RequestBody JobApplication updated) {
        return repo.findById(id).map(existing -> {
            existing.setCompany(updated.getCompany());
            existing.setRole(updated.getRole());
            existing.setStatus(updated.getStatus());
            existing.setAppliedDate(updated.getAppliedDate());
            existing.setNotes(updated.getNotes());
            return ResponseEntity.ok(repo.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Optional<JobApplication> found = repo.findById(id);
        if (found.isEmpty()) return ResponseEntity.notFound().build();
        storage.delete(found.get().getResumeStoredName());   // remove the resume file too
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // Upload (or replace) the resume for one application
    @PostMapping("/{id}/resume")
    public ResponseEntity<?> uploadResume(@PathVariable Long id,
                                          @RequestParam("file") MultipartFile file) {
        Optional<JobApplication> found = repo.findById(id);
        if (found.isEmpty()) return ResponseEntity.notFound().build();
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("file", "Please choose a file"));
        }
        try {
            String storedName = storage.save(file);

            JobApplication app = found.get();
            storage.delete(app.getResumeStoredName());       // remove the old one if replacing

            String shownName = StringUtils.getFilename(file.getOriginalFilename());
            if (shownName == null || shownName.isBlank()) shownName = "resume";

            app.setResumeStoredName(storedName);
            app.setResumeFileName(shownName);
            return ResponseEntity.ok(repo.save(app));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("file", e.getMessage()));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("file", "Could not save the file"));
        }
    }

    // Download the resume of one application
    @GetMapping("/{id}/resume")
    public ResponseEntity<Resource> downloadResume(@PathVariable Long id) {
        JobApplication app = repo.findById(id).orElse(null);
        if (app == null || app.getResumeStoredName() == null) {
            return ResponseEntity.notFound().build();
        }
        Resource file = storage.load(app.getResumeStoredName());
        if (file == null) return ResponseEntity.notFound().build();

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename(app.getResumeFileName(), StandardCharsets.UTF_8)
                                .build().toString())
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(file);
    }
}