import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  KeyboardEvent,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ArabicKeyboard } from '../components/ArabicKeyboard';
import { ThemePalette } from '../theme/tokens';
import { ArabicFontPreset } from '../types/dictionary';

const KB_HEIGHT_STORAGE_KEY = '@kamus_os_keyboard_height_v1';
const STANDARD_AR_KEYBOARD_HEIGHT = 243;

interface SavedKeyboardHeight {
  height: number;
  winW: number;
  winH: number;
}

function getValidHeightBounds(winH: number) {
  return {
    min: Math.max(185, Math.round(winH * 0.22)),
    max: Math.min(440, Math.round(winH * 0.56)),
  };
}

function isUsablePortraitWindow(winW: number, winH: number) {
  // Yatay mod veya bölünmüş ekran (split-screen) kontrolü
  return winH > winW && winH >= 520;
}

function isValidOsKeyboardCoords(
  coords: KeyboardEvent['endCoordinates'] | undefined,
  winW: number,
  winH: number,
): boolean {
  if (!coords) return false;
  if (!isUsablePortraitWindow(winW, winH)) return false;

  const kbH = Math.round(coords.height ?? 0);
  const kbW = Math.round(coords.width ?? 0);
  const kbX = Math.round(coords.screenX ?? 0);

  // Yüzen (floating) veya bölünmüş (split) klavye tespiti
  if (kbW > 0 && kbW < winW - 24) return false;
  if (kbX > 12) return false;

  const bounds = getValidHeightBounds(winH);
  return kbH >= bounds.min && kbH <= bounds.max;
}

export type KeyboardMode = 'tr' | 'ar';

export interface ActiveInputHandle {
  id: string;
  defaultMode: KeyboardMode;
  getValue: () => string;
  setValue: (next: string) => void;
  getSelection?: () => { start: number; end: number } | null;
  setSelection?: (pos: number) => void;
  focusNative?: () => void;
  blurNative?: () => void;
}

interface ArabicKeyboardContextValue {
  enabled: boolean;
  activeId: string | null;
  mode: KeyboardMode;
  isArabicOpen: boolean;
  registerFocus: (handle: ActiveInputHandle) => void;
  updateActiveHandle: (handle: ActiveInputHandle) => void;
  notifyBlur: (id: string) => void;
  setMode: (mode: KeyboardMode) => void;
  dismiss: () => void;
}

const ArabicKeyboardContext = createContext<ArabicKeyboardContextValue>({
  enabled: false,
  activeId: null,
  mode: 'tr',
  isArabicOpen: false,
  registerFocus: () => {},
  updateActiveHandle: () => {},
  notifyBlur: () => {},
  setMode: () => {},
  dismiss: () => {},
});

export function useGlobalArabicKeyboard() {
  return useContext(ArabicKeyboardContext);
}

interface ArabicKeyboardProviderProps {
  enabled: boolean;
  palette: ThemePalette;
  fontFamily: ArabicFontPreset;
  children: React.ReactNode;
}

export function ArabicKeyboardProvider({
  enabled,
  palette,
  fontFamily,
  children,
}: ArabicKeyboardProviderProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mode, setModeState] = useState<KeyboardMode>('tr');
  const [osKeyboardHeight, setOsKeyboardHeight] = useState(0);
  const [savedKb, setSavedKb] = useState<SavedKeyboardHeight | null>(null);
  const [osKbAnomaly, setOsKbAnomaly] = useState(false);
  const [transitionHoldHeight, setTransitionHoldHeight] = useState(0);
  const [winSize, setWinSize] = useState(() => {
    const w = Dimensions.get('window');
    return { width: w.width, height: w.height };
  });

  const activeHandleRef = useRef<ActiveInputHandle | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modeRef = useRef<KeyboardMode>('tr');
  modeRef.current = mode;

  const clearHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setTransitionHoldHeight(0);
  }, []);

  // Kaydedilmiş portre klavye yüksekliğini yükle
  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(KB_HEIGHT_STORAGE_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw) as Partial<SavedKeyboardHeight>;
        if (
          typeof parsed.height === 'number' &&
          typeof parsed.winW === 'number' &&
          typeof parsed.winH === 'number'
        ) {
          setSavedKb({ height: parsed.height, winW: parsed.winW, winH: parsed.winH });
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Ekran döndürme / bölünmüş ekran değişikliklerini takip et
  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }) => {
      setWinSize({ width: window.width, height: window.height });
      if (!isUsablePortraitWindow(window.width, window.height)) {
        clearHold();
      }
    });
    return () => sub.remove();
  }, [clearHold]);

  // Sistem klavyesinin yüksekliğini sessizce ölç ve doğrula (iOS + Android)
  useEffect(() => {
    const handleShow = (e: KeyboardEvent) => {
      const win = Dimensions.get('window');
      const rawH = Math.round(e.endCoordinates?.height ?? 0);

      // Android'de sistem klavyesi açıldığında window küçülür; iOS'ta marginBottom ile şerit yukarı alınır
      if (Platform.OS === 'ios') {
        setOsKeyboardHeight(rawH);
      }

      // Sadece TR modunda açılan geçerli, tam genişlikli, dikey klavye yüksekliğini kaydet
      if (modeRef.current === 'tr') {
        clearHold();
        if (isValidOsKeyboardCoords(e.endCoordinates, win.width, win.height)) {
          const next: SavedKeyboardHeight = {
            height: rawH,
            winW: Math.round(win.width),
            winH: Math.round(win.height),
          };
          setOsKbAnomaly(false);
          setSavedKb((prev) => {
            if (
              prev &&
              prev.height === next.height &&
              prev.winW === next.winW &&
              prev.winH === next.winH
            ) {
              return prev;
            }
            AsyncStorage.setItem(KB_HEIGHT_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
            return next;
          });
        } else {
          // Yatay, yüzen, bölünmüş veya anormal klavye -> standart boyuta güvenli dönüş
          setOsKbAnomaly(true);
        }
      }
    };

    const handleHide = () => {
      if (Platform.OS === 'ios') {
        setOsKeyboardHeight(0);
      }
    };

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, handleShow);
    const hideSub = Keyboard.addListener(hideEvent, handleHide);
    return () => {
      showSub.remove();
      hideSub.remove();
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    };
  }, [clearHold]);

  // Kullanılacak hedef yükseklik (uyuşmazlıkta null -> standart boyut)
  const effectiveArabicHeight = useMemo<number | null>(() => {
    if (osKbAnomaly) return null;
    if (!savedKb) return null;
    if (!isUsablePortraitWindow(winSize.width, winSize.height)) return null;
    // Kaydedilen ekran ölçüsünden belirgin farklıysa (ör. yedek/bölünmüş ekran) standart boyuta dön
    if (Math.abs(savedKb.winW - winSize.width) > 16) return null;
    if (Math.abs(savedKb.winH - winSize.height) > 80) return null;
    const bounds = getValidHeightBounds(winSize.height);
    if (savedKb.height < bounds.min || savedKb.height > bounds.max) return null;
    return savedKb.height;
  }, [osKbAnomaly, savedKb, winSize.width, winSize.height]);

  const dismiss = useCallback(() => {
    clearHold();
    const cur = activeHandleRef.current;
    activeHandleRef.current = null;
    setActiveId(null);
    setModeState('tr');
    setOsKeyboardHeight(0);
    if (cur?.blurNative) cur.blurNative();
    Keyboard.dismiss();
  }, [clearHold]);

  // Ayarlardan kapatıldığında açık klavye/şeridi hemen gizle
  useEffect(() => {
    if (!enabled) {
      clearHold();
      activeHandleRef.current = null;
      setActiveId(null);
      setModeState('tr');
      setOsKeyboardHeight(0);
    }
  }, [enabled, clearHold]);

  const registerFocus = useCallback(
    (handle: ActiveInputHandle) => {
      if (!enabled) return;
      clearHold();
      activeHandleRef.current = handle;
      setActiveId(handle.id);
      setModeState(handle.defaultMode);
      if (handle.defaultMode === 'ar') {
        Keyboard.dismiss();
      }
    },
    [enabled, clearHold],
  );

  const updateActiveHandle = useCallback((handle: ActiveInputHandle) => {
    if (activeHandleRef.current?.id === handle.id) {
      activeHandleRef.current = handle;
    }
  }, []);

  const notifyBlur = useCallback((id: string) => {
    // Arapça modundayken başka tuşa dokunmak input odağını düşürse bile klavyeyi açık tut
    if (activeHandleRef.current?.id === id) {
      // Sadece TR modunda ve başka input seçilmediyse kapat (gecikmeli kontrol)
      setTimeout(() => {
        if (activeHandleRef.current?.id === id && modeRef.current === 'tr') {
          clearHold();
          activeHandleRef.current = null;
          setActiveId(null);
        }
      }, 120);
    }
  }, [clearHold]);

  const setMode = useCallback(
    (nextMode: KeyboardMode) => {
      if (!enabled) return;
      const prevMode = modeRef.current;
      const cur = activeHandleRef.current;

      if (nextMode === 'ar') {
        clearHold();
        setModeState('ar');
        Keyboard.dismiss();
        return;
      }

      // ع -> TR geçişinde sistem klavyesi gelene kadar mevcut yüksekliği tut (sıfır zıplama)
      if (prevMode === 'ar') {
        const holdH = effectiveArabicHeight ?? STANDARD_AR_KEYBOARD_HEIGHT;
        setTransitionHoldHeight(holdH);
        if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
        holdTimerRef.current = setTimeout(() => {
          holdTimerRef.current = null;
          setTransitionHoldHeight(0);
        }, 450);
      }

      setModeState('tr');
      if (cur?.focusNative) {
        setTimeout(() => cur.focusNative?.(), 20);
      }
    },
    [enabled, clearHold, effectiveArabicHeight],
  );

  const handleInsert = useCallback((text: string) => {
    const cur = activeHandleRef.current;
    if (!cur) return;
    const val = cur.getValue() ?? '';
    const sel = cur.getSelection?.();
    const start = sel ? Math.min(Math.max(0, sel.start), val.length) : val.length;
    const end = sel ? Math.min(Math.max(start, sel.end), val.length) : start;
    const next = val.slice(0, start) + text + val.slice(end);
    cur.setValue(next);
    cur.setSelection?.(start + text.length);
  }, []);

  const handleBackspace = useCallback(() => {
    const cur = activeHandleRef.current;
    if (!cur) return;
    const val = cur.getValue() ?? '';
    if (!val) return;
    const sel = cur.getSelection?.();
    const start = sel ? Math.min(Math.max(0, sel.start), val.length) : val.length;
    const end = sel ? Math.min(Math.max(start, sel.end), val.length) : start;
    if (start !== end) {
      cur.setValue(val.slice(0, start) + val.slice(end));
      cur.setSelection?.(start);
      return;
    }
    if (start <= 0) return;
    const beforeChars = Array.from(val.slice(0, start));
    beforeChars.pop();
    const beforeNext = beforeChars.join('');
    cur.setValue(beforeNext + val.slice(end));
    cur.setSelection?.(beforeNext.length);
  }, []);

  const handleClear = useCallback(() => {
    const cur = activeHandleRef.current;
    if (!cur) return;
    cur.setValue('');
    cur.setSelection?.(0);
  }, []);

  const isVisible = enabled && activeId !== null;
  const isArabicOpen = isVisible && mode === 'ar';

  const value = useMemo<ArabicKeyboardContextValue>(
    () => ({
      enabled,
      activeId,
      mode,
      isArabicOpen,
      registerFocus,
      updateActiveHandle,
      notifyBlur,
      setMode,
      dismiss,
    }),
    [enabled, activeId, mode, isArabicOpen, registerFocus, updateActiveHandle, notifyBlur, setMode, dismiss],
  );

  return (
    <ArabicKeyboardContext.Provider value={value}>
      <View style={styles.root}>
        {children}

        {isVisible && (
          <View
            style={[
              styles.dock,
              Platform.OS === 'ios' && !isArabicOpen && Math.max(osKeyboardHeight, transitionHoldHeight) > 0
                ? { marginBottom: Math.max(osKeyboardHeight, transitionHoldHeight) }
                : null,
              {
                backgroundColor: palette.surface,
                borderTopColor: palette.border,
              },
            ]}
          >
            {/* Tüm sayfalarda ortak ince TR | ع geçiş şeridi */}
            <View
              style={[
                styles.bar,
                {
                  backgroundColor: palette.surface,
                  borderBottomColor: isArabicOpen ? palette.border : 'transparent',
                  borderBottomWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View
                style={[
                  styles.segmentGroup,
                  {
                    backgroundColor: palette.badgeBg,
                    borderColor: palette.border,
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={() => setMode('tr')}
                  activeOpacity={0.75}
                  accessibilityLabel="Türkçe klavye"
                  style={[
                    styles.segmentBtn,
                    mode === 'tr' && { backgroundColor: palette.invertedBg },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: mode === 'tr' ? palette.invertedText : palette.textSecondary,
                    }}
                  >
                    TR
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setMode('ar')}
                  activeOpacity={0.75}
                  accessibilityLabel="Arapça klavye"
                  style={[
                    styles.segmentBtn,
                    mode === 'ar' && { backgroundColor: palette.invertedBg },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '700',
                      lineHeight: 16,
                      color: mode === 'ar' ? palette.invertedText : palette.textSecondary,
                    }}
                  >
                    ع
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={dismiss}
                activeOpacity={0.65}
                hitSlop={{ top: 8, bottom: 8, left: 10, right: 10 }}
                accessibilityLabel="Klavyeyi kapat"
                style={[
                  styles.closeBtn,
                  { backgroundColor: palette.badgeBg, borderColor: palette.border },
                ]}
              >
                <Text style={{ fontSize: 14, color: palette.text, lineHeight: 15 }}>▾</Text>
              </TouchableOpacity>
            </View>

            {isArabicOpen && (
              <ArabicKeyboard
                visible={true}
                palette={palette}
                fontFamily={fontFamily}
                targetHeight={effectiveArabicHeight}
                onInsert={handleInsert}
                onBackspace={handleBackspace}
                onClear={handleClear}
                onClose={dismiss}
              />
            )}

            {/* Android resize modunda ع -> TR geçişinde sistem klavyesi gelene kadar yüksekliği koru */}
            {Platform.OS === 'android' && !isArabicOpen && transitionHoldHeight > 0 && (
              <View
                pointerEvents="none"
                style={{ height: transitionHoldHeight, backgroundColor: palette.surface }}
              />
            )}
          </View>
        )}
      </View>
    </ArabicKeyboardContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  dock: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  segmentGroup: {
    flexDirection: 'row',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    padding: 2,
    gap: 2,
  },
  segmentBtn: {
    minWidth: 40,
    height: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  closeBtn: {
    width: 30,
    height: 26,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
