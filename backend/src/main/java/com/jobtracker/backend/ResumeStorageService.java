package com.jobtracker.backend;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Set;
import java.util.UUID;

@Service
public class ResumeStorageService {

    private static final Set<String> ALLOWED = Set.of("pdf", "doc", "docx");

    private final Path root;

    public ResumeStorageService(@Value("${app.upload-dir:uploads}") String dir) {
        this.root = Paths.get(dir).toAbsolutePath().normalize();
    }

    // Saves the file under a random name and returns that name
    public String save(MultipartFile file) throws IOException {
        String ext = extensionOf(file.getOriginalFilename());
        if (!ALLOWED.contains(ext)) {
            throw new IllegalArgumentException("Only PDF, DOC or DOCX files are allowed");
        }
        Files.createDirectories(root);
        String storedName = UUID.randomUUID() + "." + ext;
        file.transferTo(root.resolve(storedName));
        return storedName;
    }

    // Returns the file, or null if it is missing or outside the uploads folder
    public Resource load(String storedName) {
        Path path = root.resolve(storedName).normalize();
        if (!path.startsWith(root) || !Files.exists(path)) {
            return null;
        }
        return new FileSystemResource(path);
    }

    public void delete(String storedName) {
        if (storedName == null) return;
        try {
            Path path = root.resolve(storedName).normalize();
            if (path.startsWith(root)) {
                Files.deleteIfExists(path);
            }
        } catch (IOException ignored) {
            // nothing useful to do if the file can't be removed
        }
    }

    private String extensionOf(String name) {
        if (name == null) return "";
        int dot = name.lastIndexOf('.');
        return dot < 0 ? "" : name.substring(dot + 1).toLowerCase();
    }
}