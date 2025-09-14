package com.example.robot.dto;

import com.example.robot.enums.JobStatus;
import jakarta.persistence.GeneratedValue;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class JobResponseDto {
    private Long id;
    private int length;
    private int width;

    private  long  area;

    private JobStatus status;

    private int durationSeconds;

    private Instant createdAt;

    private Instant completedAt;
    private int percentage_completed;




}
