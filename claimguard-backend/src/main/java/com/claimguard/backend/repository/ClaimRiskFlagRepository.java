package com.claimguard.backend.repository;

import com.claimguard.backend.entity.ClaimRiskFlag;
import com.claimguard.backend.entity.DenialRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClaimRiskFlagRepository extends JpaRepository<ClaimRiskFlag, Long> {

    List<ClaimRiskFlag> findByClaimId(Long claimId);

    boolean existsByDenialRuleId(Long denialRuleId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update ClaimRiskFlag flag
            set flag.denialRule = :replacement
            where flag.denialRule.id = :originalId and flag.claim.clinic.id = :clinicId
            """)
    void reassignRule(@Param("clinicId") Long clinicId,
                      @Param("originalId") Long originalId,
                      @Param("replacement") DenialRule replacement);
}