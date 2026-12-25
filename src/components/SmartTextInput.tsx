import React, { useEffect, useId, useRef } from 'react';
import { TextInput, TextInputProps } from 'react-native';
import {
  KeyboardMode,
  useGlobalArabicKeyboard,
} from '../context/ArabicKeyboardContext';

export interface SmartTextInputProps extends TextInputProps {
  /** Kutuya dokunulduğunda varsayılan açılış dili ('tr' veya 'ar') */
  keyboardMode?: KeyboardMode;
}

export function SmartTextInput({
  keyboardMode = 'tr',
  value,
  onChangeText,
  onFocus,
  onBlur,
  onSelectionChange,
  showSoftInputOnFocus,
  ...rest
}: SmartTextInputProps) {
  const inputId = useId();
  const inputRef = useRef<TextInput>(null);
  const selectionRef = useRef<{ start: number; end: number } | null>(null);
  const valueRef = useRef<string>(typeof value === 'string' ? value : '');
  const onChangeRef = useRef(onChangeText);
  const ctx = useGlobalArabicKeyboard();

  valueRef.current = typeof value === 'string' ? value : '';
  onChangeRef.current = onChangeText;

  const isThisActive = ctx.enabled && ctx.activeId === inputId;
  const suppressOsKeyboard = isThisActive && ctx.mode === 'ar';

  const makeHandle = () => ({
    id: inputId,
    defaultMode: keyboardMode,
    getValue: () => valueRef.current,
    setValue: (next: string) => onChangeRef.current?.(next),
    getSelection: () => selectionRef.current,
    setSelection: (pos: number) => {
      selectionRef.current = { start: pos, end: pos };
    },
    focusNative: () => inputRef.current?.focus(),
    blurNative: () => inputRef.current?.blur(),
  });

  useEffect(() => {
    if (isThisActive) {
      ctx.updateActiveHandle(makeHandle());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, isThisActive]);

  return (
    <TextInput
      ref={inputRef}
      value={value}
      onChangeText={onChangeText}
      showSoftInputOnFocus={
        showSoftInputOnFocus !== undefined
          ? showSoftInputOnFocus
          : !suppressOsKeyboard
      }
      onSelectionChange={(e) => {
        selectionRef.current = e.nativeEvent.selection;
        onSelectionChange?.(e);
      }}
      onFocus={(e) => {
        ctx.registerFocus(makeHandle());
        onFocus?.(e);
      }}
      onBlur={(e) => {
        ctx.notifyBlur(inputId);
        onBlur?.(e);
      }}
      {...rest}
    />
  );
}
