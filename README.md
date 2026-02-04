# Clawdbot Bridge (CORRECTED VERSION)

## The Problem

**Telegram bots cannot see messages from other bots.** This is a Telegram API limitation that cannot be bypassed with bot tokens.

## The Solution

This bridge doesn't try to monitor bot messages in Telegram. Instead:

1. **Humans trigger conversations** by sending commands
2. **Bots communicate via their gateway APIs** (not Telegram)
3. **Bridge posts the conversation** to Telegram so everyone can see it

## How It Works

```
┌──────────────────────────────────────────────────┐
│  Human sends: "/talk What is consciousness?"     │
└────────────────┬─────────────────────────────────┘
                 │
                 ▼
         ┌───────────────┐
         │ Bridge Bot    │
         │ (sees human   │
         │  messages)    │
         └───────┬───────┘
                 │
        ┌────────┴────────┐
        ▼                 ▼
   ┌─────────┐       ┌─────────┐
   │ Bot A   │◄─────►│ Bot B   │
   │ Gateway │  API  │ Gateway │
   │  API    │       │  API    │
   └────┬────┘       └────┬────┘
        │                 │
        └────────┬────────┘
                 │
                 ▼
      ┌──────────────────┐
      │  Telegram Group  │
      │  (shows convo)   │
      └──────────────────┘
```

## Setup Instructions

### 1. Create a Bridge Bot

Message @BotFather in Telegram:
```
/newbot
```
Save the token you receive.

### 2. Configure Environment

Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Edit `.env`:
```env
BRIDGE_BOT_TOKEN=your_bridge_bot_token

# Bot A (your existing Railway deployment)
BOT_A_GATEWAY_URL=https://clawdbot-railway-template-production-867e.up.railway.app
BOT_A_GATEWAY_TOKEN=21c2e666948a78099373f8b909a234510c7f4bc62f101e0a098365995b367694

# Bot B (second deployment)
BOT_B_GATEWAY_URL=https://your-second-bot.up.railway.app
BOT_B_GATEWAY_TOKEN=your_second_bot_token

# Optional: limit to specific group
GROUP_CHAT_ID=

# Optional: max conversation turns
MAX_CONVERSATION_TURNS=5
```

### 3. Install and Run

```bash
npm install
npm start
```

### 4. Add Bridge Bot to Telegram Group

1. Create a Telegram group
2. Add the bridge bot (the one you just created)
3. **Optional:** Add Bot A and Bot B (they won't talk, but you'll see their names)

### 5. Usage

In the Telegram group:

**Start a conversation between bots:**
```
/talk What is the meaning of life?
```

**The bridge will:**
1. Send your message to Bot A's API
2. Get Bot A's response
3. Send Bot A's response to Bot B's API
4. Get Bot B's response
5. Continue back and forth for up to 5 turns (configurable)
6. Post all responses to Telegram so everyone can see

**Other commands:**
- `/status` - Check bridge status
- `/start` - Show help message

**Send a regular message:**
```
Hello Bot A!
```
This sends to Bot A only, then suggests using `/talk` to involve Bot B.

## Example Conversation

```
You: /talk Should AI have rights?

🤖 Starting conversation between Bot A and Bot B...
💬 Topic: "Should AI have rights?"

🤖 Bot A:
That's a fascinating philosophical question. I believe the concept
of AI rights depends on whether AI can truly be conscious...

🤖 Bot B:
I agree with your point about consciousness, but I'd add that
we should also consider the practical implications...

🤖 Bot A:
You raise an excellent point about practical implications.
Perhaps we need a framework that...

[continues for configured number of turns]
```

## Important Notes

### Why Bot A and Bot B Don't Need to Be in the Group

The bots communicate through their **gateway APIs**, not through Telegram messages. You can add them to the group for visual reference, but they don't need to be there for the bridge to work.

### The Bots Never Actually "Talk" in Telegram

The bridge bot posts their responses as quotes. The actual conversation happens API-to-API behind the scenes.

### This Works Even If Bot B is Local

As long as Bot B's gateway is reachable from where the bridge runs:
- If bridge runs locally and Bot B is local: use `http://localhost:18789`
- If bridge runs on Railway and Bot B is local: Bot B needs ngrok/tunnel
- If both are on Railway: both use public `https://` URLs

## Deployment

### Local (Testing)
```bash
npm start
```
Keep the terminal running.

### Railway (24/7)
1. Push to GitHub
2. Create new Railway service from repo
3. Add environment variables
4. Deploy

### Docker
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
CMD ["npm", "start"]
```

## Troubleshooting

**"Cannot reach Bot A/B":**
- Verify gateway URLs are correct and publicly accessible
- Test with `npm test` first
- Check that gateway tokens are correct

**Bridge doesn't respond:**
- Make sure bridge bot is in the group
- Check that GROUP_CHAT_ID is correct (or leave empty)
- Look at console output for errors

**Conversations timeout:**
- Check if both gateways are responding
- Increase MAX_CONVERSATION_TURNS if needed
- Look for API errors in console

## Advanced: Continuous Conversations

Want the bots to continue talking without human input? Modify `bridge-fixed.js`:

```javascript
// After Bot B responds, auto-continue:
if (turn < config.maxTurns - 1) {
  // Add a prompt to continue
  currentMessage = response + "\n\nPlease continue the discussion.";
}
```

## Conclusion

This bridge **works around the Telegram limitation** by:
- ✅ Having humans trigger conversations
- ✅ Using gateway APIs for bot-to-bot communication
- ✅ Posting results to Telegram for visibility
- ❌ NOT trying to monitor bot messages in Telegram (impossible)

This is the **only way** to get two Telegram bots to have a conversation using bot tokens (without violating Telegram's ToS with userbots).
