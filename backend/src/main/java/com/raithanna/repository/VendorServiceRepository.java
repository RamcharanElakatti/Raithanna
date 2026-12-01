package com.raithanna.repository;

import com.raithanna.entity.VendorService;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VendorServiceRepository extends JpaRepository<VendorService, String> {
    List<VendorService> findByServiceType(String serviceType);
    List<VendorService> findByVendorId(String vendorId);
    List<VendorService> findByVendorPhone(String vendorPhone);
    List<VendorService> findByServiceTypeAndStatus(String serviceType, String status);

    List<VendorService> findByServiceTypeOrderByCreatedAtDesc(String serviceType);
    List<VendorService> findByVendorIdOrderByCreatedAtDesc(String vendorId);
    List<VendorService> findByVendorPhoneOrderByCreatedAtDesc(String vendorPhone);
    List<VendorService> findByVendorIdOrVendorPhoneOrderByCreatedAtDesc(String vendorId, String vendorPhone);

    @Query("SELECT v FROM VendorService v WHERE (:type IS NULL OR :type = '' OR UPPER(v.serviceType) = UPPER(:type)) AND ((:vendorId IS NOT NULL AND :vendorId != '' AND (v.vendorId = :vendorId OR v.vendorId LIKE CONCAT('%', :vendorId, '%'))) OR (:phone IS NOT NULL AND :phone != '' AND (v.vendorPhone = :phone OR v.contactNumber = :phone))) ORDER BY v.createdAt DESC")
    List<VendorService> findByVendorAndOptionalType(@Param("type") String type, @Param("vendorId") String vendorId, @Param("phone") String phone);

    @Query("SELECT v FROM VendorService v WHERE (:type IS NULL OR :type = '' OR UPPER(v.serviceType) = UPPER(:type)) ORDER BY v.createdAt DESC")
    List<VendorService> findAllByOptionalType(@Param("type") String type);
}
