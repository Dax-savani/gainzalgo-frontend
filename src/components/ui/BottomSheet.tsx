import type { ElementRef, ReactNode, RefObject } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';

import { motion } from '../../constants/motion';
import {
  sheetTitleStyle,
  sheetVariants,
  type SheetVariant,
} from '../../constants/sheets';
import { colors, iconSizes, spacing, touchTargets } from '../../constants/theme';
import { DRAWING_TOOLS_LAYOUT } from '../../utils/drawingToolsLayout';
import {
  canStartSheetDismiss,
  clampSheetDragOffset,
  sheetBackdropOpacityForDrag,
  SHEET_DISMISS_DISTANCE_PX,
  SHEET_DISMISS_VELOCITY,
  shouldDismissSheetDrag,
  shouldRunExternalHideAnimation,
  shouldSheetDragActivate,
  type SheetDismissPhase,
} from '../../utils/bottomSheetDismiss';
import { computeSheetKeyboardViewport } from '../../utils/sheetKeyboardLayout';
import { AppText } from './AppText';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  variant?: SheetVariant;
  title?: string;
  /** Title alignment inside the shared title row (Chart options = center). */
  titleAlign?: 'center' | 'left';
  children: ReactNode;
  /**
   * Optional chrome above the scroll body.
   * Participates in dismiss-drag when interactiveDismiss is enabled.
   */
  header?: ReactNode;
  /**
   * Trailing control in the shared title row (e.g. Drawing tools Close chip).
   * Lives in the same drag chrome as Chart options' title — not a nested header.
   */
  headerEnd?: ReactNode;
  /**
   * Renders a dismiss control styled as the website drag handle.
   * Pressing it closes the sheet. Downward drag on the handle region
   * also dismisses when the gesture clears the threshold.
   */
  showHandle?: boolean;
  /** Optional close X (website Alerts sheet). */
  showClose?: boolean;
  /** Wrap children in a vertical ScrollView (Chart options). */
  scrollable?: boolean;
  /**
   * Optional ref to the internal ScrollView when scrollable.
   * Used by Chart options to land on TIMEFRAME without a visible jump.
   */
  scrollViewRef?: RefObject<ElementRef<typeof ScrollView> | null>;
  /**
   * Continuous drag-to-dismiss with animated backdrop.
   * Used by chart/alerts bottom sheets; leave false for unrelated surfaces.
   */
  interactiveDismiss?: boolean;
  /**
   * When false, skip animating dismiss and call onClose immediately
   * (e.g. Alerts unsaved-changes gate). Default allows dismiss.
   */
  canDismiss?: () => boolean;
  /**
   * When false, only the header chrome starts pull-to-dismiss — use for sheets
   * with a nested ScrollView (Alerts) so content scrolling stays intact.
   */
  contentPullToDismiss?: boolean;
  testID?: string;
  contentStyle?: StyleProp<ViewStyle>;
  /**
   * Enables the shared sheet keyboard viewport (safe-area → keyboard top,
   * overlap-only bottom reserve). Do not stack KeyboardAvoidingView.
   */
  keyboardAware?: boolean;
  /** Accessibility label for the drag handle / dismiss control. */
  dismissAccessibilityLabel?: string;
}

const HANDLE_DISMISS_DISTANCE = 56;
const HANDLE_DISMISS_VELOCITY = 0.85;

export function BottomSheet({
  visible,
  onClose,
  variant = 'chartOptions',
  title,
  titleAlign = 'center',
  children,
  header,
  headerEnd,
  showHandle = false,
  showClose = false,
  scrollable = false,
  scrollViewRef,
  interactiveDismiss = false,
  canDismiss,
  contentPullToDismiss = true,
  testID,
  contentStyle,
  keyboardAware = false,
  dismissAccessibilityLabel = 'Close sheet',
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const tokens = sheetVariants[variant];
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const canDismissRef = useRef(canDismiss);
  canDismissRef.current = canDismiss;
  const contentPullToDismissRef = useRef(contentPullToDismiss);
  contentPullToDismissRef.current = contentPullToDismiss;

  const translateY = useRef(new Animated.Value(0)).current;
  const backdropOpacity = useRef(new Animated.Value(1)).current;
  const [modalVisible, setModalVisible] = useState(visible);
  const phaseRef = useRef<SheetDismissPhase>('idle');
  const scrollOffsetRef = useRef(0);
  const dragFromChromeRef = useRef(false);
  const closedNotifiedRef = useRef(false);
  const [modalHeight, setModalHeight] = useState(height);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [keyboardScreenY, setKeyboardScreenY] = useState<number | null>(null);

  const keyboardViewport = useMemo(() => {
    if (!keyboardAware) {
      return null;
    }
    return computeSheetKeyboardViewport({
      modalHeight: modalHeight > 0 ? modalHeight : height,
      safeAreaTop: insets.top,
      safeAreaBottom: insets.bottom,
      keyboardHeight,
      keyboardScreenY,
      maxHeightRatio: tokens.maxHeightRatio,
    });
  }, [
    keyboardAware,
    modalHeight,
    height,
    insets.top,
    insets.bottom,
    keyboardHeight,
    keyboardScreenY,
    tokens.maxHeightRatio,
  ]);

  const maxHeight =
    keyboardViewport != null
      ? keyboardViewport.sheetMaxHeight
      : height * tokens.maxHeightRatio;
  const keyboardBottomReserve = keyboardViewport?.bottomReserve ?? 0;
  const keyboardOpen = Boolean(keyboardViewport?.keyboardVisible);
  const sheetHeightRef = useRef(Math.min(maxHeight, height * 0.7));

  useEffect(() => {
    if (!keyboardAware || !visible) {
      setKeyboardHeight(0);
      setKeyboardScreenY(null);
      return;
    }
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = Keyboard.addListener(showEvent, (event) => {
      const nextHeight = event.endCoordinates.height;
      const nextTop = event.endCoordinates.screenY;
      setKeyboardHeight(Number.isFinite(nextHeight) ? nextHeight : 0);
      setKeyboardScreenY(Number.isFinite(nextTop) ? nextTop : null);
    });
    const onHide = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
      setKeyboardScreenY(null);
    });
    return () => {
      onShow.remove();
      onHide.remove();
    };
  }, [keyboardAware, visible]);

  // Leave room for handle + title so the ScrollView receives a bounded height.
  const chromeAllowance =
    (showHandle ? tokens.handleTopMargin + tokens.handleHeight + 28 : spacing[12]) +
    (title ? 36 : 0) +
    (header ? 56 : 0) +
    (keyboardBottomReserve > 0
      ? tokens.outerPaddingBottom
      : Math.max(insets.bottom, tokens.outerPaddingBottom));
  const scrollMaxHeight = Math.max(160, maxHeight - chromeAllowance);

  const notifyClosed = useCallback(() => {
    if (closedNotifiedRef.current) {
      return;
    }
    closedNotifiedRef.current = true;
    onCloseRef.current();
  }, []);

  const finishDismiss = useCallback(
    (notify: boolean) => {
      // Keep translateY / backdrop at the dismissed values so the sheet cannot
      // flash back on-screen for a frame before the Modal unmounts.
      setModalVisible(false);
      phaseRef.current = 'hidden';
      scrollOffsetRef.current = 0;
      if (notify) {
        notifyClosed();
      }
    },
    [notifyClosed],
  );

  const animateDismiss = useCallback(
    (notify: boolean) => {
      if (phaseRef.current === 'dismissing' || phaseRef.current === 'hidden') {
        return;
      }
      phaseRef.current = 'dismissing';
      translateY.stopAnimation();
      backdropOpacity.stopAnimation();
      const distance = Math.max(sheetHeightRef.current, 240);
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: distance,
          duration: motion.exitMs,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: motion.exitMs,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (!finished) {
          // Interrupted — allow a later close to run.
          if (phaseRef.current === 'dismissing') {
            phaseRef.current = 'idle';
          }
          return;
        }
        finishDismiss(notify);
      });
    },
    [backdropOpacity, finishDismiss, translateY],
  );

  const beginDismissOrGate = useCallback(() => {
    if (canDismissRef.current && !canDismissRef.current()) {
      // Gated close (unsaved changes) — keep sheet visible, let parent open confirm.
      onCloseRef.current();
      return;
    }
    animateDismiss(true);
  }, [animateDismiss]);

  const requestClose = useCallback(() => {
    if (!interactiveDismiss) {
      onCloseRef.current();
      return;
    }
    if (
      phaseRef.current === 'dismissing' ||
      phaseRef.current === 'hidden' ||
      (!canStartSheetDismiss(phaseRef.current) &&
        phaseRef.current !== 'dragging')
    ) {
      return;
    }
    beginDismissOrGate();
  }, [beginDismissOrGate, interactiveDismiss]);

  /**
   * Android hardware Back hits Modal.onRequestClose. When the soft keyboard is
   * open, dismiss it first and keep the sheet open (X / backdrop still close).
   */
  const handleHardwareRequestClose = useCallback(() => {
    if (Keyboard.isVisible()) {
      Keyboard.dismiss();
      return;
    }
    requestClose();
  }, [requestClose]);

  const settleOpen = useCallback(() => {
    phaseRef.current = 'settling';
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 0,
        speed: 18,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: motion.enterMs,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        phaseRef.current = 'idle';
      }
    });
  }, [backdropOpacity, translateY]);

  const animateDismissRef = useRef(animateDismiss);
  animateDismissRef.current = animateDismiss;
  const wasVisibleRef = useRef(visible);

  useEffect(() => {
    if (!interactiveDismiss) {
      setModalVisible(visible);
      wasVisibleRef.current = visible;
      return;
    }

    const becameVisible = visible && !wasVisibleRef.current;
    const becameHidden = !visible && wasVisibleRef.current;
    wasVisibleRef.current = visible;

    if (becameVisible) {
      closedNotifiedRef.current = false;
      phaseRef.current = 'idle';
      setModalVisible(true);
      // Reset animation values only when preparing to open again.
      const startY = Math.max(sheetHeightRef.current, 280);
      translateY.setValue(startY);
      backdropOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: motion.enterMs,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: motion.enterMs,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished && phaseRef.current !== 'dismissing') {
          phaseRef.current = 'idle';
        }
      });
      return;
    }

    if (
      shouldRunExternalHideAnimation({
        becameHidden,
        phase: phaseRef.current,
        alreadyNotifiedClose: closedNotifiedRef.current,
      })
    ) {
      // Parent closed (Android Back / Close that sets visible=false) — animate then hide.
      animateDismissRef.current(false);
    }
  }, [backdropOpacity, interactiveDismiss, translateY, visible]);

  const onSheetLayout = useCallback((event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.height;
    if (next > 0) {
      sheetHeightRef.current = next;
    }
  }, []);

  const legacyHandlePan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_evt, gesture) =>
          gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderRelease: (_evt, gesture) => {
          const draggedAway =
            gesture.dy >= HANDLE_DISMISS_DISTANCE ||
            gesture.vy >= HANDLE_DISMISS_VELOCITY;
          const tapped =
            Math.abs(gesture.dy) < 10 &&
            Math.abs(gesture.dx) < 10 &&
            gesture.dy < HANDLE_DISMISS_DISTANCE;
          if (draggedAway || tapped) {
            onCloseRef.current();
          }
        },
        onPanResponderTerminate: (_evt, gesture) => {
          if (
            gesture.dy >= HANDLE_DISMISS_DISTANCE ||
            gesture.vy >= HANDLE_DISMISS_VELOCITY
          ) {
            onCloseRef.current();
          }
        },
      }),
    [],
  );

  const interactivePan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, gesture) => {
          if (!interactiveDismiss || !contentPullToDismissRef.current) {
            return false;
          }
          if (phaseRef.current === 'dismissing' || phaseRef.current === 'hidden') {
            return false;
          }
          return shouldSheetDragActivate({
            dy: gesture.dy,
            dx: gesture.dx,
            scrollOffset: scrollOffsetRef.current,
            fromDragChrome: dragFromChromeRef.current,
          });
        },
        onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
          if (
            !interactiveDismiss ||
            !contentPullToDismissRef.current ||
            phaseRef.current === 'dismissing' ||
            phaseRef.current === 'hidden'
          ) {
            return false;
          }
          return shouldSheetDragActivate({
            dy: gesture.dy,
            dx: gesture.dx,
            scrollOffset: scrollOffsetRef.current,
            fromDragChrome: dragFromChromeRef.current,
          });
        },
        onPanResponderGrant: () => {
          phaseRef.current = 'dragging';
          translateY.stopAnimation();
          backdropOpacity.stopAnimation();
        },
        onPanResponderMove: (_evt, gesture) => {
          const dy = clampSheetDragOffset(gesture.dy);
          translateY.setValue(dy);
          backdropOpacity.setValue(
            sheetBackdropOpacityForDrag(dy, sheetHeightRef.current),
          );
        },
        onPanResponderRelease: (_evt, gesture) => {
          dragFromChromeRef.current = false;
          const dy = clampSheetDragOffset(gesture.dy);
          if (
            shouldDismissSheetDrag({
              dy,
              vy: gesture.vy,
              distanceThreshold: SHEET_DISMISS_DISTANCE_PX,
              velocityThreshold: SHEET_DISMISS_VELOCITY,
            })
          ) {
            if (canDismissRef.current && !canDismissRef.current()) {
              settleOpen();
              onCloseRef.current();
              return;
            }
            animateDismiss(true);
            return;
          }
          settleOpen();
        },
        onPanResponderTerminate: () => {
          dragFromChromeRef.current = false;
          if (phaseRef.current === 'dragging') {
            settleOpen();
          }
        },
      }),
    [animateDismiss, backdropOpacity, interactiveDismiss, settleOpen, translateY],
  );

  const chromePan = useMemo(
    () =>
      PanResponder.create({
        // Claim like Chart options' working handle: deepest Pressable (Close)
        // still wins taps; empty title/header space becomes the sheet responder.
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_evt, gesture) => {
          dragFromChromeRef.current = true;
          return shouldSheetDragActivate({
            dy: gesture.dy,
            dx: gesture.dx,
            scrollOffset: 0,
            fromDragChrome: true,
          });
        },
        onMoveShouldSetPanResponderCapture: (_evt, gesture) => {
          dragFromChromeRef.current = true;
          return shouldSheetDragActivate({
            dy: gesture.dy,
            dx: gesture.dx,
            scrollOffset: 0,
            fromDragChrome: true,
          });
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          dragFromChromeRef.current = true;
          phaseRef.current = 'dragging';
          translateY.stopAnimation();
          backdropOpacity.stopAnimation();
        },
        onPanResponderMove: (_evt, gesture) => {
          const dy = clampSheetDragOffset(gesture.dy);
          translateY.setValue(dy);
          backdropOpacity.setValue(
            sheetBackdropOpacityForDrag(dy, sheetHeightRef.current),
          );
        },
        onPanResponderRelease: (_evt, gesture) => {
          dragFromChromeRef.current = false;
          const dy = clampSheetDragOffset(gesture.dy);
          if (
            shouldDismissSheetDrag({
              dy,
              vy: gesture.vy,
              distanceThreshold: SHEET_DISMISS_DISTANCE_PX,
              velocityThreshold: SHEET_DISMISS_VELOCITY,
            })
          ) {
            if (canDismissRef.current && !canDismissRef.current()) {
              settleOpen();
              onCloseRef.current();
              return;
            }
            animateDismiss(true);
            return;
          }
          settleOpen();
        },
        onPanResponderTerminate: () => {
          dragFromChromeRef.current = false;
          if (phaseRef.current === 'dragging') {
            settleOpen();
          }
        },
      }),
    [animateDismiss, backdropOpacity, settleOpen, translateY],
  );

  const body = scrollable ? (
    <ScrollView
      ref={scrollViewRef}
      style={[
        styles.scroll,
        keyboardOpen ? styles.scrollFlex : { maxHeight: scrollMaxHeight },
      ]}
      contentContainerStyle={[styles.scrollContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      // Layout adjustments while focusing must not dismiss the keyboard.
      keyboardDismissMode={keyboardOpen ? 'none' : 'on-drag'}
      nestedScrollEnabled
      bounces={!interactiveDismiss}
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={(event) => {
        scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
      }}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        styles.content,
        keyboardOpen ? styles.contentFlex : null,
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  const handleVisual = showHandle ? (
    <View
      style={[styles.handleHit, { marginTop: tokens.handleTopMargin }]}
      accessibilityRole="button"
      accessibilityLabel={dismissAccessibilityLabel}
      accessibilityHint="Drag down or activate to dismiss"
    >
      <View
        style={[
          styles.handle,
          {
            width: tokens.handleWidth,
            height: tokens.handleHeight,
            backgroundColor: tokens.handleColor,
          },
        ]}
      />
    </View>
  ) : null;

  const titleVisual =
    title || showClose || headerEnd ? (
      <View
        collapsable={false}
        style={[
          styles.titleRow,
          titleAlign === 'left' ? styles.titleRowLeft : null,
          // Same fill as sheet so Android hit-tests empty space (transparent
          // views pass touches through to ScrollView — Chart options avoids
          // this via the solid handle; Drawing tools had no such hit target).
          { backgroundColor: tokens.background },
        ]}
      >
        {showClose ? <View style={styles.titleSideSpacer} /> : null}
        {title ? (
          <AppText
            variant="sheetTitle"
            color={colors.textWhite}
            style={[
              styles.title,
              sheetTitleStyle,
              { color: colors.textWhite, textAlign: titleAlign },
              titleAlign === 'left' ? styles.titleLeft : null,
              showClose || headerEnd ? styles.titleWithClose : null,
            ]}
            numberOfLines={2}
          >
            {title}
          </AppText>
        ) : (
          <View style={styles.titleFlex} />
        )}
        {headerEnd}
        {showClose ? (
          <Pressable
            onPress={requestClose}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel={dismissAccessibilityLabel}
            hitSlop={8}
          >
            <X color={colors.textSecondary} size={iconSizes.md} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>
    ) : null;

  // Entire header chrome (handle + title row) — same architecture as Chart options.
  // Solid sheet-colored background makes empty header space a real Android hit target.
  const headerChrome =
    interactiveDismiss && (showHandle || title || showClose || headerEnd || header) ? (
      <View
        collapsable={false}
        {...chromePan.panHandlers}
        style={[styles.headerChrome, { backgroundColor: tokens.background }]}
        accessibilityLabel={dismissAccessibilityLabel}
      >
        {showHandle ? (
          <Pressable
            onPress={requestClose}
            accessibilityRole="button"
            accessibilityLabel={dismissAccessibilityLabel}
            accessibilityHint="Drag down or activate to dismiss"
          >
            {handleVisual}
          </Pressable>
        ) : null}
        {titleVisual}
        {header}
      </View>
    ) : (
      <>
        {showHandle ? (
          <View {...legacyHandlePan.panHandlers}>{handleVisual}</View>
        ) : null}
        {titleVisual}
        {header}
      </>
    );

  const sheetInner = (
    <>
      {headerChrome}
      {body}
    </>
  );

  const sheetPaddingBottom =
    keyboardBottomReserve > 0
      ? tokens.outerPaddingBottom
      : Math.max(insets.bottom, tokens.outerPaddingBottom);

  // When the keyboard is open, lock the sheet to the capped height so the
  // body can shrink/scroll without translating the header off-screen.
  const sheetSizeStyle = keyboardOpen
    ? { maxHeight, height: maxHeight }
    : { maxHeight };

  const sheet = interactiveDismiss ? (
    <Animated.View
      onLayout={onSheetLayout}
      style={[
        styles.sheet,
        keyboardOpen ? styles.sheetColumn : null,
        {
          backgroundColor: tokens.background,
          borderColor: tokens.borderColor,
          borderTopWidth: tokens.borderWidth,
          borderLeftWidth: tokens.borderWidth,
          borderRightWidth: tokens.borderWidth,
          borderBottomWidth: 0,
          borderTopLeftRadius: tokens.topRadius,
          borderTopRightRadius: tokens.topRadius,
          ...sheetSizeStyle,
          paddingHorizontal: tokens.contentPaddingHorizontal,
          paddingBottom: sheetPaddingBottom,
          transform: [{ translateY }],
        },
        styles.sheetElevation,
      ]}
      {...interactivePan.panHandlers}
    >
      {sheetInner}
    </Animated.View>
  ) : (
    <View
      style={[
        styles.sheet,
        keyboardOpen ? styles.sheetColumn : null,
        {
          backgroundColor: tokens.background,
          borderColor: tokens.borderColor,
          borderTopWidth: tokens.borderWidth,
          borderLeftWidth: tokens.borderWidth,
          borderRightWidth: tokens.borderWidth,
          borderBottomWidth: 0,
          borderTopLeftRadius: tokens.topRadius,
          borderTopRightRadius: tokens.topRadius,
          ...sheetSizeStyle,
          paddingHorizontal: tokens.contentPaddingHorizontal,
          paddingBottom: sheetPaddingBottom,
        },
        styles.sheetElevation,
      ]}
    >
      {sheetInner}
    </View>
  );

  const sheetSlot =
    keyboardAware || keyboardBottomReserve > 0 ? (
      <View
        style={[
          styles.keyboardWrap,
          keyboardBottomReserve > 0
            ? { paddingBottom: keyboardBottomReserve }
            : null,
        ]}
      >
        {sheet}
      </View>
    ) : (
      sheet
    );

  const onModalRootLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.height;
    if (Number.isFinite(next) && next > 0) {
      setModalHeight((current) => (Math.abs(current - next) < 1 ? current : next));
    }
  };

  return (
    <Modal
      transparent
      visible={interactiveDismiss ? modalVisible : visible}
      animationType={interactiveDismiss ? 'none' : 'fade'}
      onRequestClose={handleHardwareRequestClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.root} testID={testID} onLayout={onModalRootLayout}>
        {interactiveDismiss ? (
          <Animated.View
            pointerEvents="box-none"
            style={[styles.backdrop, { opacity: backdropOpacity }]}
          >
            <Pressable
              style={styles.backdropPress}
              onPress={requestClose}
              accessibilityRole="button"
              accessibilityLabel="Dismiss"
            />
          </Animated.View>
        ) : (
          <Pressable
            style={styles.backdrop}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
          />
        )}
        {sheetSlot}
      </View>
    </Modal>
  );
}

export const bottomSheetMotion = {
  enterMs: motion.enterMs,
  exitMs: motion.exitMs,
} as const;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlayStrong,
  },
  backdropPress: {
    flex: 1,
  },
  keyboardWrap: {
    width: '100%',
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    overflow: 'hidden',
  },
  sheetColumn: {
    flexDirection: 'column',
  },
  scrollFlex: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
  },
  contentFlex: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
  },
  sheetElevation: {
    // Approximate website multi-layer glow; Android elevation is limited.
    shadowColor: colors.accentPrimary,
    shadowOpacity: 0.34,
    shadowRadius: 17,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
  headerChrome: {
    width: '100%',
    alignSelf: 'stretch',
    flexGrow: 0,
    flexShrink: 0,
  },
  handleHit: {
    alignSelf: 'center',
    minHeight: 36,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  handle: {
    borderRadius: 999,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[2],
    marginBottom: spacing[4],
    minHeight: touchTargets.min * 0.75,
  },
  titleRowLeft: {
    marginTop: 0,
    marginBottom: DRAWING_TOOLS_LAYOUT.headerBottomMargin,
    minHeight: touchTargets.min,
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  titleLeft: {
    textAlign: 'left',
  },
  titleWithClose: {
    paddingHorizontal: 4,
  },
  titleFlex: {
    flex: 1,
  },
  titleSideSpacer: {
    width: touchTargets.min,
  },
  closeButton: {
    width: touchTargets.min,
    height: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexGrow: 0,
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingBottom: spacing[16],
    gap: spacing[16],
  },
});
