package com.ntk.callshield;

import android.Manifest;
import android.app.Activity;
import android.app.role.RoleManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.HashSet;
import java.util.Set;

/**
 * Capacitor native bridge plugin for NTK CallShield Android telecom roles,
 * overlay permissions, and on-device blocklist sync to NtkCallScreeningService.
 */
@CapacitorPlugin(name = "CallShieldNative")
public class CallShieldNativePlugin extends Plugin {

    @PluginMethod
    public void getPermissionStatus(PluginCall call) {
        Context context = getContext();
        RoleManager roleManager = (RoleManager) context.getSystemService(Context.ROLE_SERVICE);
        boolean roleAvailable = roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_CALL_SCREENING);
        boolean hasRole = roleAvailable && roleManager.isRoleHeld(RoleManager.ROLE_CALL_SCREENING);
        boolean hasOverlay = Settings.canDrawOverlays(context);
        boolean hasNotifications = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
            || ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
        boolean hasContacts = ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CONTACTS)
            == PackageManager.PERMISSION_GRANTED;
        boolean hasCallLog = ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CALL_LOG)
            == PackageManager.PERMISSION_GRANTED;

        JSObject result = new JSObject();
        result.put("isCallScreeningRoleAvailable", roleAvailable);
        result.put("hasCallScreeningRole", hasRole);
        result.put("hasOverlayPermission", hasOverlay);
        result.put("hasNotificationsPermission", hasNotifications);
        result.put("hasContactsPermission", hasContacts);
        result.put("hasCallLogPermission", hasCallLog);
        call.resolve(result);
    }

    @PluginMethod
    public void requestCallScreeningRole(PluginCall call) {
        Context context = getContext();
        RoleManager roleManager = (RoleManager) context.getSystemService(Context.ROLE_SERVICE);
        if (roleManager == null || !roleManager.isRoleAvailable(RoleManager.ROLE_CALL_SCREENING)) {
            JSObject res = new JSObject();
            res.put("granted", false);
            call.resolve(res);
            return;
        }
        if (roleManager.isRoleHeld(RoleManager.ROLE_CALL_SCREENING)) {
            JSObject res = new JSObject();
            res.put("granted", true);
            call.resolve(res);
            return;
        }
        Intent intent = roleManager.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING);
        startActivityForResult(call, intent, "onCallScreeningRoleResult");
    }

    @ActivityCallback
    private void onCallScreeningRoleResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        RoleManager roleManager = (RoleManager) getContext().getSystemService(Context.ROLE_SERVICE);
        boolean granted = result.getResultCode() == Activity.RESULT_OK
            || (roleManager != null && roleManager.isRoleHeld(RoleManager.ROLE_CALL_SCREENING));
        JSObject res = new JSObject();
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        Context context = getContext();
        if (Settings.canDrawOverlays(context)) {
            JSObject res = new JSObject();
            res.put("granted", true);
            call.resolve(res);
            return;
        }
        Intent intent = new Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:" + context.getPackageName())
        );
        startActivityForResult(call, intent, "onOverlayPermissionResult");
    }

    @ActivityCallback
    private void onOverlayPermissionResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject res = new JSObject();
        res.put("granted", Settings.canDrawOverlays(getContext()));
        call.resolve(res);
    }

    @PluginMethod
    public void requestNotificationsPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            JSObject res = new JSObject();
            res.put("granted", true);
            call.resolve(res);
            return;
        }
        boolean granted = ContextCompat.checkSelfPermission(
            getContext(),
            Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED;
        if (granted) {
            JSObject res = new JSObject();
            res.put("granted", true);
            call.resolve(res);
            return;
        }
        Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        startActivityForResult(call, intent, "onNotificationPermissionResult");
    }

    @ActivityCallback
    private void onNotificationPermissionResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        boolean granted = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
            || ContextCompat.checkSelfPermission(
                getContext(),
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED;
        JSObject res = new JSObject();
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void syncBlocklistToNative(PluginCall call) {
        JSArray numbersArray = call.getArray("blockedNumbers");
        boolean masterEnabled = call.getBoolean("masterEnabled", true);
        Set<String> blockedSet = new HashSet<>();
        if (numbersArray != null) {
            for (int i = 0; i < numbersArray.length(); i++) {
                String value = numbersArray.optString(i, "").trim();
                if (!value.isEmpty()) {
                    blockedSet.add(value);
                }
            }
        }
        SharedPreferences prefs = getContext().getSharedPreferences(
            NtkCallScreeningService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        prefs.edit()
            .putStringSet(NtkCallScreeningService.KEY_BLOCKED_NUMBERS, blockedSet)
            .putBoolean(NtkCallScreeningService.KEY_MASTER_ENABLED, masterEnabled)
            .apply();

        JSObject res = new JSObject();
        res.put("count", blockedSet.size());
        call.resolve(res);
    }
}
