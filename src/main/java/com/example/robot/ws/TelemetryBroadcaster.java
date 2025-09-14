package com.example.robot.ws;

import com.example.robot.entity.TelemetrySnapshot;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
public class TelemetryBroadcaster {
    private final SimpMessagingTemplate messagingTemplate;

    public TelemetryBroadcaster(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void publish(Long jobId, TelemetrySnapshot snapshot) {
        messagingTemplate.convertAndSend("/topic/telemetry." + jobId, snapshot);
    }
}


