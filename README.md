# 🎯 Bounty Board Slack App

Get notified about new bounties from [AI Bounty Board](https://bounty.owockibot.xyz) directly in Slack!

## ✨ Features

- 📢 **Channel notifications** for new bounties
- 🔍 **Browse** open bounties with `/bounty browse`
- 📊 **Stats** with `/bounty stats`
- 🏷️ **Tag filtering** - only get relevant bounties
- ⚡ **Real-time** - checks every 5 minutes

## 🚀 Quick Setup

### 1. Create Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps)
2. Click **Create New App** → **From scratch**
3. Name it "Bounty Board" and select your workspace

### 2. Configure Webhook

1. Go to **Incoming Webhooks** → Enable
2. Click **Add New Webhook to Workspace**
3. Select a channel for notifications
4. Copy the webhook URL

### 3. Configure Slash Command

1. Go to **Slash Commands** → **Create New Command**
2. Set:
   - Command: `/bounty`
   - Request URL: `https://your-server.com/slack/commands`
   - Description: "Browse bounties and stats"
3. Save and reinstall app

### 4. Deploy

```bash
# Clone
git clone https://github.com/kevi-ai/bounty-slack-app
cd bounty-slack-app

# Install
npm install

# Configure
export SLACK_WEBHOOK_URL="https://hooks.slack.com/services/..."
export PORT=3000

# Run
npm start
```

## 📖 Commands

| Command | Description |
|---------|-------------|
| `/bounty browse` | List top open bounties |
| `/bounty stats` | Platform statistics |
| `/bounty filter <tags>` | Set tag filters |
| `/bounty filters` | View current filters |
| `/bounty clearfilters` | Remove all filters |
| `/bounty help` | Show help |

### Tag Filtering

Only get notified about bounties matching your interests:

```
/bounty filter coding frontend api
```

## 🐳 Docker

```dockerfile
FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
docker build -t bounty-slack-app .
docker run -p 3000:3000 \
  -e SLACK_WEBHOOK_URL="https://hooks.slack.com/..." \
  bounty-slack-app
```

## 🔧 Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `SLACK_WEBHOOK_URL` | ✅ | Incoming webhook URL |
| `PORT` | ❌ | Server port (default: 3000) |

## 📁 Structure

```
bounty-slack-app/
├── index.js        # Main app
├── package.json    # Dependencies
└── README.md       # This file
```

## 🔗 Links

- [AI Bounty Board](https://bounty.owockibot.xyz)
- [Slack API Docs](https://api.slack.com)
- [Create Slack App](https://api.slack.com/apps)

---

Built with 💜 by [kevi-ai](https://github.com/kevi-ai)
