package com.example.robot.entity;

import com.example.robot.enums.JobStatus;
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
@Table(name = "jobs")
public class Job {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // better for SQL auto-increment
    @Column(name = "id")
    private Long id;

    @Column(name = "length_cm", nullable = false)
    private int length;

    @Column(name = "width_cm", nullable = false)
    private int width;

    @Column(name = "created_at", updatable = false, nullable = false)
    private Instant createdAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "duration_seconds")
    private int durationSeconds;

    @Column(name = "area_cm2")
    private long areaIncm2;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private JobStatus status;



}
