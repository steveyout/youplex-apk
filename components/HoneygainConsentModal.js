import React, { useState } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    Pressable,
    ScrollView,
    Linking,
    ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ShieldCheck, Wifi, Lock, Settings, ExternalLink } from 'lucide-react-native';
import { HONEYGAIN_TOS_URL, HONEYGAIN_PRIVACY_URL } from '../services/honeygainService';
import { isTV } from '../utils/device';

export const HoneygainConsentModal = ({
    visible,
    onAccept,
    onDecline,
}) => {
    const [submitting, setSubmitting] = useState(false);

    const openLink = (url) => {
        Linking.openURL(url).catch(() => {});
    };

    const handleAccept = async () => {
        if (submitting) return;
        setSubmitting(true);
        try {
            await onAccept?.();
        } finally {
            setSubmitting(false);
        }
    };

    const handleDecline = async () => {
        if (submitting) return;
        setSubmitting(true);
        try {
            await onDecline?.();
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            statusBarTranslucent={true}
            onRequestClose={handleDecline}
        >
            <View style={styles.backdrop}>
                <View style={[styles.card, isTV && styles.cardTV]}>
                    <LinearGradient
                        colors={['#FF2442', '#B3001E', 'transparent']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.topAccent}
                    />

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollBody}
                    >
                        {/* Header */}
                        <View style={styles.headerRow}>
                            <View style={styles.iconBadge}>
                                <ShieldCheck color="#FF2442" size={24} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.title}>
                                    Help Keep Youplex Free with Honeygain
                                </Text>
                                <Text style={styles.subtitle}>
                                    Optional Bandwidth Sharing Consent
                                </Text>
                            </View>
                        </View>

                        {/* Core Disclosure */}
                        <Text style={styles.leadText}>
                            To support free streaming, you can optionally allow web indexing by the
                            Honeygain SDK. Honeygain uses your IP address and unused internet
                            bandwidth (Wi-Fi or Mobile) to retrieve publicly available online
                            information for commercial purposes.
                        </Text>

                        {/* Bullet disclosures matching Honeygain SDK requirements */}
                        <View style={styles.pointsBox}>
                            <View style={styles.pointRow}>
                                <Wifi color="#FF2442" size={16} style={styles.pointIcon} />
                                <Text style={styles.pointText}>
                                    Your IP address and unused internet connection bandwidth
                                    (Wi-Fi/Mobile) are shared with Honeygain for commercial data
                                    collection of publicly available web data.
                                </Text>
                            </View>

                            <View style={styles.pointRow}>
                                <Lock color="#12B76A" size={16} style={styles.pointIcon} />
                                <Text style={styles.pointText}>
                                    Honeygain SDK does NOT request storage permissions and does NOT
                                    access your personal files or private data (except your IP
                                    address).
                                </Text>
                            </View>

                            <View style={styles.pointRow}>
                                <Settings color="#98A2B3" size={16} style={styles.pointIcon} />
                                <Text style={styles.pointText}>
                                    You remain in full control and can disable or re-enable
                                    Honeygain SDK at any time in Settings.
                                </Text>
                            </View>
                        </View>

                        {/* Legal Agreement & Links */}
                        <Text style={[styles.legalNotice, isTV && { marginBottom: 8, fontSize: 11 }]}>
                            By tapping &quot;Accept &amp; Enable&quot;, you enable the Honeygain SDK on
                            this device and agree to the Honeygain SDK Terms of Service and Privacy
                            Policy. Selecting &quot;Decline&quot; keeps the SDK completely inactive.
                        </Text>

                        <View style={[styles.linksRow, isTV && { marginBottom: 2 }]}>
                            <Pressable
                                focusable={true}
                                onPress={() => openLink(HONEYGAIN_TOS_URL)}
                                style={({ focused }) => [
                                    styles.linkPill,
                                    focused && styles.focusedOutline,
                                ]}
                            >
                                <Text style={styles.linkText}>Terms of Service</Text>
                                <ExternalLink color="#98A2B3" size={12} />
                            </Pressable>

                            <Pressable
                                focusable={true}
                                onPress={() => openLink(HONEYGAIN_PRIVACY_URL)}
                                style={({ focused }) => [
                                    styles.linkPill,
                                    focused && styles.focusedOutline,
                                ]}
                            >
                                <Text style={styles.linkText}>Privacy Policy</Text>
                                <ExternalLink color="#98A2B3" size={12} />
                            </Pressable>
                        </View>
                    </ScrollView>

                    {/* Pinned Decline & Accept Buttons Footer */}
                    <View style={[styles.actionsFooter, isTV && styles.actionsFooterTV]}>
                        <Pressable
                            focusable={true}
                            disabled={submitting}
                            onPress={handleDecline}
                            style={({ pressed, focused }) => [
                                styles.declineBtn,
                                pressed && { opacity: 0.85 },
                                focused && styles.focusedOutline,
                            ]}
                        >
                            <Text style={styles.declineText}>Decline</Text>
                        </Pressable>

                        <Pressable
                            focusable={true}
                            hasTVPreferredFocus={isTV}
                            disabled={submitting}
                            onPress={handleAccept}
                            style={({ pressed, focused }) => [
                                styles.acceptBtn,
                                pressed && { opacity: 0.9 },
                                focused && styles.focusedOutline,
                            ]}
                        >
                            <LinearGradient
                                colors={['#FF3B56', '#FF1E3C', '#B3001E']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.acceptGradient}
                            >
                                {submitting ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.acceptText}>Accept &amp; Enable</Text>
                                )}
                            </LinearGradient>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(5, 6, 9, 0.86)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    card: {
        width: '100%',
        maxWidth: 480,
        maxHeight: '88%',
        backgroundColor: '#11151E',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.14)',
        overflow: 'hidden',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.6,
        shadowRadius: 28,
        elevation: 20,
    },
    cardTV: {
        maxWidth: 680,
        maxHeight: '92%',
    },
    topAccent: {
        height: 3,
        width: '100%',
    },
    scrollBody: {
        padding: isTV ? 16 : 22,
        paddingBottom: isTV ? 10 : 14,
    },
    actionsFooter: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 22,
        paddingBottom: 20,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.08)',
        backgroundColor: '#11151E',
    },
    actionsFooterTV: {
        paddingHorizontal: 16,
        paddingBottom: 14,
        paddingTop: 10,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 14,
    },
    iconBadge: {
        width: 46,
        height: 46,
        borderRadius: 15,
        backgroundColor: 'rgba(255, 36, 66, 0.14)',
        borderWidth: 1,
        borderColor: 'rgba(255, 36, 66, 0.35)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        color: '#FFFFFF',
        fontSize: 17.5,
        fontWeight: '900',
        letterSpacing: 0.2,
    },
    subtitle: {
        color: '#FF2442',
        fontSize: 11.5,
        fontWeight: '700',
        marginTop: 2,
    },
    leadText: {
        color: '#D0D5DD',
        fontSize: isTV ? 12.2 : 13,
        lineHeight: isTV ? 17.5 : 19,
        marginBottom: isTV ? 10 : 14,
    },
    pointsBox: {
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        padding: isTV ? 11 : 14,
        gap: isTV ? 7 : 10,
        marginBottom: isTV ? 10 : 14,
    },
    pointRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
    },
    pointIcon: {
        marginTop: 2,
    },
    pointText: {
        flex: 1,
        color: '#EAECF0',
        fontSize: 12.2,
        lineHeight: 17.5,
    },
    legalNotice: {
        color: '#98A2B3',
        fontSize: 11.5,
        lineHeight: 16.5,
        marginBottom: 12,
    },
    linksRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 18,
        flexWrap: 'wrap',
    },
    linkPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    linkText: {
        color: '#D0D5DD',
        fontSize: 11.5,
        fontWeight: '700',
    },
    actionsRow: {
        flexDirection: 'row',
        gap: 12,
    },
    declineBtn: {
        flex: 1,
        height: 46,
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.18)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    declineText: {
        color: '#FFFFFF',
        fontSize: 13.5,
        fontWeight: '700',
    },
    acceptBtn: {
        flex: 1.35,
        height: 46,
        borderRadius: 16,
        overflow: 'hidden',
    },
    acceptGradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 16,
    },
    acceptText: {
        color: '#FFFFFF',
        fontSize: 13.5,
        fontWeight: '800',
        letterSpacing: 0.2,
    },
    focusedOutline: {
        borderColor: '#FFFFFF',
        borderWidth: 2,
        shadowColor: '#FF2442',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 8,
    },
});
