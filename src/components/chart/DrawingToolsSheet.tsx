import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  colors,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import { DRAWING_TOOLS_CATALOG } from '../../constants/drawingToolsCatalog';
import { useDrawingStore } from '../../store/drawingStore';
import type { DrawingToolId } from '../../types/drawings';
import {
  chunkToolsIntoRows,
  DRAWING_CATEGORY_ORDER,
  DRAWING_TOOLS_LAYOUT,
  type DrawingCategoryName,
  resolveDrawingToolColumns,
} from '../../utils/drawingToolsLayout';
import { DRAWING_TOOLS_SHEET_DISMISS } from '../../utils/drawingToolsSheetDismiss';
import { BottomSheet } from '../ui/BottomSheet';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export interface DrawingToolsSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectTool: (tool: DrawingToolId) => void;
  drawingsDisabled?: boolean;
  disabledReason?: string;
  /** Fired after Clear all succeeds (drawings removed, undoable). */
  onClearedAll?: () => void;
}

export function DrawingToolsSheet({
  visible,
  onClose,
  onSelectTool,
  drawingsDisabled = false,
  disabledReason,
  onClearedAll,
}: DrawingToolsSheetProps) {
  const { width } = useWindowDimensions();
  const columns = resolveDrawingToolColumns(width);
  const [query, setQuery] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [expanded, setExpanded] = useState<Record<DrawingCategoryName, boolean>>({
    Cursors: true,
    'Lines and Arrows': true,
  });

  const selectedTool = useDrawingStore((state) => state.selectedTool);
  const undoStackLength = useDrawingStore((state) => state.undoStack.length);
  const redoStackLength = useDrawingStore((state) => state.redoStack.length);
  const drawingCount = useDrawingStore((state) => state.drawings.length);
  const undo = useDrawingStore((state) => state.undo);
  const redo = useDrawingStore((state) => state.redo);
  const clearAll = useDrawingStore((state) => state.clearAll);

  const canUndo = undoStackLength > 0;
  const canRedo = redoStackLength > 0;
  const searching = query.trim().length > 0;

  useEffect(() => {
    if (!visible) {
      setConfirmClearOpen(false);
      setClearing(false);
      setQuery('');
    }
  }, [visible]);

  const toolsByCategory = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return DRAWING_CATEGORY_ORDER.map((category) => ({
      category,
      tools: DRAWING_TOOLS_CATALOG.filter((tool) => {
        if (!tool.supported || tool.category !== category) {
          return false;
        }
        if (!normalizedQuery) {
          return true;
        }
        return (
          tool.label.toLowerCase().includes(normalizedQuery) ||
          tool.description.toLowerCase().includes(normalizedQuery) ||
          tool.category.toLowerCase().includes(normalizedQuery)
        );
      }),
    })).filter((group) => group.tools.length > 0);
  }, [query]);

  const selectTool = (tool: DrawingToolId) => {
    if (drawingsDisabled) {
      return;
    }
    onSelectTool(tool);
    onClose();
  };

  const handleConfirmClear = () => {
    if (clearing || drawingCount === 0) {
      return;
    }
    setClearing(true);
    clearAll();
    setConfirmClearOpen(false);
    setClearing(false);
    onClose();
    onClearedAll?.();
  };

  return (
    <>
      <BottomSheet
        visible={visible && !confirmClearOpen}
        onClose={onClose}
        variant="drawingTools"
        title="Drawing tools"
        showHandle={DRAWING_TOOLS_SHEET_DISMISS.showHandle}
        scrollable
        keyboardAware
        interactiveDismiss={DRAWING_TOOLS_SHEET_DISMISS.interactiveDismiss}
        contentPullToDismiss={DRAWING_TOOLS_SHEET_DISMISS.contentPullToDismiss}
        testID="drawing-tools-sheet"
        contentStyle={styles.sheetContent}
      >
        <View style={styles.searchField}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search tools"
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.accentPrimary}
            style={styles.searchInput}
            returnKeyType="search"
            accessibilityLabel="Search tools"
          />
        </View>

        {drawingsDisabled ? (
          <Text style={styles.disabledReason}>
            {disabledReason ?? 'Drawing tools are unavailable right now.'}
          </Text>
        ) : null}

        <View style={styles.categories}>
          {toolsByCategory.map(({ category, tools }, index) => {
            const isExpanded = searching || expanded[category];
            const rows = chunkToolsIntoRows(tools, columns);
            return (
              <View key={category}>
                {index > 0 ? <View style={styles.separator} /> : null}
                <Pressable
                  style={styles.categoryHeader}
                  onPress={() => {
                    if (searching) {
                      return;
                    }
                    setExpanded((current) => ({
                      ...current,
                      [category]: !current[category],
                    }));
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isExpanded }}
                  accessibilityLabel={`${category}, ${isExpanded ? 'expanded' : 'collapsed'}`}
                >
                  <Text style={styles.caret}>{isExpanded ? '▼' : '▶'}</Text>
                  <Text style={styles.categoryTitle}>{category}</Text>
                </Pressable>

                {isExpanded ? (
                  <View style={styles.grid}>
                    {rows.map((row, rowIndex) => (
                      <View key={`${category}-${rowIndex}`} style={styles.gridRow}>
                        {row.map((tool) => {
                          const selected = tool.id === selectedTool;
                          return (
                            <Pressable
                              key={tool.id}
                              style={[
                                styles.toolHit,
                                columns === 1 && styles.toolHitFull,
                              ]}
                              onPress={() => selectTool(tool.id)}
                              disabled={drawingsDisabled}
                              accessibilityRole="button"
                              accessibilityState={{
                                selected,
                                disabled: drawingsDisabled,
                              }}
                              accessibilityLabel={tool.label}
                            >
                              <View
                                style={[
                                  styles.toolVisual,
                                  selected && styles.toolVisualSelected,
                                  drawingsDisabled && styles.disabled,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.toolGlyph,
                                    selected && styles.toolTextSelected,
                                  ]}
                                >
                                  {tool.glyph}
                                </Text>
                                <Text
                                  style={[
                                    styles.toolLabel,
                                    selected && styles.toolTextSelected,
                                  ]}
                                  numberOfLines={1}
                                >
                                  {tool.label}
                                </Text>
                              </View>
                            </Pressable>
                          );
                        })}
                        {columns === 2 && row.length === 1 ? (
                          <View style={styles.toolHitSpacer} />
                        ) : null}
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
          {toolsByCategory.length === 0 ? (
            <Text style={styles.emptyText}>
              No supported drawing tools match “{query.trim()}”.
            </Text>
          ) : null}
        </View>

        <View style={styles.footer}>
          <Pressable
            style={styles.footerHit}
            onPress={undo}
            disabled={!canUndo}
            accessibilityRole="button"
            accessibilityLabel="Undo drawing"
            accessibilityState={{ disabled: !canUndo }}
          >
            <View style={[styles.footerVisual, !canUndo && styles.disabled]}>
              <Text style={styles.footerButtonText}>Undo</Text>
            </View>
          </Pressable>
          <Pressable
            style={styles.footerHit}
            onPress={redo}
            disabled={!canRedo}
            accessibilityRole="button"
            accessibilityLabel="Redo drawing"
            accessibilityState={{ disabled: !canRedo }}
          >
            <View style={[styles.footerVisual, !canRedo && styles.disabled]}>
              <Text style={styles.footerButtonText}>Redo</Text>
            </View>
          </Pressable>
          {drawingCount > 0 ? (
            <Pressable
              style={[styles.footerHit, styles.clearHit]}
              onPress={() => setConfirmClearOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Clear all drawings"
            >
              <View style={[styles.footerVisual, styles.clearVisual]}>
                <Text style={styles.clearButtonText}>Clear all</Text>
              </View>
            </Pressable>
          ) : null}
        </View>
      </BottomSheet>

      <ConfirmDialog
        visible={confirmClearOpen}
        title="Clear all drawings?"
        description="This removes every drawing from the chart. You can undo this action."
        cancelLabel="Cancel"
        confirmLabel="Clear all"
        variant="destructive"
        confirming={clearing}
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={handleConfirmClear}
        testID="clear-drawings-confirm"
      />
    </>
  );
}

const styles = StyleSheet.create({
  sheetContent: {
    paddingBottom: spacing[8],
    gap: 0,
  },
  searchField: {
    height: DRAWING_TOOLS_LAYOUT.searchHeight,
    marginBottom: DRAWING_TOOLS_LAYOUT.searchBottomMargin,
    borderRadius: DRAWING_TOOLS_LAYOUT.searchRadius,
    borderWidth: 1,
    borderColor: '#60616B',
    backgroundColor: '#050508',
    justifyContent: 'center',
    paddingHorizontal: spacing[12],
  },
  searchInput: {
    paddingVertical: spacing[6],
    color: colors.textPrimary,
    fontFamily: typography.input.fontFamily,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
  },
  disabledReason: {
    ...typography.caption,
    color: colors.textInformation,
    lineHeight: 17,
    marginBottom: spacing[8],
  },
  categories: {
    gap: 0,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: DRAWING_TOOLS_LAYOUT.categorySeparator,
  },
  categoryHeader: {
    minHeight: DRAWING_TOOLS_LAYOUT.categoryRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
  },
  caret: {
    width: 14,
    fontSize: 10,
    lineHeight: 14,
    color: colors.textWhite,
    textAlign: 'center',
  },
  categoryTitle: {
    fontFamily: typography.option.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.textWhite,
  },
  grid: {
    gap: DRAWING_TOOLS_LAYOUT.toolGap,
    paddingBottom: spacing[8],
  },
  gridRow: {
    flexDirection: 'row',
    gap: DRAWING_TOOLS_LAYOUT.toolGap,
  },
  toolHit: {
    flex: 1,
    minHeight: touchTargets.min,
    justifyContent: 'center',
  },
  toolHitFull: {
    flex: 1,
  },
  toolHitSpacer: {
    flex: 1,
  },
  toolVisual: {
    minHeight: DRAWING_TOOLS_LAYOUT.toolVisibleHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[8],
    paddingHorizontal: spacing[12],
    borderRadius: DRAWING_TOOLS_LAYOUT.toolRadius,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: DRAWING_TOOLS_LAYOUT.toolBackground,
  },
  toolVisualSelected: {
    borderColor: 'rgba(83,244,69,0.45)',
    backgroundColor: 'rgba(83,244,69,0.15)',
  },
  toolGlyph: {
    fontSize: 14,
    lineHeight: 18,
    color: colors.textWhite,
  },
  toolLabel: {
    fontFamily: typography.option.fontFamily,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '400',
    color: colors.textWhite,
    flexShrink: 1,
  },
  toolTextSelected: {
    color: colors.accentPrimary,
  },
  emptyText: {
    ...typography.caption,
    color: colors.textMuted,
    paddingVertical: spacing[16],
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DRAWING_TOOLS_LAYOUT.footerGap,
    paddingTop: spacing[12],
    marginTop: spacing[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: DRAWING_TOOLS_LAYOUT.categorySeparator,
  },
  footerHit: {
    minHeight: touchTargets.min,
    justifyContent: 'center',
  },
  footerVisual: {
    minHeight: 36,
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[6],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#1E1E28',
    backgroundColor: '#050508',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerButtonText: {
    fontFamily: typography.smallControl.fontFamily,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  clearHit: {
    marginLeft: 'auto',
  },
  clearVisual: {
    borderColor: 'rgba(255,77,109,0.35)',
  },
  clearButtonText: {
    fontFamily: typography.smallControl.fontFamily,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '500',
    color: colors.candleBearish,
  },
  disabled: {
    opacity: 0.4,
  },
});
