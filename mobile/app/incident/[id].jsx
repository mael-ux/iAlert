import React, { useState, useEffect, useCallback } from "react";
import { View, Text, Image, ScrollView, StyleSheet, ActivityIndicator, Linking, TouchableOpacity } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth, useUser } from "@clerk/clerk-expo";
import { useTheme } from "../ThemeContext";
import { useLanguage } from "../LanguageContext";
import { API_URL } from "../../constants/api";
import { CATEGORY_META, getTierMeta, timeAgo, translateSeverity } from "../../lib/incidentMeta";
import { getCoordsQuiet } from "../../lib/location";
import { translateEarthquakeTitle, translateDisasterCategory } from "../../lib/disasterTaxonomy";
import { resolveEffectiveUser } from "../../lib/e2eAuth";
import { showAlert } from "../../lib/platformAlert";
import TranslatedText from "../components/TranslatedText";

const STALE_HOURS = 6; // ask "still there?" when nobody confirmed for this long

export default function IncidentDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { theme } = useTheme();
  const { t, language } = useLanguage();
  const { userId } = useAuth();
  const { user: clerkUser } = useUser();
  const user = resolveEffectiveUser(clerkUser);
  const uid = userId || user?.id;

  const [incident, setIncident] = useState(null);
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/incidents/${id}${uid ? `?userId=${encodeURIComponent(uid)}` : ""}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const inc = await res.json();
      setIncident(inc);
      fetch(`${API_URL}/incidents/recommendations?category=${inc.category}&language=${language === 'es' ? 'es' : 'en'}`)
        .then((r) => r.json())
        .then((d) => setRecs(d.recommendations || []))
        .catch(() => {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, uid, language]);

  useEffect(() => {
    load();
  }, [load]);

  const send = async (path, value) => {
    if (!uid) {
      showAlert(t('incident.signInTitle'), t('incident.signInVoteMsg'));
      return;
    }
    setToast(t('incident.sending'));
    try {
      const c = await getCoordsQuiet(); // nearby voters weigh more
      const res = await fetch(`${API_URL}/incidents/${id}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: uid, value, latitude: c?.latitude, longitude: c?.longitude }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
      await load();
      setToast(path === "vote" ? t('incident.voteRecorded') : path === "still-there" ? t('incident.thanksConfirm') : t('incident.flagSent'));
      setTimeout(() => setToast(null), 2500);
    } catch (e) {
      setToast(null);
      showAlert(t('incident.sendFailedTitle'), `${e.message}\n(${API_URL})`);
    }
  };

  const adminReview = async (decision) => {
    try {
      const res = await fetch(`${API_URL}/incidents/${id}/admin-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: uid, decision }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
      await load();
    } catch (e) {
      showAlert(t('common.error'), e.message);
    }
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }
  if (error || !incident) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Ionicons name="alert-circle-outline" size={40} color={theme.textLight} />
        <Text style={{ color: theme.textLight, marginTop: 8 }}>{error || t('incident.notFound')}</Text>
      </View>
    );
  }

  const meta = CATEGORY_META[incident.category] || { icon: "alert-circle", color: theme.primary, label: incident.category };
  const tierMap = getTierMeta(t);
  const tier = tierMap[incident.trustTier] || tierMap.unverified;
  const stale = Date.now() - new Date(incident.lastConfirmedAt || incident.startedAt).getTime() > STALE_HOURS * 3600 * 1000;
  const card = { backgroundColor: theme.card, borderColor: theme.border };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.background }]} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={24} color={theme.text} />
      </TouchableOpacity>

      <View style={styles.row}>
        <Ionicons name={meta.icon} size={26} color={meta.color} />
        <TranslatedText
          text={translateEarthquakeTitle(incident.title, language)}
          enabled={translateEarthquakeTitle(incident.title, language) === incident.title || (language !== 'es' && language !== 'en')}
          sourceLang={incident.origin !== 'community' ? 'en' : undefined}
          style={[styles.title, { color: theme.text, flex: 1 }]}
        />
      </View>
      <Text style={[styles.meta, { color: theme.textLight }]}>
        {translateDisasterCategory(incident.category, language)} · {translateSeverity(incident.severity, t)} · {timeAgo(incident.startedAt, t)}
      </Text>

      <View style={[styles.tierBox, { borderColor: tier.color }]}>
        <Ionicons name={tier.icon} size={18} color={tier.color} />
        <Text style={{ color: tier.color, fontWeight: "700" }}>{tier.label}</Text>
        <Text style={{ color: theme.textLight, marginLeft: "auto" }}>
          {incident.sources.length === 1 ? t('feed.sourceSingular', { count: 1 }) : t('feed.sourcePlural', { count: incident.sources.length })} · {incident.reports.length === 1 ? t('feed.reportSingular', { count: 1 }) : t('feed.reportPlural', { count: incident.reports.length })}
        </Text>
      </View>

      <View style={[styles.card, card, { borderColor: incident.promoted ? "#2e9e5b" : "#e0a100" }]}>
        <Text style={{ color: theme.text, fontWeight: "700" }}>
          {incident.status === "rejected"
            ? t('incident.rejectedByAdmin')
            : incident.promoted
            ? t('incident.promotedStatus')
            : t('incident.underReviewProgress', { score: Math.max(incident.trustScore || 0, 0), target: incident.promoteAt || 10 })}
        </Text>
        {!incident.promoted && incident.status !== "rejected" && (
          <>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: theme.border, marginTop: 8 }}>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: "#e0a100", width: `${Math.min(100, Math.max(0, ((incident.trustScore || 0) / (incident.promoteAt || 10)) * 100))}%` }} />
            </View>
            <Text style={{ color: theme.textLight, fontSize: 12, marginTop: 6 }}>
              {t('incident.underReviewHint')}
            </Text>
          </>
        )}
      </View>

      {incident.isAdmin && (
        <View style={[styles.row, { marginTop: 10 }]}>
          <TouchableOpacity style={[styles.btn, { backgroundColor: "#2e9e5b" }]} onPress={() => adminReview("approve")}>
            <Text style={styles.btnText}>{t('incident.adminApprove')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: "#c0392b" }]} onPress={() => adminReview("reject")}>
            <Text style={styles.btnText}>{t('incident.adminReject')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: "#777" }]} onPress={() => adminReview("clear")}>
            <Text style={styles.btnText}>{t('incident.adminClear')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {stale && incident.status === "active" && (
        <View style={[styles.card, card, { borderColor: "#e0a100" }]}>
          <Text style={{ color: theme.text, fontWeight: "700" }}>{t('feed.stillActivePrompt')}</Text>
          <View style={[styles.row, { marginTop: 10 }]}>
            <TouchableOpacity style={[styles.btn, { backgroundColor: "#2e9e5b" }]} onPress={() => send("still-there", 1)}>
              <Text style={styles.btnText}>{t('feed.yesActive')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, { backgroundColor: "#c0392b" }]} onPress={() => send("still-there", -1)}>
              <Text style={styles.btnText}>{t('feed.resolved')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={[styles.row, { marginTop: 14 }]}>
        <TouchableOpacity style={[styles.voteBtn, card, incident.myVotes?.vote === 1 && styles.voteOn]} onPress={() => send("vote", 1)}>
          <Ionicons name={incident.myVotes?.vote === 1 ? "thumbs-up" : "thumbs-up-outline"} size={18} color={theme.text} />
          <Text style={{ color: theme.text }}>{incident.upvotes || 0}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.voteBtn, card, incident.myVotes?.vote === -1 && styles.voteOn]} onPress={() => send("vote", -1)}>
          <Ionicons name={incident.myVotes?.vote === -1 ? "thumbs-down" : "thumbs-down-outline"} size={18} color={theme.text} />
          <Text style={{ color: theme.text }}>{incident.downvotes || 0}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.voteBtn, card, incident.myVotes?.still_there === 1 && styles.voteOn]} onPress={() => send("still-there", 1)}>
          <Ionicons name={incident.myVotes?.still_there === 1 ? "checkmark-circle" : "checkmark-circle-outline"} size={18} color={theme.text} />
          <Text style={{ color: theme.text }}>{t('incident.confirmAction')}</Text>
        </TouchableOpacity>
      </View>

      {incident.status === "active" && (
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: theme.primary, marginTop: 12, flex: 0, flexDirection: "row", gap: 8, justifyContent: "center" }]}
          onPress={() =>
            router.push({ pathname: "/report", params: { incidentId: String(incident.id), category: incident.category, title: incident.title } })
          }
        >
          <Ionicons name="megaphone-outline" size={18} color="#fff" />
          <Text style={styles.btnText}>{t('incident.addMyReport')}</Text>
        </TouchableOpacity>
      )}

      {toast && <Text style={{ color: "#2e9e5b", fontWeight: "700", marginTop: 10 }}>{toast}</Text>}

      {recs.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('incident.recommendationsTitle')}</Text>
          {recs.map((r) => (
            <View key={r.id} style={[styles.card, card]}>
              <TranslatedText
                text={r.title}
                enabled={language !== 'es' && language !== 'en'}
                style={[styles.cardTitle, { color: theme.text }]}
              />
              <TranslatedText
                text={r.body}
                enabled={language !== 'es' && language !== 'en'}
                style={{ color: theme.text, marginTop: 4 }}
              />
              <Text style={{ color: theme.textLight, fontSize: 12, marginTop: 6 }}>{t('incident.sourceOrgLabel', { org: r.sourceOrg })}</Text>
            </View>
          ))}
        </>
      )}

      <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('incident.sourceOfficial')} ({incident.sources.length})</Text>
      {incident.sources.length === 0 ? (
        <Text style={{ color: theme.textLight }}>{t('incident.noOfficialSources')}</Text>
      ) : (
        incident.sources.map((s) => (
          <TouchableOpacity key={s.id} style={[styles.card, card]} onPress={() => s.url && Linking.openURL(s.url)}>
            <View style={styles.kindTag}><Text style={styles.kindTagText}>{t('incident.officialSourceBadge')}</Text></View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>{s.sourceName}</Text>
            {s.url && <Text style={{ color: theme.primary, fontSize: 12 }}>{s.url}</Text>}
          </TouchableOpacity>
        ))
      )}

      <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('incident.sourceCommunity')} ({incident.reports.length})</Text>
      {incident.reports.length === 0 ? (
        <Text style={{ color: theme.textLight }}>{t('incident.noCommunityReports')}</Text>
      ) : (
        incident.reports.map((r) => (
          <View key={r.id} style={[styles.card, card]}>
            <View style={{ flexDirection: "row", gap: 6, marginBottom: 6 }}>
              <View style={[styles.kindTag, { backgroundColor: "#4285f422" }]}><Text style={[styles.kindTagText, { color: "#4285f4" }]}>{t('incident.citizenReportBadge')}</Text></View>
              {r.trustedAuthor && <View style={[styles.kindTag, { backgroundColor: "#2e9e5b22" }]}><Text style={[styles.kindTagText, { color: "#2e9e5b" }]}>{t('incident.trustedHistoryBadge')}</Text></View>}
              {r.mine && <View style={[styles.kindTag, { backgroundColor: "#8882" }]}><Text style={[styles.kindTagText, { color: theme.textLight }]}>{t('incident.youBadge')}</Text></View>}
            </View>
            <TranslatedText
              text={r.description || t('incident.noDescription')}
              enabled={Boolean(r.description)}
              style={{ color: theme.text }}
            />
            {(r.media || []).filter((m) => /^https?:/.test(m.url)).map((m, i) => (
              <View key={i} style={{ marginTop: 8 }}>
                <Image source={{ uri: m.url }} style={{ width: "100%", height: 180, borderRadius: 10 }} />
                <Text style={{ color: theme.textLight, fontSize: 11, marginTop: 2 }}>
                  {m.source === "camera" ? t('incident.photoFromCamera') : t('incident.photoFromGallery')}
                </Text>
              </View>
            ))}
            <Text style={{ color: theme.textLight, fontSize: 12, marginTop: 4 }}>
              {timeAgo(r.createdAt, t)}{r.distanceKm != null ? ` · ${t('incident.distanceFromIncident', { distance: Math.round(r.distanceKm) })}` : ""}
            </Text>
          </View>
        ))
      )}

      {incident.reports.length > 0 && incident.sources.length > 0 && (
        <TouchableOpacity onPress={() => send("wrong-merge", 1)} style={{ marginTop: 16 }}>
          <Text style={{ color: theme.textLight, textDecorationLine: "underline" }}>
            {t('incident.wrongMergePrompt', { count: incident.mergeFlags || 0 })}
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  backBtn: { marginBottom: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 22, fontWeight: "bold" },
  meta: { fontSize: 13, marginTop: 4, marginBottom: 14 },
  tierBox: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 12, padding: 10 },
  sectionTitle: { fontSize: 16, fontWeight: "700", marginTop: 22, marginBottom: 10 },
  card: { borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 10 },
  cardTitle: { fontWeight: "600" },
  btn: { flex: 1, padding: 10, borderRadius: 10, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700" },
  kindTag: { alignSelf: "flex-start", backgroundColor: "#2e9e5b22", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, marginBottom: 6 },
  kindTagText: { color: "#2e9e5b", fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  voteOn: { borderColor: "#2e9e5b", borderWidth: 2 },
  voteBtn: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
});
