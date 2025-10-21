const { formatUserMessage } = require('./message-formatter');

class MessageSender {
  constructor(botPool) {
    this.botPool = botPool;
    this.isActive = false;
  }

  async sendSingleMessage(chatId, text, messageNumber, retryCount = 3) {
    for (let attempt = 0; attempt < retryCount; attempt++) {
      try {
        const { bot, statsIndex } = this.botPool.getNextBot();

        const formattedMessage = formatUserMessage(text, messageNumber);

        await bot.telegram.sendMessage(chatId, formattedMessage, {
          parse_mode: 'MarkdownV2'
        });

        this.botPool.updateStats(statsIndex, true);
        return { success: true, botIndex: statsIndex };

      } catch (error) {
        const { statsIndex } = this.botPool.getNextBot();

        if (error.response && error.response.error_code === 429) {
          const retryAfter = error.response.parameters?.retry_after || 30;
          console.log(`Bot ${statsIndex + 1} rate limited. Cooldown: ${retryAfter}s`);
          this.botPool.addCooldown(statsIndex, retryAfter + 1);

          if (attempt < retryCount - 1) {
            await this.sleep(500);
            continue;
          }
        } else if (error.code === 'ETIMEDOUT' || error.code === 'ECONNRESET') {
          console.log(`Network error on bot ${statsIndex + 1} (attempt ${attempt + 1}/${retryCount})`);
          if (attempt < retryCount - 1) {
            await this.sleep(Math.pow(2, attempt) * 1000);
            continue;
          }
        } else {
          console.error(`Error on bot ${statsIndex + 1}:`, error.message);
          this.botPool.updateStats(statsIndex, false);
          return { success: false, botIndex: statsIndex };
        }
      }
    }

    return { success: false, botIndex: -1 };
  }

  async sendMessages(chatId, messageText, numMessages, onProgress) {
    if (this.isActive) {
      throw new Error('Another message sending operation is already in progress');
    }

    this.isActive = true;
    let sentCount = 0;
    let failedCount = 0;
    const startTime = Date.now();
    const botUsage = {};

    const batchSize = 40;
    const batchDelay = 1000;
    const baseDelay = 30;

    try {
      for (let i = 0; i < numMessages; i++) {
        if (!this.isActive) {
          console.log('Message sending cancelled');
          break;
        }

        const messageNumber = i + 1;

        const result = await this.sendSingleMessage(
          chatId,
          messageText,
          messageNumber
        );

        if (result.success) {
          sentCount++;
          if (result.botIndex >= 0) {
            botUsage[result.botIndex] = (botUsage[result.botIndex] || 0) + 1;
          }
        } else {
          failedCount++;
        }

        if (messageNumber % batchSize === 0) {
          await this.sleep(batchDelay);
        } else {
          await this.sleep(baseDelay);
        }

        if (messageNumber % 1000 === 0 || messageNumber === numMessages) {
          const elapsed = (Date.now() - startTime) / 1000;
          const rate = sentCount / elapsed;
          const eta = rate > 0 ? (numMessages - messageNumber) / rate : 0;

          await onProgress({
            messageNumber,
            totalMessages: numMessages,
            sent: sentCount,
            failed: failedCount,
            rate,
            eta,
            botUsage
          });
        }
      }

      const elapsed = (Date.now() - startTime) / 1000;
      const finalRate = sentCount / elapsed;

      return {
        sent: sentCount,
        failed: failedCount,
        total: numMessages,
        elapsed,
        avgRate: finalRate
      };

    } finally {
      this.isActive = false;
    }
  }

  stop() {
    this.isActive = false;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = MessageSender;
