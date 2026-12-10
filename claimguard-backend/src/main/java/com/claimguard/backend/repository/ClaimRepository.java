package com.claimguard.backend.repository;

import com.claimguard.backend.entity.Claim;
import com.claimguard.backend.entity.ClaimStatus;
import com.claimguard.backend.entity.Insurer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface ClaimRepository extends JpaRepository<Claim, Long> {

    // Tenant-scoped queries - every claim listing should filter by clinic
    List<Claim> findByClinicId(Long clinicId);

    List<Claim> findByClinic_IdAndClaimDoctors_Doctor_Id(Long clinicId, Long doctorId);

    List<Claim> findByClinicIdAndStatus(Long clinicId, ClaimStatus status);

    List<Claim> findByStatusIn(Collection<ClaimStatus> statuses);

    // Claims entered by a specific billing staff member
    List<Claim> findByCreatedByIdAndClinicId(Long userId, Long clinicId);

    boolean existsByPatientId(Long patientId);

    boolean existsByInsurerId(Long insurerId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update Claim c
            set c.insurer = :replacement
            where c.clinic.id = :clinicId and c.insurer.id = :originalId
            """)
    void reassignInsurer(@Param("clinicId") Long clinicId,
                         @Param("originalId") Long originalId,
                         @Param("replacement") Insurer replacement);
}