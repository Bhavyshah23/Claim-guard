package com.claimguard.backend.repository;

import com.claimguard.backend.entity.ClaimProcedureCode;
import com.claimguard.backend.entity.ProcedureCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClaimProcedureCodeRepository extends JpaRepository<ClaimProcedureCode, Long> {

    List<ClaimProcedureCode> findByClaimId(Long claimId);

    boolean existsByProcedureCode_Id(Long procedureCodeId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update ClaimProcedureCode row
            set row.procedureCode = :replacement
            where row.procedureCode.id = :originalId and row.claim.clinic.id = :clinicId
            """)
    void reassignCode(@Param("clinicId") Long clinicId,
                      @Param("originalId") Long originalId,
                      @Param("replacement") ProcedureCode replacement);
}