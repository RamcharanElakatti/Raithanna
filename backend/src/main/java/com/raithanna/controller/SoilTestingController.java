package com.raithanna.controller;

import com.raithanna.dto.ApiResponse;
import com.raithanna.entity.SoilTestReport;
import com.raithanna.entity.SoilTestRequest;
import com.raithanna.security.AuthenticatedUser;
import com.raithanna.service.SoilTestingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/soil-tests")
@CrossOrigin(originPatterns = "*")
public class SoilTestingController {

    @Autowired
    private SoilTestingService soilTestingService;

    @GetMapping("/requests")
    public ResponseEntity<ApiResponse<List<SoilTestRequest>>> getAllRequests() {
        return ResponseEntity.ok(ApiResponse.success("Soil test requests retrieved", soilTestingService.getAllRequests()));
    }

    @GetMapping("/requests/farmer/{farmerPhone}")
    public ResponseEntity<ApiResponse<List<SoilTestRequest>>> getRequestsByFarmer(@PathVariable String farmerPhone) {
        return ResponseEntity.ok(ApiResponse.success("Farmer soil requests retrieved", soilTestingService.getRequestsByFarmer(farmerPhone)));
    }

    @PostMapping("/requests")
    public ResponseEntity<ApiResponse<SoilTestRequest>> createRequest(@RequestBody SoilTestRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Soil test request created", soilTestingService.addRequest(request)));
    }

    @PutMapping("/requests/{id}/accept")
    public ResponseEntity<ApiResponse<SoilTestRequest>> acceptRequest(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {
        String testerId = body != null ? body.get("testerId") : null;
        if ((testerId == null || testerId.isBlank()) && authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser actor) {
            testerId = String.valueOf(actor.id());
        }
        return ResponseEntity.ok(ApiResponse.success("Request accepted", soilTestingService.acceptRequest(id, testerId)));
    }

    @PutMapping("/requests/{id}/reject")
    public ResponseEntity<ApiResponse<SoilTestRequest>> rejectRequest(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {
        String testerId = body != null ? body.get("testerId") : null;
        if ((testerId == null || testerId.isBlank()) && authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser actor) {
            testerId = String.valueOf(actor.id());
        }
        return ResponseEntity.ok(ApiResponse.success("Request rejected", soilTestingService.rejectRequest(id, testerId)));
    }

    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<List<SoilTestReport>>> getAllReports() {
        return ResponseEntity.ok(ApiResponse.success("Soil test reports retrieved", soilTestingService.getAllReports()));
    }

    @PostMapping("/reports")
    public ResponseEntity<ApiResponse<SoilTestReport>> createReport(@RequestBody SoilTestReport report) {
        return ResponseEntity.ok(ApiResponse.success("Soil test report created", soilTestingService.addReport(report)));
    }

    @PatchMapping("/reports/{reportId}/document")
    public ResponseEntity<ApiResponse<SoilTestReport>> updateReportDocument(
            @PathVariable String reportId,
            @RequestBody Map<String, String> document) {
        SoilTestReport updatedReport = soilTestingService.updateReportDocument(
                reportId,
                document.get("documentUrl"),
                document.get("documentName"));
        return ResponseEntity.ok(ApiResponse.success("Soil test report document updated", updatedReport));
    }
}
