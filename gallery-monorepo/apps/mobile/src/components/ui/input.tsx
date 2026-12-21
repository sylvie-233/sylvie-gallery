import { forwardRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {
  StyleProp,
  TextInputInstance,
  TextInputProps,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { Search, X } from 'lucide-react-native';

import { colors, radius } from '@/theme';

interface FormInputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  right?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  hint?: string;
}

/** 表单输入框：深色面板 + 聚焦玫红描边 + 错误提示。 */
export const FormInput = forwardRef<TextInputInstance, FormInputProps>(function FormInput(
  { label, error, right, containerStyle, inputStyle, hint, multiline, editable = true, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.field, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.inputWrap,
          multiline && styles.inputWrapMultiline,
          focused && styles.inputWrapFocused,
          Boolean(error) && styles.inputWrapError,
          !editable && styles.inputWrapDisabled,
        ]}
      >
        <TextInput
          ref={ref}
          {...rest}
          editable={editable}
          multiline={multiline}
          placeholderTextColor={colors.text3}
          selectionColor={colors.brand}
          onFocus={(event) => {
            setFocused(true);
            rest.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            rest.onBlur?.(event);
          }}
          style={[styles.input, multiline && styles.inputMultiline, inputStyle]}
        />
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!error && hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
});

interface SearchBarProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  onClear?: () => void;
  style?: StyleProp<ViewStyle>;
  autoFocus?: boolean;
}

/** 搜索框：Header 与公告页、作者页共用。 */
export function SearchBar({
  value,
  onChangeText,
  placeholder = '搜索',
  onSubmit,
  onClear,
  style,
  autoFocus,
}: SearchBarProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.searchWrap, focused && styles.inputWrapFocused, style]}>
      <Search size={15} color={colors.text3} strokeWidth={2} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text3}
        selectionColor={colors.brand}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.searchInput}
        accessibilityLabel={placeholder}
      />
      {value.length > 0 && onClear ? (
        <Pressable onPress={onClear} hitSlop={10} accessibilityLabel="清空搜索">
          <X size={15} color={colors.text3} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: {
    color: colors.text2,
    fontSize: 12,
    fontWeight: '600',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    paddingHorizontal: 12,
  },
  inputWrapMultiline: {
    alignItems: 'flex-start',
    minHeight: 96,
    paddingVertical: 8,
  },
  inputWrapFocused: {
    borderColor: 'rgba(255,45,85,0.55)',
    backgroundColor: '#16161a',
  },
  inputWrapError: {
    borderColor: 'rgba(255,91,120,0.7)',
  },
  inputWrapDisabled: {
    opacity: 0.6,
  },
  input: {
    flex: 1,
    color: colors.text1,
    fontSize: 14,
    paddingVertical: 8,
    includeFontPadding: false,
  },
  inputMultiline: {
    minHeight: 78,
    paddingVertical: 0,
    textAlignVertical: 'top',
    lineHeight: 22,
  },
  right: {
    marginLeft: 8,
  },
  error: {
    color: colors.brand2,
    fontSize: 12,
    lineHeight: 17,
  },
  hint: {
    color: colors.text3,
    fontSize: 11.5,
    lineHeight: 17,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 38,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface1,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    color: colors.text1,
    fontSize: 13.5,
    paddingVertical: 0,
    includeFontPadding: false,
  },
});
