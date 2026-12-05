package com.taskhub.TaskHub.metrics;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;

@Component
public class TaskMetrics {
    private final Counter tasksCreatedCounter;

    public TaskMetrics(MeterRegistry meterRegistry) {
        this.tasksCreatedCounter = Counter.builder("taskhub_tasks_created_total")
                        .description("Total number of tasks created in TaskHub")
                                .tag("domain","tasks")
                . register(meterRegistry);
    }
    public void incrementTasksCreated(){
        tasksCreatedCounter.increment();
    }
}
