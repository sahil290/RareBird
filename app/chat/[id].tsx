import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Send, Check, CheckCheck } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography } from '../../constants/theme';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { useChatStore } from '../../store/useChatStore';
import { useReputationStore } from '../../store/useReputationStore';

export default function ChatThreadScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { 
    messages, 
    fetchMessages, 
    sendMessage, 
    subscribeToMessages, 
    typingStatus, 
    setTyping, 
    markAsRead 
  } = useChatStore();

  const [inputText, setInputText] = useState('');
  const [showSafetyWarning, setShowSafetyWarning] = useState(false);
  const [showIntentWarning, setShowIntentWarning] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isLockedOut, setIsLockedOut] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    fetchUserProfile();
  }, [user]);

  const fetchUserProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('warning_count, last_violation_at')
      .eq('id', user.id)
      .single();

    if (data) {
      setUserProfile(data);
      // Check for 24h lockout
      if (data.warning_count >= 3 && data.last_violation_at) {
        const lastViolation = new Date(data.last_violation_at).getTime();
        const now = new Date().getTime();
        const hoursPassed = (now - lastViolation) / (1000 * 60 * 60);
        if (hoursPassed < 24) {
          setIsLockedOut(true);
        }
      }
    }
  };

  const logViolation = async (text: string, type: string) => {
    if (!user) return;

    // Log violation
    await supabase.from('chat_violations').insert({
      user_id: user.id,
      message_attempt: text,
      violation_type: type
    });

    // Increment warning count
    const newCount = (userProfile?.warning_count || 0) + 1;
    await supabase.from('profiles')
      .update({
        warning_count: newCount,
        last_violation_at: new Date().toISOString()
      })
      .eq('id', user.id);

    // Deduct trust score for hard violations
    await useReputationStore.getState().updateTrustScore(user.id, -10);

    fetchUserProfile(); // Refresh local state
  };

  const detectHardBlock = (text: string) => {
    const patterns = {
      email: /\b([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|email|gmail|outlook|yahoo|protonmail)\b/i,
      phone: /\b(?:\d{3,}[-.\s]?){2,}\d{3,}\b/,
      url: /(https?:\/\/|[wW][wW][wW]\.)\S+/,
      username: /@\w+/,
      keyword: /\b(whatsapp|telegram|tg|insta|ig|fb|facebook|social media|snapchat|snap|tiktok|discord|mobile|number|dm me|text me|call me|contact me|reach me|pay outside|off-platform|phone)\b/i,
    };

    for (const [type, pattern] of Object.entries(patterns)) {
      if (pattern.test(text)) return type;
    }
    return null;
  };

  const detectSoftIntent = (text: string) => {
    const patterns = [
      /\blet's do outside\b/i,
      /\bdeal outside\b/i,
      /\bavoid fees\b/i,
      /\bcheaper outside\b/i,
    ];
    return patterns.some(p => p.test(text));
  };

  useEffect(() => {
    if (typeof id === 'string') {
      fetchMessages(id);
      markAsRead(id);
      const unsubscribe = subscribeToMessages(id);
      return () => unsubscribe();
    }
  }, [id]);

  useEffect(() => {
    const convId = typeof id === 'string' ? id : Array.isArray(id) ? id[0] : null;
    if (convId && messages[convId]) {
      markAsRead(convId);
    }
  }, [typeof id === 'string' ? messages[id]?.length : 0]);

  const conversationMessages = typeof id === 'string' ? messages[id] || [] : [];

  const handleSend = async (overrideSoft = false) => {
    if (!inputText.trim() || typeof id !== 'string' || isLockedOut) return;

    const violationType = detectHardBlock(inputText);
    if (violationType) {
      logViolation(inputText, violationType);
      setShowSafetyWarning(true);
      return;
    }

    if (!overrideSoft && detectSoftIntent(inputText)) {
      setShowIntentWarning(true);
      return;
    }

    const text = inputText;
    setInputText('');
    setShowSafetyWarning(false);
    setShowIntentWarning(false);
    await sendMessage(id, text);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={() => router.back()} style={styles.iconButton}>
          <ChevronLeft color="#fff" size={24} />
        </Pressable>
        <Text style={[styles.headerTitle, Typography.heroName]}>Chat</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.safetyBanner}>
        <Text style={styles.safetyBannerText}>
          For your safety, keep payments inside Rarebird. Transactions outside the app are not protected.
        </Text>
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            Only transactions completed on Rarebird count toward your rating.
          </Text>
        </View>
        {conversationMessages.map((msg) => {
          const isMe = msg.sender_id === user?.id || msg.sender_id === 'me';
          return (
            <View
              key={msg.id}
              style={[styles.messageBubble, isMe ? styles.myMessage : styles.theirMessage]}
            >
              <Text style={[styles.messageText, isMe && styles.myMessageText]}>{msg.content}</Text>
              <View style={styles.messageFooter}>
                <Text style={[styles.messageTime, isMe && styles.myMessageTime]}>
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
                {isMe && (
                  <View style={styles.readIndicator}>
                    {msg.is_read ? (
                      <CheckCheck size={10} color="#4488ff" />
                    ) : (
                      <Check size={10} color="rgba(0,0,0,0.3)" />
                    )}
                  </View>
                )}
              </View>
            </View>
          );
        })}
        {typeof id === 'string' && typingStatus[id] && (
          <View style={styles.typingIndicator}>
             <Text style={styles.typingText}>typing...</Text>
          </View>
        )}
      </ScrollView>

      {showSafetyWarning && (
        <View style={styles.safetyWarning}>
          <Text style={styles.safetyWarningText}>
            {userProfile?.warning_count >= 3
              ? "Chat disabled for 24 hours due to multiple violations."
              : `Sharing contact details is not allowed for your safety. Please keep transactions inside Rarebird. (Warning: ${userProfile?.warning_count}/3)`}
          </Text>
          <Pressable onPress={() => {
            setShowSafetyWarning(false);
            if (userProfile?.warning_count < 3) setInputText('');
          }}>
            <Text style={styles.safetyWarningAction}>I understand</Text>
          </Pressable>
        </View>
      )}

      {showIntentWarning && (
        <View style={styles.intentWarning}>
          <Text style={styles.intentWarningText}>
            Deals outside Rarebird are not protected. You may lose buyer protection.
          </Text>
          <View style={styles.intentActions}>
            <Pressable onPress={() => setShowIntentWarning(false)} style={styles.intentCancel}>
              <Text style={styles.intentCancelText}>Cancel</Text>
            </Pressable>
            <Pressable onPress={() => handleSend(true)} style={styles.intentProceed}>
              <Text style={styles.intentProceedText}>Send Anyway</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={[styles.inputContainer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TextInput
          style={styles.input}
          placeholder={isLockedOut ? "Chat disabled" : "Type a message..."}
          placeholderTextColor="rgba(255,255,255,0.3)"
          value={inputText}
          onChangeText={(text) => {
            setInputText(text);
            if (typeof id === 'string') {
              setTyping(id, text.length > 0);
            }
          }}
          onBlur={() => {
            if (typeof id === 'string') setTyping(id, false);
          }}
          multiline
          editable={!isLockedOut}
        />
        <Pressable
          onPress={() => handleSend()}
          style={[styles.sendButton, !inputText.trim() && { opacity: 0.5 }]}
        >
          <Send color="#000" size={18} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  headerTitle: {
    color: '#fff',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  messageList: {
    padding: 20,
    gap: 12,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
  },
  myMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#fff',
    borderBottomRightRadius: 4,
  },
  theirMessage: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  messageText: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 20,
  },
  myMessageText: {
    color: '#000',
  },
  messageTime: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.3)',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  myMessageTime: {
    color: 'rgba(0,0,0,0.4)',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    paddingTop: 8,
    color: '#fff',
    fontSize: 14,
    maxHeight: 100,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safetyWarning: {
    backgroundColor: 'rgba(255,170,68,0.15)',
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,170,68,0.2)',
  },
  safetyWarningText: {
    color: '#ffaa44',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 8,
  },
  safetyWarningAction: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  safetyBanner: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  safetyBannerText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 14,
  },
  infoBox: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.03)',
  },
  infoText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '500',
  },
  intentWarning: {
    backgroundColor: 'rgba(68,136,255,0.1)',
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(68,136,255,0.2)',
  },
  intentWarningText: {
    color: '#4488ff',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 12,
  },
  intentActions: {
    flexDirection: 'row',
    gap: 12,
  },
  intentCancel: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  intentCancelText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  intentProceed: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#4488ff',
  },
  intentProceedText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  readIndicator: {
    marginBottom: -2,
  },
  typingIndicator: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginLeft: 20,
    marginBottom: 10,
  },
  typingText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
    fontStyle: 'italic',
  },
});
