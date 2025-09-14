package com.example.robot.controller;

import com.example.robot.dto.JobRequestDto;
import com.example.robot.dto.JobResponseDto;
import com.example.robot.entity.Job;
import com.example.robot.entity.TelemetrySnapshot;
import com.example.robot.enums.JobStatus;
import com.example.robot.repository.JobRepo;
import com.example.robot.repository.TelementaryRepo;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/jobs")
@CrossOrigin
public class JobController {

    private final JobRepo jobRepo;
    private final TelementaryRepo telemetryRepo;

    public JobController(JobRepo jobRepo, TelementaryRepo telemetryRepo) {
        this.jobRepo = jobRepo;
        this.telemetryRepo = telemetryRepo;
    }

    @PostMapping
    public JobResponseDto start(@Valid @RequestBody JobRequestDto dto) {
        Job job = new Job();
        job.setLength(dto.getLength());
        job.setWidth(dto.getWidth());
        job.setAreaIncm2((long) dto.getLength() * (long) dto.getWidth());
        job.setStatus(JobStatus.IN_PROGRESS);
        job.setCreatedAt(Instant.now());
        job.setDurationSeconds(0);
        Job saved = jobRepo.save(job);
        return toResponse(saved, 0);
    }

    @GetMapping
    public List<JobResponseDto> list() {
        return jobRepo.findAll().stream()
                .map(j -> {
                    int pct = percentageForJob(j.getId(), j.getAreaIncm2());
                    return toResponse(j, pct);
                })
                .collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<JobResponseDto> get(@PathVariable Long id) {
        return jobRepo.findById(id)
                .map(j -> ResponseEntity.ok(toResponse(j, percentageForJob(id, j.getAreaIncm2()))))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<JobResponseDto> complete(@PathVariable Long id) {
        Optional<Job> jobOpt = jobRepo.findById(id);
        if (jobOpt.isEmpty()) return ResponseEntity.notFound().build();
        Job job = jobOpt.get();
        job.setStatus(JobStatus.COMPLETED);
        job.setCompletedAt(Instant.now());
        Job saved = jobRepo.save(job);
        return ResponseEntity.ok(toResponse(saved, 100));
    }

    private int percentageForJob(Long jobId, long areaCm2) {
        return telemetryRepo.findTop1ByJob_IdOrderByCapturedAtDesc(jobId)
                .map(t -> areaCm2 == 0 ? 0 : (int) Math.min(100, Math.round((t.getAreaCoveredCm2() * 100.0) / areaCm2)))
                .orElse(0);
    }

    private JobResponseDto toResponse(Job job, int pct) {
        JobResponseDto r = new JobResponseDto();
        r.setId(job.getId());
        r.setLength(job.getLength());
        r.setWidth(job.getWidth());
        r.setArea(job.getAreaIncm2());
        r.setStatus(job.getStatus());
        r.setDurationSeconds(job.getDurationSeconds());
        r.setCreatedAt(job.getCreatedAt());
        r.setCompletedAt(job.getCompletedAt());
        r.setPercentage_completed(pct);
        return r;
    }
}
