package com.example.robot.controller;

import com.example.robot.dto.TelemetrySnapshotDto;
import com.example.robot.entity.Job;
import com.example.robot.entity.TelemetrySnapshot;
import com.example.robot.enums.JobStatus;
import com.example.robot.repository.JobRepo;
import com.example.robot.repository.TelementaryRepo;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import com.example.robot.ws.TelemetryBroadcaster;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/telemetry")
@CrossOrigin
public class TelementaryController {

    private final TelementaryRepo telemetryRepo;
    private final JobRepo jobRepo;
    private final TelemetryBroadcaster broadcaster;

    public TelementaryController(TelementaryRepo telemetryRepo, JobRepo jobRepo, TelemetryBroadcaster broadcaster) {
        this.telemetryRepo = telemetryRepo;
        this.jobRepo = jobRepo;
        this.broadcaster = broadcaster;
    }

    @PostMapping("/{jobId}")
    public ResponseEntity<?> record(@PathVariable Long jobId,
                                                       @Valid @RequestBody TelemetrySnapshotDto dto) {
        Job job = jobRepo.findById(jobId).orElse(null);
        if (job == null) return ResponseEntity.notFound().build();
        if (job.getStatus() == JobStatus.COMPLETED) {
            return ResponseEntity.ok("Cannot add telemetry to a completed job.");
        }


        TelemetrySnapshot t = new TelemetrySnapshot();
        t.setJob(job);
        t.setCapturedAt(Instant.now());
        t.setMotorState(dto.getMotorState());
        t.setFrontCm(dto.getFrontCm());
        t.setLeftCm(dto.getLeftCm());
        t.setRightCm(dto.getRightCm());
        t.setDirtDetected(dto.isDirtDetected());
        t.setBatteryLevelPercent(dto.getBatteryLevelPercent());
        t.setElapsedSeconds(dto.getElapsedSeconds());
        t.setAreaCoveredCm2(dto.getAreaCoveredCm2());

        TelemetrySnapshot saved = telemetryRepo.save(t);
        broadcaster.publish(jobId, saved);
        TelemetrySnapshotDto out = new TelemetrySnapshotDto(
                saved.getMotorState(),
                saved.getFrontCm(),
                saved.getLeftCm(),
                saved.getRightCm(),
                saved.isDirtDetected(),
                saved.getBatteryLevelPercent(),
                saved.getElapsedSeconds(),
                saved.getAreaCoveredCm2()
        );
        return ResponseEntity.ok(out);
    }

    @GetMapping("/{jobId}")
    public ResponseEntity<List<TelemetrySnapshotDto>> history(@PathVariable Long jobId) {
        if (!jobRepo.existsById(jobId)) return ResponseEntity.notFound().build();
        List<TelemetrySnapshotDto> list = telemetryRepo.findByJobId(jobId).stream()
                .map(s -> new TelemetrySnapshotDto(
                        s.getMotorState(), s.getFrontCm(), s.getLeftCm(), s.getRightCm(),
                        s.isDirtDetected(), s.getBatteryLevelPercent(), s.getElapsedSeconds(), s.getAreaCoveredCm2()
                ))
                .collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }
}
