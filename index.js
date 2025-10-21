require('dotenv').config();
const express = require('express');
const { Telegraf } = require('telegraf');
const BotPool = require('./bot-pool');
const MessageSender = require('./message-sender');
const {
  formatWelcomeMessage,
  formatHelpMessage,
  formatStatusMessage,
  formatProgressMessage,
  formatCompletionMessage
} = require('./message-formatter');

const PORT = process.env.PORT || 3000;
const WEBHOOK_DOMAIN = process.env.WEBHOOK_DOMAIN;
const BOT_TOKENS = process.env.BOT_TOKENS.split(',');
const ALLOWED_USER = process.env.ALLOWED_USER;
const MAX_MESSAGES = 100_000_000_000;

const botPool = new BotPool(BOT_TOKENS);
botPool.initialize();

const mainBot = new Telegraf(BOT_TOKENS[0]);
const messageSender = new MessageSender(botPool);

const activeOperations = new Map();

function isAuthorized(ctx) {
  const user = ctx.from;
  if (user && user.username && user.username.toLowerCase() === ALLOWED_USER.toLowerCase()) {
    return true;
  }
  ctx.reply('❌ Unauthorized access. You are not allowed to use this bot.');
  return false;
}

mainBot.start(async (ctx) => {
  if (!isAuthorized(ctx)) return;

  const message = formatWelcomeMessage(ALLOWED_USER, BOT_TOKENS.length, MAX_MESSAGES);
  await ctx.reply(message, { parse_mode: 'MarkdownV2' });
});

mainBot.help(async (ctx) => {
  if (!isAuthorized(ctx)) return;

  const message = formatHelpMessage(BOT_TOKENS.length);
  await ctx.reply(message, { parse_mode: 'MarkdownV2' });
});

mainBot.command('status', async (ctx) => {
  if (!isAuthorized(ctx)) return;

  const message = formatStatusMessage(
    ALLOWED_USER,
    BOT_TOKENS.length,
    MAX_MESSAGES,
    40,
    30
  );
  await ctx.reply(message, { parse_mode: 'MarkdownV2' });
});

mainBot.command('stats', async (ctx) => {
  if (!isAuthorized(ctx)) return;

  const statsMessage = botPool.getStatsSummary();
  await ctx.reply(statsMessage, { parse_mode: 'Markdown' });
});

mainBot.command('send', async (ctx) => {
  if (!isAuthorized(ctx)) return;

  const args = ctx.message.text.split(' ').slice(1);

  if (args.length < 2) {
    await ctx.reply(
      '❌ *Usage:* `/send [number] [message]`\n' +
      'Example: `/send 10000 Hello World\\!`',
      { parse_mode: 'MarkdownV2' }
    );
    return;
  }

  const numMessages = parseInt(args[0]);
  const messageText = args.slice(1).join(' ');

  if (isNaN(numMessages) || numMessages <= 0) {
    await ctx.reply('❌ Number must be a positive integer');
    return;
  }

  if (numMessages > MAX_MESSAGES) {
    await ctx.reply(`❌ Maximum ${MAX_MESSAGES.toLocaleString()} messages allowed per command`);
    return;
  }

  if (activeOperations.has(ctx.chat.id)) {
    await ctx.reply('❌ Another message sending operation is already in progress for this chat');
    return;
  }

  activeOperations.set(ctx.chat.id, true);

  const progressMsg = await ctx.reply(
    '🚀 *Starting Multi\\-Bot Mass Send\\.\\.\\.*\n\n' +
    `📊 Target: ${numMessages.toLocaleString()} messages\n` +
    `🤖 Active Bots: ${BOT_TOKENS.length}\n` +
    '⏳ Initializing\\.\\.\\.',
    { parse_mode: 'MarkdownV2' }
  );

  try {
    const result = await messageSender.sendMessages(
      ctx.chat.id,
      messageText,
      numMessages,
      async (progress) => {
        try {
          const progressText = formatProgressMessage(
            progress.messageNumber,
            progress.totalMessages,
            progress.sent,
            progress.failed,
            progress.rate,
            progress.eta,
            progress.botUsage
          );

          await ctx.telegram.editMessageText(
            ctx.chat.id,
            progressMsg.message_id,
            undefined,
            progressText,
            { parse_mode: 'MarkdownV2' }
          );
        } catch (error) {
          console.log('Failed to update progress:', error.message);
        }
      }
    );

    const completionText = formatCompletionMessage(
      result.sent,
      result.failed,
      result.total,
      result.elapsed,
      result.avgRate
    );

    await ctx.telegram.editMessageText(
      ctx.chat.id,
      progressMsg.message_id,
      undefined,
      completionText,
      { parse_mode: 'MarkdownV2' }
    );

  } catch (error) {
    console.error('Error during message sending:', error);
    await ctx.reply(`❌ An error occurred: ${error.message}`);
  } finally {
    activeOperations.delete(ctx.chat.id);
  }
});

mainBot.command('stop', async (ctx) => {
  if (!isAuthorized(ctx)) return;

  if (activeOperations.has(ctx.chat.id)) {
    messageSender.stop();
    activeOperations.delete(ctx.chat.id);
    await ctx.reply('⏹️ *Message sending stopped*', { parse_mode: 'MarkdownV2' });
  } else {
    await ctx.reply('❌ No active message sending operation');
  }
});

mainBot.command('reset', async (ctx) => {
  if (!isAuthorized(ctx)) return;

  botPool.reset();
  await ctx.reply('🔄 *Bot statistics reset successfully*', { parse_mode: 'MarkdownV2' });
});

mainBot.catch((err, ctx) => {
  console.error('Bot error:', err);
});

const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    status: 'online',
    message: 'Multi-Bot Mass Message System 2025',
    bots: BOT_TOKENS.length,
    maxMessages: MAX_MESSAGES,
    uptime: process.uptime()
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

async function startBot() {
  try {
    if (WEBHOOK_DOMAIN && WEBHOOK_DOMAIN !== 'your-app-name.onrender.com') {
      const webhookUrl = `https://${WEBHOOK_DOMAIN}/webhook`;
      console.log(`Setting webhook to: ${webhookUrl}`);

      await mainBot.telegram.setWebhook(webhookUrl);

      app.use(mainBot.webhookCallback('/webhook'));

      console.log('✅ Webhook configured successfully');
    } else {
      console.log('⚠️  WEBHOOK_DOMAIN not set, starting in polling mode');
      console.log('⚠️  For 24/7 Render deployment, set WEBHOOK_DOMAIN in .env');

      mainBot.launch();
    }

    app.listen(PORT, () => {
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('🤖 Multi-Bot Mass Message System 2025');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log(`✅ Server running on port ${PORT}`);
      console.log(`👤 Authorized user: @${ALLOWED_USER}`);
      console.log(`🤖 Number of bots: ${BOT_TOKENS.length}`);
      console.log(`📊 Max messages: ${MAX_MESSAGES.toLocaleString()}`);
      console.log(`🔗 Webhook: ${WEBHOOK_DOMAIN || 'Not configured (polling mode)'}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    });

    process.once('SIGINT', () => {
      console.log('Received SIGINT, stopping bot...');
      mainBot.stop('SIGINT');
      process.exit(0);
    });

    process.once('SIGTERM', () => {
      console.log('Received SIGTERM, stopping bot...');
      mainBot.stop('SIGTERM');
      process.exit(0);
    });

  } catch (error) {
    console.error('Failed to start bot:', error);
    process.exit(1);
  }
}

startBot();
                    
