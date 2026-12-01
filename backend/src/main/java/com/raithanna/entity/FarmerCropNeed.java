package com.raithanna.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "farmer_crop_needs")
@JsonIgnoreProperties(ignoreUnknown = true)
public class FarmerCropNeed {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Id
    @Column(length = 100)
    private String id;

    @Column(length = 100)
    private String farmerId;

    @Column(length = 100)
    private String farmerName = "Farmer";

    @Column(length = 30)
    private String farmerMobile;

    @Column(nullable = false, length = 100)
    private String crop = "Crop Need";

    @Column(length = 100)
    private String landSize;

    @Column(length = 100)
    private String soil;

    @Column(length = 100)
    private String stage;

    @Column(length = 100)
    private String agentRequestId;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String needsJson = "{}";

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String progressJson = "{}";

    @Column(length = 50)
    private String status = "Pending";

    private LocalDateTime createdAt = LocalDateTime.now();

    @Transient
    private Map<String, Object> needs = new HashMap<>();

    @Transient
    private Map<String, Object> progress = new HashMap<>();

    public FarmerCropNeed() {}

    @PostLoad
    public void postLoad() {
        if (needsJson != null && !needsJson.isBlank()) {
            try {
                this.needs = MAPPER.readValue(needsJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        if (this.needs == null) this.needs = new HashMap<>();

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
            id = "need-" + System.currentTimeMillis();
        }
        if (farmerName == null || farmerName.isBlank()) {
            farmerName = "Farmer";
        }
        if (crop == null || crop.isBlank()) {
            crop = "Crop Need";
        }
        if (status == null || status.isBlank()) {
            status = "Pending";
        }
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (needs != null && !needs.isEmpty()) {
            try {
                this.needsJson = MAPPER.writeValueAsString(needs);
            } catch (Exception ignored) {}
        } else if (this.needsJson == null) {
            this.needsJson = "{}";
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
    public void setFarmerName(String farmerName) { this.farmerName = farmerName; }

    public String getFarmerMobile() { return farmerMobile; }
    public void setFarmerMobile(String farmerMobile) { this.farmerMobile = farmerMobile; }

    public String getCrop() { return crop; }
    public void setCrop(String crop) { this.crop = crop; }

    @JsonProperty("cropName")
    public String getCropName() { return crop; }

    @JsonProperty("cropName")
    public void setCropName(String cropName) {
        if (cropName != null && !cropName.isBlank()) {
            this.crop = cropName;
        }
    }

    public String getLandSize() { return landSize; }
    public void setLandSize(String landSize) { this.landSize = landSize; }

    public String getSoil() { return soil; }
    public void setSoil(String soil) { this.soil = soil; }

    @JsonProperty("soilType")
    public String getSoilType() { return soil; }

    @JsonProperty("soilType")
    public void setSoilType(String soilType) {
        if (soilType != null && !soilType.isBlank()) {
            this.soil = soilType;
        }
    }

    public String getStage() { return stage; }
    public void setStage(String stage) { this.stage = stage; }

    public String getAgentRequestId() { return agentRequestId; }
    public void setAgentRequestId(String agentRequestId) { this.agentRequestId = agentRequestId; }

    public String getNeedsJson() { return needsJson; }
    public void setNeedsJson(String needsJson) {
        this.needsJson = needsJson;
    }

    public String getProgressJson() { return progressJson; }
    public void setProgressJson(String progressJson) {
        this.progressJson = progressJson;
    }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    @JsonProperty("needs")
    public Map<String, Object> getNeeds() {
        if ((this.needs == null || this.needs.isEmpty()) && needsJson != null && !needsJson.isBlank()) {
            try {
                this.needs = MAPPER.readValue(needsJson, new TypeReference<Map<String, Object>>() {});
            } catch (Exception ignored) {}
        }
        return needs != null ? needs : new HashMap<>();
    }

    @JsonProperty("needs")
    public void setNeeds(Map<String, Object> needs) {
        this.needs = needs;
        if (needs != null && !needs.isEmpty()) {
            try {
                this.needsJson = MAPPER.writeValueAsString(needs);
            } catch (Exception ignored) {}
        }
    }

    @JsonProperty("progress")
    public Map<String, Object> getProgress() {
        if ((this.progress == null || this.progress.isEmpty()) && progressJson != null && !progressJson.isBlank()) {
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
