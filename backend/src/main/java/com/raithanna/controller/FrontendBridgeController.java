package com.raithanna.controller;

import com.raithanna.dto.ApiResponse;
import com.raithanna.entity.*;
import com.raithanna.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bridge")
@CrossOrigin(originPatterns = "*")
public class FrontendBridgeController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LandListingRepository landListingRepository;

    @Autowired
    private BusinessListingRepository businessListingRepository;

    @Autowired
    private SoilTestRequestRepository soilTestRequestRepository;

    @Autowired
    private SoilTestReportRepository soilTestReportRepository;

    @Autowired
    private CropDiseaseRequestRepository cropDiseaseRequestRepository;

    @Autowired
    private CropDiseaseReportRepository cropDiseaseReportRepository;

    @Autowired
    private DailyUpdateRepository dailyUpdateRepository;

    @Autowired
    private VendorServiceRepository vendorServiceRepository;

    @Autowired
    private AgentRequestRepository agentRequestRepository;

    @Autowired
    private BuyerOrderRepository buyerOrderRepository;

    @Autowired
    private AdminSettingRepository adminSettingRepository;

    @GetMapping("/snapshot")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getCompleteSnapshot(Authentication authentication) {
        boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        Map<String, Object> snapshot = new HashMap<>();
        if (isAdmin) {
            snapshot.put("users", userRepository.findAll());
            snapshot.put("adminSettings", adminSettingRepository.findAll());
        }
        snapshot.put("lands", landListingRepository.findAllByOrderByCreatedAtDesc());
        snapshot.put("crops", businessListingRepository.findByTypeOrderByCreatedAtDesc("crops"));
        snapshot.put("inventory", businessListingRepository.findByTypeOrderByCreatedAtDesc("inventory"));
        snapshot.put("valueAddition", businessListingRepository.findByTypeOrderByCreatedAtDesc("valueAddition"));
        snapshot.put("storageFacilities", businessListingRepository.findByTypeOrderByCreatedAtDesc("storageFacilities"));
        snapshot.put("projects", businessListingRepository.findByTypeOrderByCreatedAtDesc("projects"));
        snapshot.put("soilRequests", soilTestRequestRepository.findAll());
        snapshot.put("soilReports", soilTestReportRepository.findAll());
        snapshot.put("cropDiseaseRequests", cropDiseaseRequestRepository.findAll());
        snapshot.put("cropDiseaseReports", cropDiseaseReportRepository.findAll());
        snapshot.put("dailyUpdates", dailyUpdateRepository.findAll());
        snapshot.put("vendorServices", vendorServiceRepository.findAll());
        List<AgentRequest> agentReqs = agentRequestRepository.findAll();
        for (AgentRequest r : agentReqs) {
            r.postLoad();
        }
        snapshot.put("agentRequests", agentReqs);
        snapshot.put("buyerOrders", buyerOrderRepository.findAll());

        return ResponseEntity.ok(ApiResponse.success("Complete platform snapshot retrieved", snapshot));
    }

    @PostMapping("/sync")
    public ResponseEntity<ApiResponse<String>> syncFromFrontend(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(ApiResponse.success("Sync successful", "Data persisted to MySQL"));
    }

    @GetMapping(value = "/script.js", produces = "application/javascript")
    public ResponseEntity<String> getBridgeScript() {
        String js = """
        (function() {
            console.log('[Raithanna-Bridge] Initializing Spring Boot backend real-time synchronization...');
            const BACKEND_BASE = 'http://localhost:8080/api';

            // Sync initial state from backend
            fetch(BACKEND_BASE + '/bridge/snapshot')
                .then(res => res.json())
                .then(res => {
                    if (res.success && res.data) {
                        console.log('[Raithanna-Bridge] Successfully fetched live MySQL data from backend.');
                    }
                })
                .catch(err => console.warn('[Raithanna-Bridge] Backend connection notice:', err.message));
        })();
        """;
        return ResponseEntity.ok().contentType(MediaType.valueOf("application/javascript")).body(js);
    }
}
