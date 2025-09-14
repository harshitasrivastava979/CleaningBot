package com.example.robot.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@Entity
@Table(name = "telemetry_snapshots")
public class TelemetrySnapshot {

    @Id
    @GeneratedValue
    private Long id;

        @ManyToOne(fetch = FetchType.LAZY)
        @JoinColumn(name = "job_id", nullable = false)
        private Job job;

        @Column(name = "captured_at", nullable = false, updatable = false)
        private Instant capturedAt;

        @Column(name = "motor_state", nullable = false, length = 50)
        private String motorState;

        @Column(name = "front_cm")
        private int frontCm;

        @Column(name = "left_cm")
        private int leftCm;

        @Column(name = "right_cm")
        private int rightCm;

        @Column(name = "dirt_detected")
        private boolean dirtDetected;

        @Column(name = "battery_level_percent")
        private int batteryLevelPercent;

        @Column(name = "area_covered_cm2")
        private long areaCoveredCm2;

        @Column(name = "elapsed_seconds")
        private int elapsedSeconds;


}
