package com.ntk.callshield;

import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.telecom.Call;
import android.telecom.CallScreeningService;
import androidx.annotation.NonNull;
import java.util.HashSet;
import java.util.Set;

/**
 * Native Android CallScreeningService for NTK CallShield (API 29+).
 * Screens incoming calls on-device in milliseconds against the synced local blocklist
 * and carrier STIR/SHAKEN verification status while strictly obeying Android OS
 * CallResponse invariants.
 */
public class NtkCallScreeningService extends CallScreeningService {

    public static final String PREFS_NAME = "ntk_callshield_native_prefs";
    public static final String KEY_BLOCKED_NUMBERS = "blocked_numbers";
    public static final String KEY_MASTER_ENABLED = "master_enabled";

    @Override
    public void onScreenCall(@NonNull Call.Details callDetails) {
        if (callDetails.getCallDirection() != Call.Details.DIRECTION_INCOMING) {
            respondToCall(callDetails, new CallResponse.Builder().build());
            return;
        }

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        boolean masterEnabled = prefs.getBoolean(KEY_MASTER_ENABLED, true);
        if (!masterEnabled) {
            respondToCall(callDetails, new CallResponse.Builder().build());
            return;
        }

        Uri handle = callDetails.getHandle();
        String rawNumber = handle != null ? handle.getSchemeSpecificPart() : "";
        String normalized = normalizeNumber(rawNumber);

        Set<String> blockedSet = prefs.getStringSet(KEY_BLOCKED_NUMBERS, new HashSet<>());
        boolean isBlocked = blockedSet != null && blockedSet.contains(normalized);

        boolean isSpoofFailed = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            int verificationStatus = callDetails.getCallerNumberVerificationStatus();
            isSpoofFailed = verificationStatus == android.telecom.Connection.VERIFICATION_STATUS_FAILED;
        }

        CallResponse.Builder response = new CallResponse.Builder();
        if (isBlocked) {
            // Strict OS invariant: rejectCall/skipCallLog/skipNotification only when disallowCall=true,
            // and never combine silenceCall=true with disallowCall=true.
            response
                .setDisallowCall(true)
                .setRejectCall(true)
                .setSkipCallLog(false)
                .setSkipNotification(true);
        } else if (isSpoofFailed) {
            // Silence spoofed callers without disallowing so user can review calmly.
            response
                .setDisallowCall(false)
                .setSilenceCall(true);
        }

        respondToCall(callDetails, response.build());
    }

    private String normalizeNumber(String input) {
        if (input == null || input.trim().isEmpty()) {
            return "PRIVATE";
        }
        String digits = input.replaceAll("[^0-9+]", "");
        if (digits.startsWith("+")) {
            return digits;
        }
        if (digits.length() == 10) {
            return "+1" + digits;
        }
        if (digits.length() == 11 && digits.startsWith("1")) {
            return "+" + digits;
        }
        return "+" + digits;
    }
}
