package com.raithanna.service;

import com.raithanna.dto.AdminDashboardStats;
import com.raithanna.entity.AdminSetting;
import com.raithanna.entity.User;
import com.raithanna.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LandListingRepository landListingRepository;

    @Autowired
    private BusinessListingRepository businessListingRepository;

    @Autowired
    private SoilTestRequestRepository soilTestRequestRepository;

    @Autowired
    private CropDiseaseRequestRepository cropDiseaseRequestRepository;

    @Autowired
    private AdminSettingRepository adminSettingRepository;

    public AdminDashboardStats getDashboardStats() {
        AdminDashboardStats stats = new AdminDashboardStats();

        List<User> users = userRepository.findAll();
        stats.setTotalUsers(users.size());
        stats.setTotalFarmers(users.stream().filter(u -> "Farmer".equalsIgnoreCase(u.getRole())).count());
        stats.setTotalVendors(users.stream().filter(u -> "Vendor".equalsIgnoreCase(u.getRole())).count());
        stats.setTotalAgents(users.stream().filter(u -> "Agent".equalsIgnoreCase(u.getRole())).count());

        stats.setTotalLandListings(landListingRepository.count());
        stats.setTotalCropListings(businessListingRepository.findByType("crops").size());
        stats.setTotalSoilTests(soilTestRequestRepository.count());
        stats.setTotalDiseaseRequests(cropDiseaseRequestRepository.count());

        Map<String, Long> rolesMap = users.stream()
                .collect(Collectors.groupingBy(User::getRole, Collectors.counting()));
        stats.setUserRolesBreakdown(rolesMap);

        Map<String, Long> vendorApprovalMap = users.stream()
                .filter(u -> "Vendor".equalsIgnoreCase(u.getRole()))
                .collect(Collectors.groupingBy(u -> u.getVendorApprovalStatus() != null ? u.getVendorApprovalStatus() : "Pending", Collectors.counting()));
        stats.setVendorApprovalBreakdown(vendorApprovalMap);

        return stats;
    }

    public List<AdminSetting> getAllSettings() {
        return adminSettingRepository.findAll();
    }

    public String getSetting(String key) {
        return adminSettingRepository.findBySettingKey(key)
                .map(AdminSetting::getSettingValue)
                .orElse(null);
    }

    public AdminSetting saveSetting(String key, String value) {
        AdminSetting setting = adminSettingRepository.findBySettingKey(key)
                .orElse(new AdminSetting(key, value));
        setting.setSettingValue(value);
        setting.setUpdatedAt(LocalDateTime.now());
        return adminSettingRepository.save(setting);
    }
}
