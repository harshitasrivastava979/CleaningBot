package com.example.robot.repository;

import com.example.robot.entity.TelemetrySnapshot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TelementaryRepo extends JpaRepository<TelemetrySnapshot, Long> {
    @Query("SELECT t FROM TelemetrySnapshot t WHERE t.job.id = :jobId ORDER BY t.capturedAt ASC")
    List<TelemetrySnapshot> findByJobId(@Param("jobId") Long jobId);

    Optional<TelemetrySnapshot> findTop1ByJob_IdOrderByCapturedAtDesc(Long jobId);
}
