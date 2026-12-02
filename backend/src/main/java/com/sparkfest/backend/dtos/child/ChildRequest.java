package com.sparkfest.backend.dtos.child;

import com.sparkfest.backend.models.Language;
import jakarta.validation.constraints.*;

/** Create or update a child profile. No credentials: profiles are picked, not logged into. */
public record ChildRequest(
        @NotBlank(message = "name is required") @Size(max = 60, message = "name is too long") String name,
        @Min(value = 2, message = "age must be 2–12") @Max(value = 12, message = "age must be 2–12") Short age,
        @Size(max = 32) String avatar,
        Language language,
        @DecimalMin(value = "0.5", message = "speechRate must be 0.5–1.5")
        @DecimalMax(value = "1.5", message = "speechRate must be 0.5–1.5") Double speechRate) {
}
