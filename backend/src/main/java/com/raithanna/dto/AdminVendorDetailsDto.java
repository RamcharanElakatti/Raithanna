package com.raithanna.dto;

import com.raithanna.entity.*;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class AdminVendorDetailsDto {
    private User vendor;
    private List<VendorService> services = List.of();
    private List<BusinessListing> listings = List.of();
    private List<LandListing> landListings = List.of();
    private List<BuyerOrder> orders = List.of();
    private List<CropDiseaseReport> diseaseReports = List.of();
    private List<SoilTestRequest> soilTestRequests = List.of();
    private List<AgentRequest> agentRequests = List.of();
    private List<MachineryRequest> machineryRequests = List.of();
    private List<FarmVisitRequest> farmVisits = List.of();
    private Map<String, Long> counts = new LinkedHashMap<>();

    public User getVendor() {
        return vendor;
    }

    public void setVendor(User vendor) {
        this.vendor = vendor;
    }

    public List<VendorService> getServices() {
        return services;
    }

    public void setServices(List<VendorService> services) {
        this.services = services;
    }

    public List<BusinessListing> getListings() {
        return listings;
    }

    public void setListings(List<BusinessListing> listings) {
        this.listings = listings;
    }

    public List<LandListing> getLandListings() {
        return landListings;
    }

    public void setLandListings(List<LandListing> landListings) {
        this.landListings = landListings;
    }

    public List<BuyerOrder> getOrders() {
        return orders;
    }

    public void setOrders(List<BuyerOrder> orders) {
        this.orders = orders;
    }

    public List<CropDiseaseReport> getDiseaseReports() {
        return diseaseReports;
    }

    public void setDiseaseReports(List<CropDiseaseReport> diseaseReports) {
        this.diseaseReports = diseaseReports;
    }

    public List<SoilTestRequest> getSoilTestRequests() {
        return soilTestRequests;
    }

    public void setSoilTestRequests(List<SoilTestRequest> soilTestRequests) {
        this.soilTestRequests = soilTestRequests;
    }

    public List<AgentRequest> getAgentRequests() {
        return agentRequests;
    }

    public void setAgentRequests(List<AgentRequest> agentRequests) {
        this.agentRequests = agentRequests;
    }

    public List<MachineryRequest> getMachineryRequests() {
        return machineryRequests;
    }

    public void setMachineryRequests(List<MachineryRequest> machineryRequests) {
        this.machineryRequests = machineryRequests;
    }

    public List<FarmVisitRequest> getFarmVisits() {
        return farmVisits;
    }

    public void setFarmVisits(List<FarmVisitRequest> farmVisits) {
        this.farmVisits = farmVisits;
    }

    public Map<String, Long> getCounts() {
        return counts;
    }

    public void setCounts(Map<String, Long> counts) {
        this.counts = counts;
    }
}
