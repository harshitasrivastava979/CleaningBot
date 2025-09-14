package com.example.robot.service;


import com.example.robot.entity.Job;

public interface JobService {
    Job createJob(int length, int width);
    Long calculateArea(int length, int width);
    int getJobCompletionPercentage(Long jobId);

}
