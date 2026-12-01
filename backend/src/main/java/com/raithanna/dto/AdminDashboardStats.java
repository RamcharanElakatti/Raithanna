package com.raithanna.dto;

import java.util.Map;

public class AdminDashboardStats {
    private long totalUsers;
    private long totalFarmers;
    private long totalVendors;
    private long totalAgents;
    private long totalLandListings;
    private long totalCropListings;
    private long totalSoilTests;
    private long totalDiseaseRequests;
    private Map<String, Long> userRolesBreakdown;
    private Map<String, Long> vendorApprovalBreakdown;

    public AdminDashboardStats() {}

    public long getTotalUsers() { return totalUsers; }
    public void setTotalUsers(long totalUsers) { this.totalUsers = totalUsers; }

    public long getTotalFarmers() { return totalFarmers; }
    public void setTotalFarmers(long totalFarmers) { this.totalFarmers = totalFarmers; }

    public long getTotalVendors() { return totalVendors; }
    public void setTotalVendors(long totalVendors) { this.totalVendors = totalVendors; }

    public long getTotalAgents() { return totalAgents; }
    public void setTotalAgents(long totalAgents) { this.totalAgents = totalAgents; }

    public long getTotalLandListings() { return totalLandListings; }
    public void setTotalLandListings(long totalLandListings) { this.totalLandListings = totalLandListings; }

    public long getTotalCropListings() { return totalCropListings; }
    public void setTotalCropListings(long totalCropListings) { this.totalCropListings = totalCropListings; }

    public long getTotalSoilTests() { return totalSoilTests; }
    public void setTotalSoilTests(long totalSoilTests) { this.totalSoilTests = totalSoilTests; }

    public long getTotalDiseaseRequests() { return totalDiseaseRequests; }
    public void setTotalDiseaseRequests(long totalDiseaseRequests) { this.totalDiseaseRequests = totalDiseaseRequests; }

    public Map<String, Long> getUserRolesBreakdown() { return userRolesBreakdown; }
    public void setUserRolesBreakdown(Map<String, Long> userRolesBreakdown) { this.userRolesBreakdown = userRolesBreakdown; }

    public Map<String, Long> getVendorApprovalBreakdown() { return vendorApprovalBreakdown; }
    public void setVendorApprovalBreakdown(Map<String, Long> vendorApprovalBreakdown) { this.vendorApprovalBreakdown = vendorApprovalBreakdown; }
}
