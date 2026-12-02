package com.sparkfest.backend.dtos.exercise;

/** One level of an exercise, already resolved for the requested language. */
public record LevelResponse(int level, String label, String prompt, String text, String imageUrl) {
}
