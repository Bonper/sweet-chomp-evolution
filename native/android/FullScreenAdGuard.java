package com.getcapacitor.community.admob.helpers;

import com.getcapacitor.JSObject;

/**
 * Process-wide native mutex coordinating all full-screen Google AdMob presentations
 * (Rewarded and Interstitial) and stamping events with per-request correlation IDs.
 *
 * Installed idempotently into @capacitor-community/admob by scripts/configure-android-admob.mjs.
 * Release is permitted ONLY by the owning requestId upon definitive native dismissal,
 * show failure, or synchronous show() exception.
 */
public final class FullScreenAdGuard {

    private static String activeRequestId = null;
    private static String activeFormat = null;
    private static long activeStartedAtMs = 0L;

    private FullScreenAdGuard() {}

    public static synchronized boolean tryAcquire(String requestId, String format) {
        if (requestId == null || requestId.trim().isEmpty()) {
            return false;
        }
        if (activeRequestId != null) {
            return false;
        }
        activeRequestId = requestId;
        activeFormat = format;
        activeStartedAtMs = System.currentTimeMillis();
        return true;
    }

    public static synchronized boolean release(String requestId) {
        if (requestId == null || activeRequestId == null) {
            return false;
        }
        if (!requestId.equals(activeRequestId)) {
            return false;
        }
        activeRequestId = null;
        activeFormat = null;
        activeStartedAtMs = 0L;
        return true;
    }

    public static synchronized boolean isShowing() {
        return activeRequestId != null;
    }

    public static synchronized JSObject getState() {
        JSObject state = new JSObject();
        state.put("showing", activeRequestId != null);
        if (activeRequestId != null) {
            state.put("requestId", activeRequestId);
        }
        if (activeFormat != null) {
            state.put("format", activeFormat);
        }
        state.put("startedAtMs", activeStartedAtMs);
        state.put("requestCorrelation", true);
        return state;
    }

    public static JSObject withRequestId(JSObject payload, String requestId) {
        JSObject target = payload != null ? payload : new JSObject();
        if (requestId != null && !requestId.isEmpty()) {
            target.put("requestId", requestId);
        }
        return target;
    }
}
