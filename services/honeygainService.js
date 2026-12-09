import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';

export const HONEYGAIN_TOS_URL = 'https://sdk.honeygain.com/tos/';
export const HONEYGAIN_PRIVACY_URL = 'https://www.honeygain.com/privacy-policy/';
export const CONSENT_STORAGE_KEY = '@youplex_hg_consent_decision';

const { HoneygainModule } = NativeModules;

function isNativeAvailable() {
    return Platform.OS === 'android' && Boolean(HoneygainModule);
}

/**
 * Returns saved user consent decision: 'accepted' | 'declined' | null
 */
export async function getConsentDecision() {
    try {
        const val = await AsyncStorage.getItem(CONSENT_STORAGE_KEY);
        if (val === 'accepted' || val === 'declined') {
            return val;
        }
        return null;
    } catch {
        return null;
    }
}

/**
 * Reads live Honeygain SDK status from the native Android module.
 */
export async function getHoneygainStatus() {
    if (!isNativeAvailable()) {
        return { isOptedIn: false, isRunning: false, id: null, available: false };
    }
    try {
        const res = await HoneygainModule.getStatus();
        return {
            isOptedIn: Boolean(res?.isOptedIn),
            isRunning: Boolean(res?.isRunning),
            id: res?.id || null,
            available: true,
        };
    } catch (err) {
        console.warn('[HoneygainService] getStatus warning:', err?.message);
        return { isOptedIn: false, isRunning: false, id: null, available: false };
    }
}

/**
 * Records explicit user opt-in consent and starts the Honeygain SDK.
 */
export async function acceptHoneygainConsent() {
    try {
        await AsyncStorage.setItem(CONSENT_STORAGE_KEY, 'accepted');
    } catch {}

    if (!isNativeAvailable()) {
        return { isOptedIn: false, isRunning: false, available: false };
    }

    try {
        const res = await HoneygainModule.optIn();
        return {
            isOptedIn: Boolean(res?.isOptedIn),
            isRunning: Boolean(res?.isRunning),
            id: res?.id || null,
            available: true,
        };
    } catch (err) {
        console.warn('[HoneygainService] optIn warning:', err?.message);
        return { isOptedIn: false, isRunning: false, available: true };
    }
}

/**
 * Records explicit opt-out decision and immediately stops the Honeygain SDK.
 */
export async function declineHoneygainConsent() {
    try {
        await AsyncStorage.setItem(CONSENT_STORAGE_KEY, 'declined');
    } catch {}

    if (!isNativeAvailable()) {
        return { isOptedIn: false, isRunning: false, available: false };
    }

    try {
        const res = await HoneygainModule.optOut();
        return {
            isOptedIn: Boolean(res?.isOptedIn),
            isRunning: Boolean(res?.isRunning),
            available: true,
        };
    } catch (err) {
        console.warn('[HoneygainService] optOut warning:', err?.message);
        return { isOptedIn: false, isRunning: false, available: true };
    }
}

/**
 * Synchronizes stored consent decision with native Honeygain SDK on app launch.
 * Never opts in unless user previously gave explicit consent.
 */
export async function syncHoneygainOnLaunch() {
    if (!isNativeAvailable()) {
        return { needsConsentPrompt: false, decision: null, status: null };
    }

    const [decision, status] = await Promise.all([getConsentDecision(), getHoneygainStatus()]);

    if (decision === 'accepted' && !status.isOptedIn) {
        const updated = await acceptHoneygainConsent();
        return { needsConsentPrompt: false, decision, status: updated };
    }

    if (decision === 'declined' && (status.isOptedIn || status.isRunning)) {
        const updated = await declineHoneygainConsent();
        return { needsConsentPrompt: false, decision, status: updated };
    }

    return {
        needsConsentPrompt: decision === null,
        decision,
        status,
    };
}
