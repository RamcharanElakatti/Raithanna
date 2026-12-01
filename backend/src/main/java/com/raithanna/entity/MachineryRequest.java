package com.raithanna.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "machinery_requests")
public class MachineryRequest {

    @Id
    @Column(length = 100)
    private String id;

    @Column(nullable = false, length = 100)
    private String farmerName;

    @Column(length = 20)
    private String farmerPhone;

    @Column(nullable = false, length = 100)
    private String machineryType;

    @Column(length = 50)
    private String acres;

    @Column(length = 50)
    private String date;

    @Column(length = 255)
    private String location;

    @Column(length = 50)
    private String status = "Pending";

    private LocalDateTime createdAt = LocalDateTime.now();

    public MachineryRequest() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getFarmerName() { return farmerName; }
    public void setFarmerName(String farmerName) { this.farmerName = farmerName; }

    public String getFarmerPhone() { return farmerPhone; }
    public void setFarmerPhone(String farmerPhone) { this.farmerPhone = farmerPhone; }

    public String getMachineryType() { return machineryType; }
    public void setMachineryType(String machineryType) { this.machineryType = machineryType; }

    public String getAcres() { return acres; }
    public void setAcres(String acres) { this.acres = acres; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
