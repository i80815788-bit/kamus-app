import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArabicKeyboard } from '../components/ArabicKeyboard';
import { ThemePalette } from '../theme/tokens';
import { ArabicFontPreset } from '../types/dictionary';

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
  const activeHandleRef = useRef<ActiveInputHandle | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const showSub = Keyboard.addListener('keyboardWillShow', (e) => {
      setOsKeyboardHeight(e.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener('keyboardWillHide', () => {
      setOsKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const dismiss = useCallback(() => {
    const cur = activeHandleRef.current;
    activeHandleRef.current = null;
    setActiveId(null);
    setModeState('tr');
    setOsKeyboardHeight(0);
    if (cur?.blurNative) cur.blurNative();
    Keyboard.dismiss();
  }, []);

  // Ayarlardan kapatıldığında açık klavye/şeridi hemen gizle
  useEffect(() => {
    if (!enabled) {
      activeHandleRef.current = null;
      setActiveId(null);
      setModeState('tr');
      setOsKeyboardHeight(0);
    }
  }, [enabled]);

  const registerFocus = useCallback(
    (handle: ActiveInputHandle) => {
      if (!enabled) return;
      activeHandleRef.current = handle;
      setActiveId(handle.id);
      setModeState(handle.defaultMode);
      if (handle.defaultMode === 'ar') {
        Keyboard.dismiss();
      }
    },
    [enabled],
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
        if (activeHandleRef.current?.id === id && mode === 'tr') {
          activeHandleRef.current = null;
          setActiveId(null);
        }
      }, 120);
    }
  }, [mode]);

  const setMode = useCallback(
    (nextMode: KeyboardMode) => {
      if (!enabled) return;
      setModeState(nextMode);
      const cur = activeHandleRef.current;
      if (nextMode === 'ar') {
        Keyboard.dismiss();
      } else if (cur?.focusNative) {
        setTimeout(() => cur.focusNative?.(), 40);
      }
    },
    [enabled],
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
              Platform.OS === 'ios' && !isArabicOpen && osKeyboardHeight > 0
                ? { marginBottom: osKeyboardHeight }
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
                  borderBottomWidth: isArabicOpen ? StyleSheet.hairlineWidth : 0,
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
                onInsert={handleInsert}
                onBackspace={handleBackspace}
                onClear={handleClear}
                onClose={dismiss}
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
