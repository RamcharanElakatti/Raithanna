package com.raithanna.controller;

import com.raithanna.dto.ApiResponse;
import com.raithanna.entity.AgentApplication;
import com.raithanna.entity.AgentRequest;
import com.raithanna.entity.FarmerCropNeed;
import com.raithanna.security.AuthenticatedUser;
import com.raithanna.service.AgentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/agent")
@CrossOrigin(originPatterns = "*")
public class AgentController {

    @Autowired
    private AgentService agentService;

    @GetMapping("/farmer-profiles")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getFarmerProfiles() {
        return ResponseEntity.ok(ApiResponse.success("Farmer profiles retrieved", agentService.getFarmerProfiles()));
    }

    @GetMapping("/requests")
    public ResponseEntity<ApiResponse<List<AgentRequest>>> getAllRequests(
            @RequestParam(required = false) String agentId,
            @RequestParam(required = false) String mobile,
            @RequestParam(required = false) String name) {
        if (StringUtils.hasText(agentId) || StringUtils.hasText(mobile) || StringUtils.hasText(name)) {
            return ResponseEntity.ok(ApiResponse.success("Agent requests retrieved", 
                    agentService.getAgentRequestsByAgent(agentId, mobile, name)));
        }
        return ResponseEntity.ok(ApiResponse.success("All agent requests retrieved", 
                agentService.getAllAgentRequests()));
    }

    @GetMapping("/requests/agent/{agentId}")
    public ResponseEntity<ApiResponse<List<AgentRequest>>> getRequestsByAgent(@PathVariable String agentId) {
        return ResponseEntity.ok(ApiResponse.success("Agent requests retrieved", 
                agentService.getAgentRequestsByAgent(agentId, null, null)));
    }

    @GetMapping("/requests/{id}")
    public ResponseEntity<ApiResponse<AgentRequest>> getRequestById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success("Agent request retrieved", agentService.getAgentRequestById(id)));
    }

    @PostMapping("/requests")
    public ResponseEntity<ApiResponse<AgentRequest>> createRequest(@RequestBody AgentRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Agent request created", agentService.createAgentRequest(request)));
    }

    @PutMapping("/requests/{id}")
    public ResponseEntity<ApiResponse<AgentRequest>> updateRequest(@PathVariable String id, @RequestBody AgentRequest updates) {
        return ResponseEntity.ok(ApiResponse.success("Agent request updated", agentService.updateAgentRequest(id, updates)));
    }

    @PatchMapping("/requests/{id}/status")
    public ResponseEntity<ApiResponse<AgentRequest>> updateStatus(@PathVariable String id, @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "In Progress");
        return ResponseEntity.ok(ApiResponse.success("Status updated", agentService.updateAgentRequestStatus(id, status)));
    }

    @PatchMapping("/requests/{id}/assign")
    public ResponseEntity<ApiResponse<AgentRequest>> assignAgent(@PathVariable String id, @RequestBody Map<String, String> body) {
        String agentId = body.getOrDefault("agentId", "");
        AgentRequest updates = new AgentRequest();
        updates.setAssignedAgent(agentId);
        return ResponseEntity.ok(ApiResponse.success("Agent assigned", agentService.updateAgentRequest(id, updates)));
    }

    @PutMapping("/requests/{id}/progress")
    public ResponseEntity<ApiResponse<AgentRequest>> updateProgress(@PathVariable String id, @RequestBody Map<String, String> body) {
        String progressJson = body.getOrDefault("progress", "{}");
        return ResponseEntity.ok(ApiResponse.success("Progress updated", agentService.updateAgentRequestProgress(id, progressJson)));
    }

    @GetMapping("/farmer-crop-needs")
    public ResponseEntity<ApiResponse<List<FarmerCropNeed>>> getAllFarmerCropNeeds(
            @RequestParam(required = false) String farmerId,
            @RequestParam(required = false) String mobile,
            Authentication authentication) {
        boolean isAgentOrAdmin = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_AGENT".equals(a.getAuthority()) || "ROLE_ADMIN".equals(a.getAuthority()));
        if (!isAgentOrAdmin && authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser actor) {
            String ownId = actor.id() != null ? String.valueOf(actor.id()) : "";
            return ResponseEntity.ok(ApiResponse.success("User crop needs retrieved",
                    agentService.getFarmerCropNeedsByUserIdOrMobile(ownId, actor.mobile())));
        }
        if (StringUtils.hasText(farmerId) || StringUtils.hasText(mobile)) {
            return ResponseEntity.ok(ApiResponse.success("User crop needs retrieved",
                    agentService.getFarmerCropNeedsByUserIdOrMobile(farmerId, mobile)));
        }
        return ResponseEntity.ok(ApiResponse.success("Crop needs retrieved", agentService.getAllFarmerCropNeeds()));
    }

    @GetMapping("/farmer-crop-needs/user/{userId}")
    public ResponseEntity<ApiResponse<List<FarmerCropNeed>>> getFarmerCropNeedsByUserId(@PathVariable String userId) {
        return ResponseEntity.ok(ApiResponse.success("Farmer crop needs retrieved", 
                agentService.getFarmerCropNeedsByUserId(userId)));
    }

    @GetMapping("/farmer-crop-needs/farmer/{mobile}")
    public ResponseEntity<ApiResponse<List<FarmerCropNeed>>> getFarmerCropNeedsByMobile(@PathVariable String mobile) {
        return ResponseEntity.ok(ApiResponse.success("Farmer crop needs retrieved", 
                agentService.getFarmerCropNeedsByFarmerMobile(mobile)));
    }

    @PostMapping("/farmer-crop-needs")
    public ResponseEntity<ApiResponse<FarmerCropNeed>> createFarmerCropNeed(@RequestBody FarmerCropNeed need) {
        return ResponseEntity.ok(ApiResponse.success("Crop need created", agentService.createFarmerCropNeed(need)));
    }

    @DeleteMapping("/farmer-crop-needs/{id}")
    public ResponseEntity<ApiResponse<String>> deleteFarmerCropNeed(@PathVariable String id) {
        agentService.deleteFarmerCropNeed(id);
        return ResponseEntity.ok(ApiResponse.success("Crop need deleted", id));
    }

    @GetMapping("/applications")
    public ResponseEntity<ApiResponse<List<AgentApplication>>> getAllApplications() {
        return ResponseEntity.ok(ApiResponse.success("Applications retrieved", agentService.getAllAgentApplications()));
    }

    @PostMapping("/applications")
    public ResponseEntity<ApiResponse<AgentApplication>> submitApplication(@RequestBody AgentApplication app) {
        return ResponseEntity.ok(ApiResponse.success("Application submitted", agentService.createAgentApplication(app)));
    }

    @PatchMapping("/applications/{id}/status")
    public ResponseEntity<ApiResponse<AgentApplication>> updateApplicationStatus(@PathVariable String id, @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "Approved");
        return ResponseEntity.ok(ApiResponse.success("Application status updated", agentService.updateAgentApplicationStatus(id, status)));
    }
}
