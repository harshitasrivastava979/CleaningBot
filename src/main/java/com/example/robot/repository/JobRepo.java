package com.example.robot.repository;

import com.example.robot.entity.Job;
import com.example.robot.entity.TelemetrySnapshot;
import org.hibernate.validator.constraints.ru.INN;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface JobRepo extends JpaRepository<Job, Long> {





}
