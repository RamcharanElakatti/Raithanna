package com.raithanna.service;

import com.raithanna.entity.DailyUpdate;
import com.raithanna.exception.ResourceNotFoundException;
import com.raithanna.repository.DailyUpdateRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class DailyUpdateService {

    @Autowired
    private DailyUpdateRepository dailyUpdateRepository;

    public List<DailyUpdate> getAllUpdates() {
        return dailyUpdateRepository.findAllByOrderByCreatedAtDesc();
    }

    public DailyUpdate addUpdate(DailyUpdate update) {
        if (update.getCreatedAt() == null) update.setCreatedAt(LocalDateTime.now());
        return dailyUpdateRepository.save(update);
    }

    public void deleteUpdate(Long id) {
        DailyUpdate existing = dailyUpdateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Daily update not found with id: " + id));
        dailyUpdateRepository.delete(existing);
    }
}
