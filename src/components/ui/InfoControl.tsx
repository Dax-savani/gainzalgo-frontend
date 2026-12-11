import { CircleHelp } from 'lucide-react-native';

import { colors, iconSizes } from '../../constants/theme';
import { IconButton, type IconButtonProps } from './IconButton';

export interface InfoControlProps
  extends Omit<IconButtonProps, 'icon' | 'accessibilityLabel'> {
  accessibilityLabel?: string;
}

/** Information / help control using verified muted information color. */
export function InfoControl({
  accessibilityLabel = 'More information',
  ...rest
}: InfoControlProps) {
  return (
    <IconButton
      {...rest}
      accessibilityLabel={accessibilityLabel}
      icon={
        <CircleHelp
          color={colors.textInformation}
          size={iconSizes.sm}
          strokeWidth={2}
        />
      }
    />
  );
}
