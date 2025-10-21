function formatWelcomeMessage(allowedUser, botCount, maxMessages) {
  return `
🎉 *MASS MESSAGE BOT 2025* 🎉
━━━━━━━━━━━━━━━━━━━━━━━━━━

👤 *Authorized User Only*
Welcome back, @${allowedUser}!

✨ *Available Commands:*
━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ /start \\- Show this message
✅ /send \\[number\\] \\[message\\] \\- Send messages
✅ /status \\- Check bot pool status
✅ /stats \\- View detailed statistics
✅ /help \\- Show help guide

🚀 *Features:*
━━━━━━━━━━━━━━━━━━━━━━━━━━
• 🤖 *${botCount} Bot Rotation* \\- Distributes load
• 📊 Send up to *${formatNumber(maxMessages)} messages*
• ⚡ Intelligent rate limit handling
• 🔄 Automatic bot rotation
• 📈 Real\\-time progress tracking
• 🎯 Optimized for maximum throughput
• 💎 Beautiful message formatting
• ⚙️ Webhook\\-based \\(24/7 uptime\\)

*Ready to send unlimited messages\\!*
`.trim();
}

function formatHelpMessage(botCount) {
  return `
📖 *BOT HELP GUIDE*
━━━━━━━━━━━━━━━━━━━━━━━━━━

*Usage Examples:*
\`/send 10000 Hello World\\!\`
\`/send 1000000 🚀 Unlimited Power\\!\`

*How It Works:*
━━━━━━━━━━━━━━━━━━━━━━━━━━
• Uses *${botCount} bots* in rotation
• Each bot handles messages independently
• Automatic load balancing
• Smart cooldown management
• Enhanced message formatting

*Commands:*
━━━━━━━━━━━━━━━━━━━━━━━━━━
• \`/send [num] [msg]\` \\- Send messages
• \`/stats\` \\- View bot pool statistics
• \`/status\` \\- Check system status
• \`/help\` \\- Show this guide

*Rate Limiting Strategy:*
━━━━━━━━━━━━━━━━━━━━━━━━━━
• Round\\-robin bot rotation
• Automatic cooldown when limits hit
• Other bots continue working
• Maximum throughput with minimal delays
`.trim();
}

function formatStatusMessage(allowedUser, botCount, maxMessages, batchSize, baseDelay) {
  return `
🤖 *MULTI\\-BOT SYSTEM STATUS*
━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ *Status:* 🟢 Online and Operational
👤 *Authorized User:* @${allowedUser}
🤖 *Active Bots:* ${botCount}
📊 *Maximum Messages:* ${formatNumber(maxMessages)}
⚡ *Batch Size:* ${batchSize} messages
⏱️ *Base Delay:* ${baseDelay}ms per message
🔄 *Auto Retry:* Enabled \\(3 attempts\\)
📈 *Progress Updates:* Every 1,000 messages

*Multi\\-Bot Features:*
━━━━━━━━━━━━━━━━━━━━━━━━━━
• Round\\-robin bot rotation
• Automatic cooldown management
• Independent bot operation
• Load distribution across all bots
• Real\\-time statistics tracking
• Webhook\\-based deployment

*Ready to send unlimited messages\\!*
Use /stats to see detailed bot statistics
`.trim();
}

function formatProgressMessage(messageNumber, totalMessages, sent, failed, rate, eta, botUsage) {
  const progress = (messageNumber / totalMessages) * 100;
  const progressBar = generateProgressBar(progress);
  const botDist = Object.entries(botUsage)
    .map(([i, count]) => `Bot${parseInt(i) + 1}: ${count}`)
    .join(' | ');

  return `
📤 *SENDING MESSAGES\\.\\.\\.*
━━━━━━━━━━━━━━━━━━━━━━━━━━

${progressBar} *${progress.toFixed(1)}%*

📊 *Progress:* ${formatNumber(messageNumber)}/${formatNumber(totalMessages)}
✅ *Sent:* ${formatNumber(sent)} | ❌ *Failed:* ${formatNumber(failed)}
⚡ *Rate:* ${rate.toFixed(1)} msg/sec
⏱️ *ETA:* ${formatTime(eta)}

🤖 *Bot Usage:*
${botDist}
`.trim();
}

function formatCompletionMessage(sent, failed, total, elapsed, avgRate) {
  const successRate = (sent / total) * 100;

  return `
🎉 *MESSAGE SENDING COMPLETE\\!*
━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ *Successfully sent:* ${formatNumber(sent)}
❌ *Failed:* ${formatNumber(failed)}
📈 *Success rate:* ${successRate.toFixed(1)}%
⏱️ *Total time:* ${formatTime(elapsed)}
⚡ *Average rate:* ${avgRate.toFixed(1)} msg/sec

💎 *All messages formatted beautifully\\!*
Use /stats for detailed bot statistics
`.trim();
}

function formatUserMessage(text, messageNumber) {
  return `
╔═══════════════════════════╗
║   *ASAR SI GAGO \\#${messageNumber}*   ║
╚═══════════════════════════╝

${text}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🩸🩸🩸🩸 SEH ON TOP 🩸🩸🩸🩸
`.trim();
}

function generateProgressBar(percentage) {
  const filled = Math.floor(percentage / 5);
  const empty = 20 - filled;
  return '▓'.repeat(filled) + '░'.repeat(empty);
}

function formatNumber(num) {
  if (num >= 1_000_000_000) {
    return (num / 1_000_000_000).toFixed(1) + 'B';
  }
  if (num >= 1_000_000) {
    return (num / 1_000_000).toFixed(1) + 'M';
  }
  if (num >= 1_000) {
    return (num / 1_000).toFixed(1) + 'K';
  }
  return num.toString();
}

function formatTime(seconds) {
  if (seconds < 60) {
    return `${Math.floor(seconds)}s`;
  }
  if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}m ${secs}s`;
  }
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${mins}m`;
}

module.exports = {
  formatWelcomeMessage,
  formatHelpMessage,
  formatStatusMessage,
  formatProgressMessage,
  formatCompletionMessage,
  formatUserMessage,
  formatNumber,
  formatTime
};
