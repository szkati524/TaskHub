package com.taskhub.TaskHub.integration;

import com.taskhub.TaskHub.entity.Comment;
import com.taskhub.TaskHub.entity.Task;
import com.taskhub.TaskHub.entity.User;
import com.taskhub.TaskHub.enums.Role;
import com.taskhub.TaskHub.enums.TaskPriority;
import com.taskhub.TaskHub.enums.TaskStatus;
import com.taskhub.TaskHub.repository.CommentRepository;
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
public class CommentRepositoryPostgresIT extends AbstractPostgresTestcontainer {
    @Autowired
    private CommentRepository commentRepository;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void shouldSaveCommentAndFindByTaskIdInPostgres(){
        User author = userRepository.save(User.builder()
                .username("anna_komentarz")
                .email("anna@taskhub.com")
                .password("haslo123")
                .role(Role.ROLE_EMPLOYEE)
                .build());

        Task task = new Task();
        task.setTitle("zadanie z komentarzem");
        task.setStatus(TaskStatus.IN_PROGRESS);
        task.setPriority(TaskPriority.MEDIUM);
        task.setCreatedAt(LocalDateTime.now());
        task.setReporter(author);
        Task savedTask = taskRepository.save(task);
        Comment comment = new Comment();
        comment.setContent("Wygląda dobrze,można mergować...");
        comment.setCreatedAt(LocalDateTime.now());
        comment.setTask(savedTask);
        comment.setAuthor(author);
        Comment savedComment = commentRepository.save(comment);
        List<Comment> comments = commentRepository.findByTaskId(savedTask.getId());
        assertThat(savedComment.getId()).isNotNull();
        assertThat(comments).hasSize(1);
        assertThat(comments.get(0).getContent()).isEqualTo("Wygląda dobrze,można mergować...");
    }
}
