package com.raithanna.repository;

import com.raithanna.entity.BuyerOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BuyerOrderRepository extends JpaRepository<BuyerOrder, String> {
    List<BuyerOrder> findByBuyerPhone(String buyerPhone);
    List<BuyerOrder> findByListingId(String listingId);
    List<BuyerOrder> findAllByOrderByCreatedAtDesc();
}
