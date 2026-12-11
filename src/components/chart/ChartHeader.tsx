import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ellipsis, Home } from 'lucide-react-native';

import { SUPPORTED_INSTRUMENT } from '../../constants/market';
import {
  colors,
  iconSizes,
  radii,
  shadows,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import { BrandMark } from '../brand/BrandMark';
import { DrawingToolsIcon } from './DrawingToolsIcon';

interface ChartHeaderProps {
  onOpenChartOptions?: () => void;
  onOpenDrawingTools?: () => void;
}

const GAINZALGO_HOME_URL = 'https://gainzalgo.com/';
const GAINZALGO_PRODUCT_URL = 'https://gainzalgo.com/charts';

export function ChartHeader({
  onOpenChartOptions,
  onOpenDrawingTools,
}: ChartHeaderProps) {
  const { width } = useWindowDimensions();
  const compactHome = width < 393;
  const compactInstrument = width < 360;

  return (
    <View style={styles.root}>
      <View style={styles.row}>
        <View style={styles.leftGroup}>
          <Pressable
            onPress={() => {
              void Linking.openURL(GAINZALGO_HOME_URL).catch(() => undefined);
            }}
            style={styles.homeHit}
            hitSlop={compactHome ? 6 : 4}
            accessibilityRole="link"
            accessibilityLabel="Open GainzAlgo home page"
            accessibilityHint="Opens gainzalgo.com in the browser"
          >
            <View style={styles.homeVisual}>
              <Home
                color={colors.textPrimary}
                size={iconSizes.sm}
                strokeWidth={2}
              />
              {compactHome ? null : <Text style={styles.homeLabel}>Home</Text>}
            </View>
          </Pressable>

          <View
            style={styles.instrument}
            accessibilityRole="text"
            accessibilityLabel={`${SUPPORTED_INSTRUMENT.displaySymbol}, Bitcoin`}
          >
            <View style={styles.btcBadge}>
              <Text style={styles.btcGlyph}>₿</Text>
            </View>
            <Text
              style={[
                styles.instrumentLabel,
                compactInstrument && styles.instrumentLabelCompact,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {SUPPORTED_INSTRUMENT.displaySymbol}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              void Linking.openURL(GAINZALGO_PRODUCT_URL).catch(() => undefined);
            }}
            style={styles.brandHit}
            hitSlop={6}
            accessibilityRole="link"
            accessibilityLabel="GainzAlgo product information"
            accessibilityHint="Opens GainzAlgo charts product page. This app uses SMA 20/44, not proprietary V2 Alpha."
          >
            <View style={styles.brandCapsule}>
              <BrandMark width={14} height={14.6} />
              <Text style={styles.brandCapsuleText}>GainzAlgo</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={onOpenChartOptions}
            disabled={!onOpenChartOptions}
            style={styles.actionHit}
            accessibilityRole="button"
            accessibilityLabel="Open chart options"
            accessibilityState={{ disabled: !onOpenChartOptions }}
          >
            <View style={styles.actionVisual}>
              <Ellipsis
                color={colors.textPrimary}
                size={iconSizes.md}
                strokeWidth={2}
              />
            </View>
          </Pressable>
          <Pressable
            onPress={onOpenDrawingTools}
            disabled={!onOpenDrawingTools}
            style={styles.actionHit}
            accessibilityRole="button"
            accessibilityLabel="Open drawing tools"
            accessibilityState={{ disabled: !onOpenDrawingTools }}
          >
            <View style={styles.actionVisual}>
              <DrawingToolsIcon size={18} color={colors.textPrimary} />
            </View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    borderBottomWidth: 1,
    borderBottomColor: colors.controlBorder,
    backgroundColor: colors.baseBackground,
  },
  row: {
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[6],
    gap: spacing[8],
  },
  leftGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
  },
  homeHit: {
    flexShrink: 0,
    justifyContent: 'center',
    minHeight: touchTargets.min,
  },
  homeVisual: {
    height: 36,
    minWidth: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[6],
    paddingHorizontal: spacing[10],
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: colors.baseBackground,
  },
  homeLabel: {
    fontFamily: typography.smallControl.fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    color: colors.textPrimary,
  },
  instrument: {
    flexShrink: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    paddingVertical: spacing[4],
  },
  btcBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7931A',
    flexShrink: 0,
  },
  btcGlyph: {
    color: colors.textWhite,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
  },
  instrumentLabel: {
    fontFamily: typography.input.fontFamily,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  instrumentLabelCompact: {
    fontSize: 14,
    lineHeight: 20,
  },
  brandHit: {
    flexShrink: 0,
    justifyContent: 'center',
    minHeight: touchTargets.min,
  },
  brandCapsule: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[6],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[6],
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(83,244,69,0.4)',
    backgroundColor: 'rgba(10,10,13,0.72)',
    ...shadows.accentGlow,
  },
  brandCapsuleText: {
    fontFamily: typography.option.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  actions: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
  },
  actionHit: {
    flexShrink: 0,
    minHeight: touchTargets.min,
    minWidth: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionVisual: {
    width: 46,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E1E28',
    backgroundColor: '#050508',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
