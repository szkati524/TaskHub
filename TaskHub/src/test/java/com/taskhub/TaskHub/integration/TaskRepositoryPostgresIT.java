package com.taskhub.TaskHub.integration;

import com.taskhub.TaskHub.entity.Task;
import com.taskhub.TaskHub.entity.User;
import com.taskhub.TaskHub.enums.Role;
import com.taskhub.TaskHub.enums.TaskPriority;
import com.taskhub.TaskHub.enums.TaskStatus;
import com.taskhub.TaskHub.repository.TaskRepository;
import com.taskhub.TaskHub.repository.UserRepository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest(properties = {
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.show-sql=true"
})
@AutoConfigureTestDatabase(
        replace = AutoConfigureTestDatabase.Replace.NONE
)
@ActiveProfiles("test")
class TaskRepositoryPostgresIT extends AbstractPostgresTestcontainer {

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private UserRepository userRepository;

    private Task buildTask(String title, TaskStatus status, TaskPriority priority, String category, LocalDateTime createdAt, User user) {
        Task task = new Task();
        task.setTitle(title);
        task.setStatus(status);
        task.setPriority(priority);
        task.setCategory(category);
        task.setCreatedAt(createdAt);
        task.setReporter(user);
        task.setAssignee(user);
        return task;
    }

    @Test
    void shouldSaveAndFindTaskByStatusAndCategoryInPostgres() {
        User user = userRepository.save(User.builder()
                .username("jan_it")
                .email("jan.it@taskhub.com")
                .password("secret123")
                .role(Role.ROLE_EMPLOYEE)
                .build());
        Task task = buildTask(
                "Konfiguracja CI/CD",
                TaskStatus.IN_PROGRESS,
                TaskPriority.HIGH,
                "DevOps",
                LocalDateTime.now(),
                user
        );
        Task saved = taskRepository.save(task);
        List<Task> found = taskRepository.findByStatusAndCategory(TaskStatus.IN_PROGRESS, "DevOps");
        assertThat(saved.getId()).isNotNull();
        assertThat(found).hasSize(1);
        assertThat(found.get(0).getTitle()).isEqualTo("Konfiguracja CI/CD");

    }

    @Test
    void shouldFindTasksCreatedAfterGivenDate() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(2);
        Task recentTask = buildTask("Nowe zadanie", TaskStatus.OPEN, TaskPriority.MEDIUM, "Backend", LocalDateTime.now().minusMinutes(10), null);
        Task oldTask = buildTask("Stare zadanie", TaskStatus.OPEN, TaskPriority.LOW, "Backend", LocalDateTime.now().minusHours(5), null);
        taskRepository.saveAll(List.of(recentTask, oldTask));
        List<Task> result = taskRepository.findByCreatedAtAfter(cutoff);
        assertThat(result)
                .extracting(Task::getTitle)
                .contains("Nowe zadanie")
                .doesNotContain("Stare zadanie");
    }
}


