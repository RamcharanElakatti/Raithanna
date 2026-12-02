package com.raithanna.controller;

import com.raithanna.dto.AdminDashboardStats;
import com.raithanna.dto.AdminVendorDetailsDto;
import com.raithanna.dto.ApiResponse;
import com.raithanna.entity.AdminSetting;
import com.raithanna.entity.User;
import com.raithanna.service.AdminService;
import com.raithanna.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(originPatterns = "*")
public class AdminController {

    @Autowired
    private AdminService adminService;

    @Autowired
    private UserService userService;

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<User>>> getAllUsers() {
        return ResponseEntity.ok(ApiResponse.success("Users retrieved", userService.getAllUsers()));
    }

    @GetMapping("/vendors/{id}/details")
    public ResponseEntity<ApiResponse<AdminVendorDetailsDto>> getVendorDetails(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Vendor details retrieved", adminService.getVendorDetails(id)));
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<ApiResponse<User>> updateUserStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        String status = body.getOrDefault("status", "Active");
        return ResponseEntity.ok(ApiResponse.success("User status updated", userService.updateUserStatus(id, status)));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<AdminDashboardStats>> getDashboard() {
        return ResponseEntity.ok(ApiResponse.success("Admin stats retrieved", adminService.getDashboardStats()));
    }

    @GetMapping("/settings")
    public ResponseEntity<ApiResponse<List<AdminSetting>>> getAllSettings() {
        return ResponseEntity.ok(ApiResponse.success("Settings retrieved", adminService.getAllSettings()));
    }

    @GetMapping("/settings/{key}")
    public ResponseEntity<ApiResponse<String>> getSetting(@PathVariable String key) {
        return ResponseEntity.ok(ApiResponse.success("Setting value retrieved", adminService.getSetting(key)));
    }

    @PostMapping("/settings")
    public ResponseEntity<ApiResponse<AdminSetting>> saveSetting(@RequestBody Map<String, String> body) {
        String key = body.get("key");
        String value = body.get("value");
        return ResponseEntity.ok(ApiResponse.success("Setting saved", adminService.saveSetting(key, value)));
    }
}
