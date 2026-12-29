import Ionicons from '@expo/vector-icons/Ionicons';
import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';

import i18n from '../i18n';
import { ThemeContext } from '../theme/ThemeContext';
import { lightTokens, RADIUS } from '../theme/tokens';
import { GlassContainer } from './GlassContainer';

type Props = { children: ReactNode };
type State = { hasError: boolean };

export class ErrorBoundary extends Component<Props, State> {
  static contextType = ThemeContext;
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary:', error.message, info.componentStack);
  }

  private reset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    const colors =
      (this.context as { colors?: typeof lightTokens } | null)?.colors ?? lightTokens;

    return (
      <View className="flex-1 items-center justify-center px-[24px]">
        <GlassContainer flat padding={24} radius={RADIUS.lg} className="w-full">
          <View className="items-center">
            <View className="h-[72px] w-[72px] items-center justify-center rounded-pill bg-sunken">
              <Ionicons name="alert-circle-outline" size={32} color={colors.bad} />
            </View>
            <Text className="mt-[14px] text-center font-semibold text-[17px] text-ink">
              {i18n.t('errors.generic')}
            </Text>
            <Text className="mt-[6px] text-center text-[13px] leading-[18px] text-muted">
              {i18n.t('errors.genericText')}
            </Text>
            <Pressable
              onPress={this.reset}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('errors.retry')}
              className="mt-[18px] h-[52px] items-center justify-center rounded-btn bg-brand px-[28px]"
            >
              <Text
                className="font-semibold text-[16px]"
                style={{ color: colors.onBrand }}
              >{i18n.t('errors.retry')}</Text>
            </Pressable>
          </View>
        </GlassContainer>
      </View>
    );
  }
}
