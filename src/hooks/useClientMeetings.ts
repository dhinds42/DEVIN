import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export interface ClientMeeting {
  id: string;
  organization_id: string;
  title: string;
  meeting_type: string;
  scheduled_at: string;
  duration_minutes: number;
  consultant_name: string | null;
  consultant_id: string | null;
  location: string | null;
  meeting_url: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientNotification {
  id: string;
  organization_id: string;
  profile_id: string | null;
  title: string;
  body: string | null;
  type: string;
  is_read: boolean;
  action_url: string | null;
  created_at: string;
}

type Prefs = {
  notifications: Record<string, boolean>;
  privacy: Record<string, boolean>;
  display: Record<string, boolean>;
};

const DEFAULT_PREFS: Prefs = {
  notifications: { assessmentUpdates: true, reportReady: true, documentRequest: true, meetingReminders: true, billingAlerts: true, newsletters: false },
  privacy: { shareDataWithConsultant: true, allowBenchmarkAggregation: true, marketingEmails: false },
  display: { compactMode: false, showBenchmarks: true },
};

export function useClientMeetings() {
  const { profile } = useAuth();
  const orgId = profile?.organization_id;
  const [meetings, setMeetings] = useState<ClientMeeting[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!orgId) { setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from('client_meetings')
      .select('*')
      .eq('organization_id', orgId)
      .order('scheduled_at', { ascending: true });
    if (data) setMeetings(data as ClientMeeting[]);
    setLoading(false);
  }, [orgId]);

  useEffect(() => { fetch(); }, [fetch]);
  return { meetings, loading, refresh: fetch };
}

export function useClientNotifications() {
  const { profile } = useAuth();
  const orgId = profile?.organization_id;
  const [notifications, setNotifications] = useState<ClientNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!orgId) { setLoading(false); return; }
    setLoading(true);
    const { data } = await supabase
      .from('client_notifications')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setNotifications(data as ClientNotification[]);
    setLoading(false);
  }, [orgId]);

  useEffect(() => { fetch(); }, [fetch]);

  const markRead = useCallback(async (id: string) => {
    await supabase.from('client_notifications').update({ is_read: true }).eq('id', id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  }, []);

  const markAllRead = useCallback(async () => {
    if (!orgId) return;
    await supabase.from('client_notifications').update({ is_read: true }).eq('organization_id', orgId).eq('is_read', false);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  }, [orgId]);

  const unreadCount = notifications.filter(n => !n.is_read).length;
  return { notifications, loading, unreadCount, markRead, markAllRead, refresh: fetch };
}

export function useClientPreferences() {
  const { profile } = useAuth();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile?.id) { setLoading(false); return; }
    supabase.from('client_preferences').select('*').eq('profile_id', profile.id).maybeSingle().then(({ data }) => {
      if (data) {
        setPrefs({
          notifications: (data.notifications as Record<string, boolean>) ?? DEFAULT_PREFS.notifications,
          privacy: (data.privacy as Record<string, boolean>) ?? DEFAULT_PREFS.privacy,
          display: (data.display as Record<string, boolean>) ?? DEFAULT_PREFS.display,
        });
      }
      setLoading(false);
    });
  }, [profile?.id]);

  const save = useCallback(async (updated: Prefs) => {
    if (!profile?.id) return;
    setSaving(true);
    await supabase.from('client_preferences').upsert(
      { profile_id: profile.id, ...updated },
      { onConflict: 'profile_id' }
    );
    setPrefs(updated);
    setSaving(false);
  }, [profile?.id]);

  return { prefs, setPrefs, loading, saving, save };
}
