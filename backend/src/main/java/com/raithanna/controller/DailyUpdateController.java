package com.raithanna.controller;

import com.raithanna.dto.ApiResponse;
import com.raithanna.entity.DailyUpdate;
import com.raithanna.service.DailyUpdateService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/daily-updates")
@CrossOrigin(originPatterns = "*")
public class DailyUpdateController {

    @Autowired
    private DailyUpdateService dailyUpdateService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<DailyUpdate>>> getAllUpdates() {
        return ResponseEntity.ok(ApiResponse.success("Daily updates retrieved", dailyUpdateService.getAllUpdates()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<DailyUpdate>> createUpdate(@RequestBody DailyUpdate update) {
        return ResponseEntity.ok(ApiResponse.success("Daily update posted", dailyUpdateService.addUpdate(update)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUpdate(@PathVariable Long id) {
        dailyUpdateService.deleteUpdate(id);
        return ResponseEntity.ok(ApiResponse.success("Daily update deleted", null));
    }
}
