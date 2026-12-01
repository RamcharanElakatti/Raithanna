package com.raithanna.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "agent_requests")
@JsonIgnoreProperties(ignoreUnknown = true)
public class AgentRequest {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Id
    @Column(length = 100)
    private String id;

    @Column(length = 100)
    private String farmerId;

    @Column(nullable = false, length = 100)
    private String farmerName = "Farmer";

    @Column(length = 30)
    private String farmerPhone;

    @Column(length = 100)
    private String crop = "Crop Need";

    @Column(length = 100)
    private String landArea;

    @Column(length = 255)
    private String location = "Pending";

    @Column(length = 255)
    private String serviceNeeded;

    @Column(length = 100)
    private String assignedAgent;

    @Column(length = 100)
    private String assignedVendor;

    @Column(length = 50)
    private String status = "New";

    @Column(length = 100)
    private String machine;

    @Column(length = 100)
    private String requestedDate;

    @Column(length = 100)
    private String duration;

    @Column(length = 100)
    private String budget;

    @Column(length = 100)
    private String category;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String notes;

    @Column
    private Boolean verified = false;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String requirementsJson = "[]";

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String requirementDetailsJson = "{}";

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String machineItemsJson;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String supplyItemsJson;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String notificationCountsJson = "{}";

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String needKeysByRequirementJson = "{}";

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String progressJson = "{}";

    @Column(length = 100)
    private String farmerCropNeedId;

    private LocalDateTime createdAt = LocalDateTime.now();

    @Transient
    private List<String> requirements = new ArrayList<>();

    @Transient
    private Map<String, Object> requirementDetails = new HashMap<>();

    @Transient
    private List<Map<String, Object>> machineItems;

    @Transient
    private Map<String, Object> supplyItems;

    @Transient
    private Map<String, Object> notificationCounts = new HashMap<>();

    @Transient
    private Map<String, Object> needKeysByRequirement = new HashMap<>();

    @Transient
    private Map<String, Object> progress = new HashMap<>();

    public AgentRequest() {}

    @PostLoad
    public void postLoad() {
        if (requirementsJson != null && !requirementsJson.isBlank()) {
            try {
                this.requirements = MAPPER.readValue(requirementsJson, new TypeReference<List<String>>() {});
            } catch (Exception ignored) {}
        }
        if (this.requirements == null) this.requirements = new ArrayList<>();

        if (requirementDetailsJson != null && !requirementDetailsJson.isBlank()) {
            try {
                this.requirementDetails = MAPPER.readValue(requirementDetailsJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        if (this.requirementDetails == null) this.requirementDetails = new HashMap<>();

        if (machineItemsJson != null && !machineItemsJson.isBlank()) {
            try {
                this.machineItems = MAPPER.readValue(machineItemsJson, new TypeReference<List<Map<String, Object>>>() {});
            } catch (Exception ignored) {}
        }
        if (this.machineItems == null) this.machineItems = new ArrayList<>();

        if (supplyItemsJson != null && !supplyItemsJson.isBlank()) {
            try {
                this.supplyItems = MAPPER.readValue(supplyItemsJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        if (this.supplyItems == null) this.supplyItems = new HashMap<>();

        if (notificationCountsJson != null && !notificationCountsJson.isBlank()) {
            try {
                this.notificationCounts = MAPPER.readValue(notificationCountsJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        if (this.notificationCounts == null) this.notificationCounts = new HashMap<>();

        if (needKeysByRequirementJson != null && !needKeysByRequirementJson.isBlank()) {
            try {
                this.needKeysByRequirement = MAPPER.readValue(needKeysByRequirementJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        if (this.needKeysByRequirement == null) this.needKeysByRequirement = new HashMap<>();

        if (progressJson != null && !progressJson.isBlank()) {
            try {
                this.progress = MAPPER.readValue(progressJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        if (this.progress == null) this.progress = new HashMap<>();
    }

    @PrePersist
    @PreUpdate
    public void prePersist() {
        if (id == null || id.isBlank()) {
            id = "REQ-" + System.currentTimeMillis();
        }
        if (farmerName == null || farmerName.isBlank()) {
            farmerName = "Farmer";
        }
        if (crop == null || crop.isBlank()) {
            crop = "Crop Support";
        }
        if (status == null || status.isBlank()) {
            status = "New";
        }
        if (location == null || location.isBlank()) {
            location = "Pending";
        }
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }

        if (requirements != null && !requirements.isEmpty()) {
            try {
                this.requirementsJson = MAPPER.writeValueAsString(requirements);
            } catch (Exception ignored) {}
        } else if (this.requirementsJson == null) {
            this.requirementsJson = "[]";
        }

        if (requirementDetails != null && !requirementDetails.isEmpty()) {
            try {
                this.requirementDetailsJson = MAPPER.writeValueAsString(requirementDetails);
            } catch (Exception ignored) {}
        } else if (this.requirementDetailsJson == null) {
            this.requirementDetailsJson = "{}";
        }

        if (machineItems != null) {
            try {
                this.machineItemsJson = MAPPER.writeValueAsString(machineItems);
            } catch (Exception ignored) {}
        } else if (this.machineItemsJson == null) {
            this.machineItemsJson = "[]";
        }

        if (supplyItems != null) {
            try {
                this.supplyItemsJson = MAPPER.writeValueAsString(supplyItems);
            } catch (Exception ignored) {}
        } else if (this.supplyItemsJson == null) {
            this.supplyItemsJson = "{}";
        }

        if (notificationCounts != null && !notificationCounts.isEmpty()) {
            try {
                this.notificationCountsJson = MAPPER.writeValueAsString(notificationCounts);
            } catch (Exception ignored) {}
        } else if (this.notificationCountsJson == null) {
            this.notificationCountsJson = "{}";
        }

        if (needKeysByRequirement != null && !needKeysByRequirement.isEmpty()) {
            try {
                this.needKeysByRequirementJson = MAPPER.writeValueAsString(needKeysByRequirement);
            } catch (Exception ignored) {}
        } else if (this.needKeysByRequirementJson == null) {
            this.needKeysByRequirementJson = "{}";
        }

        if (progress != null && !progress.isEmpty()) {
            try {
                this.progressJson = MAPPER.writeValueAsString(progress);
            } catch (Exception ignored) {}
        } else if (this.progressJson == null) {
            this.progressJson = "{}";
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getFarmerId() { return farmerId; }
    public void setFarmerId(String farmerId) { this.farmerId = farmerId; }

    public String getFarmerName() { return farmerName; }
    public void setFarmerName(String farmerName) {
        if (farmerName != null && !farmerName.isBlank()) this.farmerName = farmerName;
    }

    @JsonProperty("farmer")
    public String getFarmer() { return farmerName; }

    @JsonProperty("farmer")
    public void setFarmer(String farmer) {
        if (farmer != null && !farmer.isBlank()) this.farmerName = farmer;
    }

    public String getFarmerPhone() { return farmerPhone; }
    public void setFarmerPhone(String farmerPhone) {
        if (farmerPhone != null && !farmerPhone.isBlank()) this.farmerPhone = farmerPhone;
    }

    @JsonProperty("phone")
    public String getPhone() { return farmerPhone; }

    @JsonProperty("phone")
    public void setPhone(String phone) {
        if (phone != null && !phone.isBlank()) this.farmerPhone = phone;
    }

    public String getCrop() { return crop; }
    public void setCrop(String crop) { this.crop = crop; }

    public String getLandArea() { return landArea; }
    public void setLandArea(String landArea) { this.landArea = landArea; }

    @JsonProperty("farmSize")
    public String getFarmSize() { return landArea; }

    @JsonProperty("farmSize")
    public void setFarmSize(String farmSize) {
        if (farmSize != null && !farmSize.isBlank()) this.landArea = farmSize;
    }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getServiceNeeded() { return serviceNeeded; }
    public void setServiceNeeded(String serviceNeeded) { this.serviceNeeded = serviceNeeded; }

    public String getAssignedAgent() { return assignedAgent; }
    public void setAssignedAgent(String assignedAgent) { this.assignedAgent = assignedAgent; }

    @JsonProperty("agentId")
    public String getAgentId() { return assignedAgent; }

    @JsonProperty("agentId")
    public void setAgentId(String agentId) {
        if (agentId != null && !agentId.isBlank()) this.assignedAgent = agentId;
    }

    public String getAssignedVendor() { return assignedVendor; }
    public void setAssignedVendor(String assignedVendor) { this.assignedVendor = assignedVendor; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getMachine() { return machine; }
    public void setMachine(String machine) { this.machine = machine; }

    public String getRequestedDate() { return requestedDate; }
    public void setRequestedDate(String requestedDate) { this.requestedDate = requestedDate; }

    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }

    public String getBudget() { return budget; }
    public void setBudget(String budget) { this.budget = budget; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public Boolean getVerified() { return verified; }
    public void setVerified(Boolean verified) { this.verified = verified; }

    public String getRequirementsJson() { return requirementsJson; }
    public void setRequirementsJson(String requirementsJson) { this.requirementsJson = requirementsJson; }

    public String getRequirementDetailsJson() { return requirementDetailsJson; }
    public void setRequirementDetailsJson(String requirementDetailsJson) { this.requirementDetailsJson = requirementDetailsJson; }

    public String getNotificationCountsJson() { return notificationCountsJson; }
    public void setNotificationCountsJson(String notificationCountsJson) { this.notificationCountsJson = notificationCountsJson; }

    public String getNeedKeysByRequirementJson() { return needKeysByRequirementJson; }
    public void setNeedKeysByRequirementJson(String needKeysByRequirementJson) { this.needKeysByRequirementJson = needKeysByRequirementJson; }

    public String getProgressJson() { return progressJson; }
    public void setProgressJson(String progressJson) { this.progressJson = progressJson; }

    public String getFarmerCropNeedId() { return farmerCropNeedId; }
    public void setFarmerCropNeedId(String farmerCropNeedId) { this.farmerCropNeedId = farmerCropNeedId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    @JsonProperty("requirements")
    public List<String> getRequirements() {
        if ((requirements == null || requirements.isEmpty()) && requirementsJson != null && !requirementsJson.isBlank()) {
            try {
                this.requirements = MAPPER.readValue(requirementsJson, new TypeReference<List<String>>() {});
            } catch (Exception ignored) {}
        }
        return requirements != null ? requirements : new ArrayList<>();
    }

    @JsonProperty("requirements")
    public void setRequirements(List<String> requirements) {
        this.requirements = requirements;
        if (requirements != null && !requirements.isEmpty()) {
            try {
                this.requirementsJson = MAPPER.writeValueAsString(requirements);
            } catch (Exception ignored) {}
        }
    }

    @JsonProperty("requirementDetails")
    public Map<String, Object> getRequirementDetails() {
        if ((requirementDetails == null || requirementDetails.isEmpty()) && requirementDetailsJson != null && !requirementDetailsJson.isBlank()) {
            try {
                this.requirementDetails = MAPPER.readValue(requirementDetailsJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        return requirementDetails != null ? requirementDetails : new HashMap<>();
    }

    @JsonProperty("requirementDetails")
    public void setRequirementDetails(Map<String, Object> requirementDetails) {
        this.requirementDetails = requirementDetails;
        if (requirementDetails != null && !requirementDetails.isEmpty()) {
            try {
                this.requirementDetailsJson = MAPPER.writeValueAsString(requirementDetails);
            } catch (Exception ignored) {}
        }
    }

    @JsonProperty("machineItems")
    public List<Map<String, Object>> getMachineItems() {
        if ((machineItems == null || machineItems.isEmpty()) && machineItemsJson != null && !machineItemsJson.isBlank()) {
            try {
                this.machineItems = MAPPER.readValue(machineItemsJson, new TypeReference<List<Map<String, Object>>>() {});
            } catch (Exception ignored) {}
        }
        return machineItems;
    }

    @JsonProperty("machineItems")
    public void setMachineItems(List<Map<String, Object>> machineItems) {
        this.machineItems = machineItems;
        if (machineItems != null) {
            try {
                this.machineItemsJson = MAPPER.writeValueAsString(machineItems);
            } catch (Exception ignored) {}
        }
    }

    @JsonProperty("supplyItems")
    public Map<String, Object> getSupplyItems() {
        if ((supplyItems == null || supplyItems.isEmpty()) && supplyItemsJson != null && !supplyItemsJson.isBlank()) {
            try {
                this.supplyItems = MAPPER.readValue(supplyItemsJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        return supplyItems;
    }

    @JsonProperty("supplyItems")
    public void setSupplyItems(Map<String, Object> supplyItems) {
        this.supplyItems = supplyItems;
        if (supplyItems != null) {
            try {
                this.supplyItemsJson = MAPPER.writeValueAsString(supplyItems);
            } catch (Exception ignored) {}
        }
    }

    @JsonProperty("notificationCounts")
    public Map<String, Object> getNotificationCounts() {
        if ((notificationCounts == null || notificationCounts.isEmpty()) && notificationCountsJson != null && !notificationCountsJson.isBlank()) {
            try {
                this.notificationCounts = MAPPER.readValue(notificationCountsJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        return notificationCounts != null ? notificationCounts : new HashMap<>();
    }

    @JsonProperty("notificationCounts")
    public void setNotificationCounts(Map<String, Object> notificationCounts) {
        this.notificationCounts = notificationCounts;
        if (notificationCounts != null && !notificationCounts.isEmpty()) {
            try {
                this.notificationCountsJson = MAPPER.writeValueAsString(notificationCounts);
            } catch (Exception ignored) {}
        }
    }

    @JsonProperty("needKeysByRequirement")
    public Map<String, Object> getNeedKeysByRequirement() {
        if ((needKeysByRequirement == null || needKeysByRequirement.isEmpty()) && needKeysByRequirementJson != null && !needKeysByRequirementJson.isBlank()) {
            try {
                this.needKeysByRequirement = MAPPER.readValue(needKeysByRequirementJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        return needKeysByRequirement != null ? needKeysByRequirement : new HashMap<>();
    }

    @JsonProperty("needKeysByRequirement")
    public void setNeedKeysByRequirement(Map<String, Object> needKeysByRequirement) {
        this.needKeysByRequirement = needKeysByRequirement;
        if (needKeysByRequirement != null && !needKeysByRequirement.isEmpty()) {
            try {
                this.needKeysByRequirementJson = MAPPER.writeValueAsString(needKeysByRequirement);
            } catch (Exception ignored) {}
        }
    }

    @JsonProperty("progress")
    public Map<String, Object> getProgress() {
        if ((progress == null || progress.isEmpty()) && progressJson != null && !progressJson.isBlank()) {
            try {
                this.progress = MAPPER.readValue(progressJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        return progress != null ? progress : new HashMap<>();
    }

    @JsonProperty("progress")
    public void setProgress(Map<String, Object> progress) {
        this.progress = progress;
        if (progress != null && !progress.isEmpty()) {
            try {
                this.progressJson = MAPPER.writeValueAsString(progress);
            } catch (Exception ignored) {}
        }
    }
}
