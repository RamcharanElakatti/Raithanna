package com.raithanna.dto;

import java.util.List;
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
    private long serviceProviders;
    private long storageProviders;
    private long pendingRequests;
    private long activeDeals;
    private long totalEnquiries;
    private long verifiedUsers;
    private Map<String, Long> userRolesBreakdown;
    private Map<String, Long> vendorApprovalBreakdown;
    private Map<String, Long> userDistribution;
    private List<Map<String, Object>> monthlyGrowth;
    private List<Map<String, Object>> recentActivities;
    private List<Map<String, Object>> pendingApprovals;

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

    public long getServiceProviders() { return serviceProviders; }
    public void setServiceProviders(long serviceProviders) { this.serviceProviders = serviceProviders; }

    public long getStorageProviders() { return storageProviders; }
    public void setStorageProviders(long storageProviders) { this.storageProviders = storageProviders; }

    public long getPendingRequests() { return pendingRequests; }
    public void setPendingRequests(long pendingRequests) { this.pendingRequests = pendingRequests; }

    public long getActiveDeals() { return activeDeals; }
    public void setActiveDeals(long activeDeals) { this.activeDeals = activeDeals; }

    public long getTotalEnquiries() { return totalEnquiries; }
    public void setTotalEnquiries(long totalEnquiries) { this.totalEnquiries = totalEnquiries; }

    public long getVerifiedUsers() { return verifiedUsers; }
    public void setVerifiedUsers(long verifiedUsers) { this.verifiedUsers = verifiedUsers; }

    public Map<String, Long> getUserRolesBreakdown() { return userRolesBreakdown; }
    public void setUserRolesBreakdown(Map<String, Long> userRolesBreakdown) { this.userRolesBreakdown = userRolesBreakdown; }

    public Map<String, Long> getVendorApprovalBreakdown() { return vendorApprovalBreakdown; }
    public void setVendorApprovalBreakdown(Map<String, Long> vendorApprovalBreakdown) { this.vendorApprovalBreakdown = vendorApprovalBreakdown; }

    public Map<String, Long> getUserDistribution() { return userDistribution; }
    public void setUserDistribution(Map<String, Long> userDistribution) { this.userDistribution = userDistribution; }

    public List<Map<String, Object>> getMonthlyGrowth() { return monthlyGrowth; }
    public void setMonthlyGrowth(List<Map<String, Object>> monthlyGrowth) { this.monthlyGrowth = monthlyGrowth; }

    public List<Map<String, Object>> getRecentActivities() { return recentActivities; }
    public void setRecentActivities(List<Map<String, Object>> recentActivities) { this.recentActivities = recentActivities; }

    public List<Map<String, Object>> getPendingApprovals() { return pendingApprovals; }
    public void setPendingApprovals(List<Map<String, Object>> pendingApprovals) { this.pendingApprovals = pendingApprovals; }
}
