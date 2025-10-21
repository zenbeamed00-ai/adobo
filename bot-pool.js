const { Telegraf } = require('telegraf');

class BotPool {
  constructor(tokens) {
    this.tokens = tokens;
    this.bots = [];
    this.currentIndex = 0;
    this.cooldowns = [];
    this.stats = [];
  }

  initialize() {
    for (let i = 0; i < this.tokens.length; i++) {
      const bot = new Telegraf(this.tokens[i]);
      this.bots.push(bot);
      this.stats.push({
        index: i + 1,
        sent: 0,
        failed: 0,
        rateLimited: 0,
        lastUsed: 0
      });
    }
    console.log(`✅ Initialized ${this.bots.length} bot instances`);
  }

  getNextBot() {
    const currentTime = Date.now();

    this.cooldowns = this.cooldowns.filter(cd => cd.until > currentTime);
    const cooledDownIndices = new Set(this.cooldowns.map(cd => cd.index));

    let attempts = 0;
    while (attempts < this.bots.length) {
      if (!cooledDownIndices.has(this.currentIndex)) {
        const bot = this.bots[this.currentIndex];
        const statsIndex = this.currentIndex;
        this.currentIndex = (this.currentIndex + 1) % this.bots.length;
        return { bot, statsIndex };
      }
      this.currentIndex = (this.currentIndex + 1) % this.bots.length;
      attempts++;
    }

    const oldest = this.cooldowns[0];
    return { bot: this.bots[oldest.index], statsIndex: oldest.index };
  }

  addCooldown(botIndex, seconds) {
    const cooldownUntil = Date.now() + (seconds * 1000);
    this.cooldowns.push({ index: botIndex, until: cooldownUntil });
    this.stats[botIndex].rateLimited++;
  }

  updateStats(botIndex, success) {
    if (success) {
      this.stats[botIndex].sent++;
    } else {
      this.stats[botIndex].failed++;
    }
    this.stats[botIndex].lastUsed = Date.now();
  }

  getStatsSummary() {
    const totalSent = this.stats.reduce((sum, s) => sum + s.sent, 0);
    const totalFailed = this.stats.reduce((sum, s) => sum + s.failed, 0);
    const totalRateLimited = this.stats.reduce((sum, s) => sum + s.rateLimited, 0);

    let summary = '📊 *Bot Pool Statistics*\n\n';

    for (const stat of this.stats) {
      summary += `🤖 *Bot ${stat.index}*\n`;
      summary += `  ✅ Sent: ${stat.sent.toLocaleString()}\n`;
      summary += `  ❌ Failed: ${stat.failed.toLocaleString()}\n`;
      summary += `  ⏸️ Rate Limited: ${stat.rateLimited}\n\n`;
    }

    summary += `*Totals:*\n`;
    summary += `✅ Total Sent: ${totalSent.toLocaleString()}\n`;
    summary += `❌ Total Failed: ${totalFailed.toLocaleString()}\n`;
    summary += `⏸️ Total Rate Limits: ${totalRateLimited}`;

    return summary;
  }

  reset() {
    for (const stat of this.stats) {
      stat.sent = 0;
      stat.failed = 0;
      stat.rateLimited = 0;
      stat.lastUsed = 0;
    }
    this.cooldowns = [];
  }
}

module.exports = BotPool;
      
