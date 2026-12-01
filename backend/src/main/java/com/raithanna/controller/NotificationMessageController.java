package com.raithanna.controller;

import com.raithanna.dto.ApiResponse;
import com.raithanna.entity.ChatMessage;
import com.raithanna.entity.Notification;
import com.raithanna.service.NotificationMessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(originPatterns = "*")
public class NotificationMessageController {

    @Autowired
    private NotificationMessageService notificationMessageService;

    @GetMapping("/notifications")
    public ResponseEntity<ApiResponse<List<Notification>>> getNotifications(@RequestParam(required = false) String userId, @RequestParam(required = false) String role) {
        return ResponseEntity.ok(ApiResponse.success("Notifications retrieved", notificationMessageService.getNotifications(userId, role)));
    }

    @PostMapping("/notifications")
    public ResponseEntity<ApiResponse<Notification>> createNotification(@RequestBody Notification notification) {
        return ResponseEntity.ok(ApiResponse.success("Notification created", notificationMessageService.createNotification(notification)));
    }

    @PutMapping("/notifications/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markRead(@PathVariable String id) {
        notificationMessageService.markNotificationRead(id);
        return ResponseEntity.ok(ApiResponse.success("Notification marked as read", null));
    }

    @GetMapping("/messages/{userId}")
    public ResponseEntity<ApiResponse<List<ChatMessage>>> getChatHistory(@PathVariable String userId) {
        return ResponseEntity.ok(ApiResponse.success("Chat history retrieved", notificationMessageService.getChatHistory(userId)));
    }

    @PostMapping("/messages")
    public ResponseEntity<ApiResponse<ChatMessage>> sendMessage(@RequestBody ChatMessage message) {
        return ResponseEntity.ok(ApiResponse.success("Message sent", notificationMessageService.sendMessage(message)));
    }
}
