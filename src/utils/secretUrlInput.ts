/**
 * Android ignores TextInput secureTextEntry when keyboardType is "url"
 * (and often "email-address"). Use default on Android so masking works.
 */
export function webhookUrlKeyboardType(
  platformOS: string,
): 'default' | 'url' {
  return platformOS === 'android' ? 'default' : 'url';
}
