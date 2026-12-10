package com.claimguard.backend.repository;

import com.claimguard.backend.entity.ClaimDiagnosisCode;
import com.claimguard.backend.entity.DiagnosisCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClaimDiagnosisCodeRepository extends JpaRepository<ClaimDiagnosisCode, Long> {

    List<ClaimDiagnosisCode> findByClaimId(Long claimId);

    boolean existsByDiagnosisCode_Id(Long diagnosisCodeId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update ClaimDiagnosisCode row
            set row.diagnosisCode = :replacement
            where row.diagnosisCode.id = :originalId and row.claim.clinic.id = :clinicId
            """)
    void reassignCode(@Param("clinicId") Long clinicId,
                      @Param("originalId") Long originalId,
                      @Param("replacement") DiagnosisCode replacement);
}