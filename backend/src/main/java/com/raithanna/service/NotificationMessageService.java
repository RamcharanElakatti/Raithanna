package com.raithanna.service;

import com.raithanna.entity.ChatMessage;
import com.raithanna.entity.Notification;
import com.raithanna.repository.ChatMessageRepository;
import com.raithanna.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class NotificationMessageService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private ChatMessageRepository chatMessageRepository;

    public List<Notification> getNotifications(String userId, String userRole) {
        if (userId != null && !userId.isBlank()) {
            return notificationRepository.findByUserId(userId);
        }
        if (userRole != null && !userRole.isBlank()) {
            return notificationRepository.findByUserRole(userRole);
        }
        return notificationRepository.findAllByOrderByCreatedAtDesc();
    }

    public Notification createNotification(Notification notification) {
        if (notification.getId() == null || notification.getId().isBlank()) {
            notification.setId("notif-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6));
        }
        if (notification.getCreatedAt() == null) notification.setCreatedAt(LocalDateTime.now());
        return notificationRepository.save(notification);
    }

    public void markNotificationRead(String id) {
        notificationRepository.findById(id).ifPresent(n -> {
            n.setIsRead(true);
            notificationRepository.save(n);
        });
    }

    public List<ChatMessage> getChatHistory(String userId) {
        return chatMessageRepository.findBySenderIdOrReceiverIdOrderByCreatedAtAsc(userId, userId);
    }

    public ChatMessage sendMessage(ChatMessage message) {
        if (message.getId() == null || message.getId().isBlank()) {
            message.setId("msg-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6));
        }
        if (message.getCreatedAt() == null) message.setCreatedAt(LocalDateTime.now());
        return chatMessageRepository.save(message);
    }
}
