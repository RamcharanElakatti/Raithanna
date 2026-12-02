package com.raithanna.controller;

import com.raithanna.dto.ApiResponse;
import com.raithanna.entity.FarmVisitRequest;
import com.raithanna.security.AuthenticatedUser;
import com.raithanna.service.FarmVisitRequestService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/farm-visits")
@CrossOrigin(originPatterns = "*")
public class FarmVisitRequestController {

    @Autowired
    private FarmVisitRequestService farmVisitRequestService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<FarmVisitRequest>>> getRequests(Authentication authentication) {
        List<FarmVisitRequest> all = farmVisitRequestService.getAllRequests();
        if (authentication == null || !(authentication.getPrincipal() instanceof AuthenticatedUser actor)) {
            return ResponseEntity.ok(ApiResponse.success("Farm visit requests retrieved", List.of()));
        }
        if (actor.admin() || actor.hasRole("Agent")) {
            return ResponseEntity.ok(ApiResponse.success("Farm visit requests retrieved", all));
        }
        String actorId = String.valueOf(actor.id());
        String actorPhone = normalizeDigits(actor.mobile());
        List<FarmVisitRequest> scoped = all.stream().filter(req ->
                actorId.equals(req.getFarmerId())
                        || actorId.equals(req.getVisitorId())
                        || (!actorPhone.isEmpty() && actorPhone.equals(normalizeDigits(req.getFarmerPhone())))
                        || (!actorPhone.isEmpty() && actorPhone.equals(normalizeDigits(req.getPhone())))
        ).toList();
        return ResponseEntity.ok(ApiResponse.success("Farm visit requests retrieved", scoped));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FarmVisitRequest>> createRequest(
            @RequestBody FarmVisitRequest request,
            Authentication authentication) {
        if ((request.getVisitorId() == null || request.getVisitorId().isBlank())
                && authentication != null
                && authentication.getPrincipal() instanceof AuthenticatedUser actor) {
            request.setVisitorId(String.valueOf(actor.id()));
        }
        return ResponseEntity.ok(ApiResponse.success("Farm visit request submitted", farmVisitRequestService.createRequest(request)));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<FarmVisitRequest>> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "pending");
        return ResponseEntity.ok(ApiResponse.success("Farm visit request updated", farmVisitRequestService.updateStatus(id, status)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteRequest(@PathVariable String id) {
        farmVisitRequestService.deleteRequest(id);
        return ResponseEntity.ok(ApiResponse.success("Farm visit request deleted", null));
    }

    private String normalizeDigits(String phone) {
        if (phone == null) return "";
        String digits = phone.replaceAll("\\D", "");
        return digits.length() > 10 ? digits.substring(digits.length() - 10) : digits;
    }
}
