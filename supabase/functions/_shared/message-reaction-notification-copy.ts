export function getMessageReactionCopy(
  emoji: string | null | undefined
): string {
  switch (emoji) {
    case '👍': return '👍 your message.';
    case '❤️': return '❤️ your message.';
    case '😂': return '😂 at your message.';
    case '😮': return 'was 😮 by your message.';
    case '😢': return 'was 😢 by your message.';
    default: return `${emoji || 'Reacted to'} your message.`;
  }
}
