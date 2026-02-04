import { Telegraf } from 'telegraf';
import fetch from 'node-fetch';
import 'dotenv/config';

// Configuration
const config = {
  bridgeBotToken: process.env.BRIDGE_BOT_TOKEN || '',
  botA: {
    name: 'Bot A',
    gatewayUrl: process.env.BOT_A_GATEWAY_URL || 'ws://localhost:18789',
    gatewayToken: process.env.BOT_A_GATEWAY_TOKEN || '',
  },
  botB: {
    name: 'Bot B',
    gatewayUrl: process.env.BOT_B_GATEWAY_URL || 'ws://localhost:18790',
    gatewayToken: process.env.BOT_B_GATEWAY_TOKEN || '',
  },
  groupChatId: process.env.GROUP_CHAT_ID || '',
  maxTurns: parseInt(process.env.MAX_CONVERSATION_TURNS || '5', 10),
};

console.log('🌉 Clawdbot Bridge (API-to-API) starting...');
console.log(`Bot A: ${config.botA.name}`);
console.log(`Bot B: ${config.botB.name}`);
console.log(`Max conversation turns: ${config.maxTurns}`);

const bridge = new Telegraf(config.bridgeBotToken);

// Send message to a clawdbot via its gateway API
async function sendToClawdbot(bot, message) {
  try {
    console.log(`📤 Sending to ${bot.name}: ${message.substring(0, 100)}...`);

    const httpUrl = config.botA.gatewayUrl.replace('ws://', 'http://').replace('wss://', 'https://');

    const response = await fetch(`${httpUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${bot.gatewayToken}`,
      },
      body: JSON.stringify({
        message: message,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const reply = data.response || data.message || 'No response';
    console.log(`📥 Response from ${bot.name}: ${reply.substring(0, 100)}...`);
    return reply;
  } catch (error) {
    console.error(`❌ Error communicating with ${bot.name}:`, error.message);
    return `Error: Could not reach ${bot.name}`;
  }
}

// Run a conversation between the two bots
async function runConversation(ctx, initialMessage) {
  await ctx.reply(`🤖 Starting conversation between ${config.botA.name} and ${config.botB.name}...\n\n💬 Topic: "${initialMessage}"`);

  let currentMessage = initialMessage;
  let currentBot = config.botA;
  let otherBot = config.botB;

  for (let turn = 0; turn < config.maxTurns; turn++) {
    // Send message to current bot
    const response = await sendToClawdbot(currentBot, currentMessage);

    // Post response to Telegram
    await ctx.reply(`🤖 **${currentBot.name}:**\n${response}`, { parse_mode: 'Markdown' });

    // Check if conversation should end
    if (response.toLowerCase().includes('goodbye') ||
        response.toLowerCase().includes('end conversation') ||
        response.length < 10) {
      await ctx.reply('✅ Conversation ended.');
      break;
    }

    // Swap bots for next turn
    currentMessage = response;
    [currentBot, otherBot] = [otherBot, currentBot];

    // Small delay to avoid rate limits
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  if (turn === config.maxTurns) {
    await ctx.reply(`⏱️ Conversation ended after ${config.maxTurns} turns.`);
  }
}

// Handle messages from HUMANS (bots CAN see human messages)
bridge.on('message', async (ctx) => {
  // Only process messages from the configured group (if set)
  if (config.groupChatId && ctx.chat.id.toString() !== config.groupChatId) {
    return;
  }

  const text = ctx.message.text;
  if (!text) return;

  // Ignore messages from bots (including ourselves)
  if (ctx.message.from.is_bot) {
    return;
  }

  const fromUsername = ctx.message.from.username ? `@${ctx.message.from.username}` : ctx.message.from.first_name;
  console.log(`💬 Message from ${fromUsername}: ${text}`);

  // Check for conversation trigger command
  if (text.startsWith('/talk ')) {
    const topic = text.substring(6).trim();
    if (!topic) {
      await ctx.reply('Usage: /talk <topic or question>\nExample: /talk What is the meaning of life?');
      return;
    }

    await runConversation(ctx, topic);
    return;
  }

  // Regular message - send to Bot A, then start conversation with Bot B
  if (!text.startsWith('/')) {
    await ctx.reply(`📨 Forwarding your message to ${config.botA.name}...`);
    const responseA = await sendToClawdbot(config.botA, text);
    await ctx.reply(`🤖 **${config.botA.name}:**\n${responseA}`, { parse_mode: 'Markdown' });

    // Ask if they want to start a conversation between the bots
    await ctx.reply(
      `Would you like ${config.botB.name} to respond? Use:\n` +
      `/talk ${responseA.substring(0, 50)}...`
    );
  }
});

// Commands
bridge.command('start', (ctx) => {
  ctx.reply(
    '🌉 **Clawdbot Bridge (API-to-API)** is active!\n\n' +
    'Since Telegram bots cannot see other bots\' messages, this bridge works differently:\n\n' +
    '**How to use:**\n' +
    '• Send any message → Bot A responds\n' +
    '• `/talk <topic>` → Starts a conversation between Bot A and Bot B\n' +
    '• `/convo <message>` → Same as /talk\n' +
    '• `/status` → Check bridge status\n\n' +
    '**Example:**\n' +
    '`/talk Discuss the future of AI`',
    { parse_mode: 'Markdown' }
  );
});

bridge.command('convo', async (ctx) => {
  const topic = ctx.message.text.substring(7).trim();
  if (!topic) {
    await ctx.reply('Usage: /convo <topic>\nExample: /convo Discuss the ethics of AI');
    return;
  }
  await runConversation(ctx, topic);
});

bridge.command('talk', async (ctx) => {
  const topic = ctx.message.text.substring(6).trim();
  if (!topic) {
    await ctx.reply('Usage: /talk <topic>\nExample: /talk What is consciousness?');
    return;
  }
  await runConversation(ctx, topic);
});

bridge.command('status', (ctx) => {
  ctx.reply(
    `📊 **Bridge Status:**\n\n` +
    `Bot A: ${config.botA.name}\n` +
    `Gateway: ${config.botA.gatewayUrl}\n\n` +
    `Bot B: ${config.botB.name}\n` +
    `Gateway: ${config.botB.gatewayUrl}\n\n` +
    `Max conversation turns: ${config.maxTurns}`,
    { parse_mode: 'Markdown' }
  );
});

// Start the bridge
bridge.launch().then(() => {
  console.log('✅ Bridge bot is running!');
  console.log('📝 Humans can trigger conversations with /talk <topic>');
}).catch((error) => {
  console.error('❌ Failed to start bridge:', error);
  process.exit(1);
});

// Handle shutdown
process.once('SIGINT', () => bridge.stop('SIGINT'));
process.once('SIGTERM', () => bridge.stop('SIGTERM'));
