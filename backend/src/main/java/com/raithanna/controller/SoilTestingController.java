package com.raithanna.controller;

import com.raithanna.dto.ApiResponse;
import com.raithanna.entity.SoilTestReport;
import com.raithanna.entity.SoilTestRequest;
import com.raithanna.service.SoilTestingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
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
    public ResponseEntity<ApiResponse<SoilTestRequest>> acceptRequest(@PathVariable String id, @RequestBody(required = false) Map<String, String> body) {
        String testerId = body != null ? body.getOrDefault("testerId", "tester-1") : "tester-1";
        return ResponseEntity.ok(ApiResponse.success("Request accepted", soilTestingService.acceptRequest(id, testerId)));
    }

    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<List<SoilTestReport>>> getAllReports() {
        return ResponseEntity.ok(ApiResponse.success("Soil test reports retrieved", soilTestingService.getAllReports()));
    }

    @PostMapping("/reports")
    public ResponseEntity<ApiResponse<SoilTestReport>> createReport(@RequestBody SoilTestReport report) {
        return ResponseEntity.ok(ApiResponse.success("Soil test report created", soilTestingService.addReport(report)));
    }
}
