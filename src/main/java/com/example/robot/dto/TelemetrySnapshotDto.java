package com.example.robot.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TelemetrySnapshotDto {
    @NotBlank
    private String motorState;
    @Min(0) @Max(999)
    private int frontCm;
    @Min(0) @Max(999)
    private int leftCm;
    @Min(0) @Max(999)
    private int rightCm;
    private boolean dirtDetected;
    @Min(0) @Max(100)
    private int batteryLevelPercent;
    @Min(0)
    private int elapsedSeconds;
    @Min(0)
    private long areaCoveredCm2; // optional
}
