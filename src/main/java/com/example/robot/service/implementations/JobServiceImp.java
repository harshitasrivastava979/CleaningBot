package com.example.robot.service.implementations;

import com.example.robot.entity.Job;
import com.example.robot.entity.TelemetrySnapshot;
import com.example.robot.repository.JobRepo;
import com.example.robot.repository.TelementaryRepo;
import com.example.robot.service.JobService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class JobServiceImp implements JobService {

    @Autowired
    JobRepo jobrepo ;

    @Autowired

    TelementaryRepo telementaryRepo;

    @Override
    public Job createJob(int length, int width) {

        Job job = new Job();
        job.setLength(length);
        job.setWidth(width);
        jobrepo.save(job);
        return job;
    }

    @Override
    public Long calculateArea(int length, int width) {
        return(long) length*width;
    }

    @Override
    public int getJobCompletionPercentage(Long jobId) {
        List<TelemetrySnapshot> tele= telementaryRepo.findByJobId(jobId);
        if (tele== null) {
            throw new IllegalArgumentException("Job not found with id: " + jobId);
        }
        Job job = jobrepo.findById(jobId).orElse(null);
        if (job == null) return 0;

        long totalArea = calculateArea(job.getLength(), job.getWidth());

        long cleanedArea = tele.stream()
                .map(TelemetrySnapshot::getAreaCoveredCm2)
                .filter(a -> a != null)
                .mapToLong(Long::longValue)
                .sum();

        return (int)((cleanedArea * 100) / totalArea);

    }
}
