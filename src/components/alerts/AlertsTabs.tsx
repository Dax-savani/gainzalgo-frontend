import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, touchTargets, typography } from '../../constants/theme';
import type { AlertsTabId } from '../../types/alerts';

const TABS: Array<{ id: AlertsTabId; label: string }> = [
  { id: 'this-chart', label: 'This chart' },
  { id: 'all-alerts', label: 'All alerts' },
  { id: 'destinations', label: 'Destinations' },
];

interface AlertsTabsProps {
  active: AlertsTabId;
  onChange: (tab: AlertsTabId) => void;
}

/**
 * Website-style three-tab group.
 * Group #101210 · selected #53F445 / #050508 · unselected #F0F0F2.
 */
export function AlertsTabs({ active, onChange }: AlertsTabsProps) {
  return (
    <View style={styles.root} accessibilityRole="tablist">
      {TABS.map((tab) => {
        const selected = tab.id === active;
        return (
          <Pressable
            key={tab.id}
            style={[styles.tab, selected && styles.tabActive]}
            onPress={() => onChange(tab.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={tab.label}
          >
            <Text style={[styles.label, selected && styles.labelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    gap: 2,
    padding: 2,
    borderRadius: 16,
    backgroundColor: '#101210',
  },
  tab: {
    flex: 1,
    minHeight: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: colors.accentPrimary,
  },
  label: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    fontWeight: '600',
    color: '#F0F0F2',
    textAlign: 'center',
  },
  labelActive: {
    color: '#050508',
    fontWeight: '700',
  },
});
