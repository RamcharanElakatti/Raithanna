package com.raithanna.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "daily_updates")
public class DailyUpdate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String expertName;

    @Column(length = 50)
    private String date;

    @Column(columnDefinition = "TEXT")
    private String weatherAlert;

    @Column(columnDefinition = "TEXT")
    private String cropAdvisory;

    @Column(columnDefinition = "TEXT")
    private String generalAdvisory;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String marketPricesJson;

    private LocalDateTime createdAt = LocalDateTime.now();

    public DailyUpdate() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getExpertName() { return expertName; }
    public void setExpertName(String expertName) { this.expertName = expertName; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public String getWeatherAlert() { return weatherAlert; }
    public void setWeatherAlert(String weatherAlert) { this.weatherAlert = weatherAlert; }

    public String getCropAdvisory() { return cropAdvisory; }
    public void setCropAdvisory(String cropAdvisory) { this.cropAdvisory = cropAdvisory; }

    public String getGeneralAdvisory() { return generalAdvisory; }
    public void setGeneralAdvisory(String generalAdvisory) { this.generalAdvisory = generalAdvisory; }

    public String getMarketPricesJson() { return marketPricesJson; }
    public void setMarketPricesJson(String marketPricesJson) { this.marketPricesJson = marketPricesJson; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
