package com.raithanna.repository;

import com.raithanna.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, String> {
    List<Notification> findByUserId(String userId);
    List<Notification> findByUserRole(String userRole);
    List<Notification> findAllByOrderByCreatedAtDesc();
}
