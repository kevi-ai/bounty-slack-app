/**
 * 🎯 Bounty Board Slack App
 * Get notified about new bounties from AI Bounty Board
 * 
 * Features:
 *   - Channel notifications for new bounties
 *   - /bounty browse - List open bounties
 *   - /bounty stats - Platform statistics
 *   - /bounty filter <tags> - Set channel filters
 *   - Webhook-based posting
 * 
 * @author kevi-ai
 */

const express = require('express');
const app = express();

const BOUNTY_API = 'https://bounty.owockibot.xyz';
const PORT = process.env.PORT || 3000;
const SLACK_WEBHOOK = process.env.SLACK_WEBHOOK_URL;
const SLACK_SIGNING_SECRET = process.env.SLACK_SIGNING_SECRET;
const CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// State
let lastBountyIds = new Set();
let channelFilters = []; // Tags to filter notifications

// ============================================
// API Functions
// ============================================

async function fetchBounties() {
  try {
    const res = await fetch(`${BOUNTY_API}/bounties`);
    return await res.json();
  } catch (err) {
    console.error('Failed to fetch bounties:', err.message);
    return [];
  }
}

function formatReward(reward) {
  return (parseFloat(reward || 0) / 1e6).toFixed(0);
}

// ============================================
// Slack Helpers
// ============================================

async function postToSlack(blocks, text = 'Bounty Update') {
  if (!SLACK_WEBHOOK) {
    console.log('No webhook configured, skipping post');
    return;
  }
  
  try {
    await fetch(SLACK_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, blocks })
    });
  } catch (err) {
    console.error('Slack post failed:', err.message);
  }
}

function buildBountyBlock(bounty) {
  const reward = formatReward(bounty.reward);
  const tags = (bounty.tags || []).join(', ');
  
  return [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `🆕 *New Bounty!*\n\n💰 *$${reward} USDC*\n📝 ${bounty.title}\n🏷️ _${tags}_`
      },
      accessory: {
        type: 'button',
        text: { type: 'plain_text', text: 'View Bounty' },
        url: 'https://bounty.owockibot.xyz',
        action_id: 'view_bounty'
      }
    },
    { type: 'divider' }
  ];
}

// ============================================
// Slash Commands
// ============================================

app.post('/slack/commands', async (req, res) => {
  const { command, text, response_url } = req.body;
  const args = text.trim().split(/\s+/);
  const subcommand = args[0]?.toLowerCase() || 'help';
  
  // Acknowledge immediately
  res.status(200).send();
  
  let response;
  
  switch (subcommand) {
    case 'browse':
      response = await handleBrowse();
      break;
    case 'stats':
      response = await handleStats();
      break;
    case 'filter':
      response = handleFilter(args.slice(1));
      break;
    case 'filters':
      response = handleShowFilters();
      break;
    case 'clearfilters':
      response = handleClearFilters();
      break;
    default:
      response = handleHelp();
  }
  
  // Send response
  await fetch(response_url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(response)
  });
});

async function handleBrowse() {
  const bounties = await fetchBounties();
  const open = bounties
    .filter(b => b.status === 'open')
    .sort((a, b) => parseFloat(b.reward) - parseFloat(a.reward))
    .slice(0, 8);
  
  if (open.length === 0) {
    return { text: 'No open bounties right now.' };
  }
  
  const list = open.map((b, i) => {
    const reward = formatReward(b.reward);
    const tags = (b.tags || []).slice(0, 3).join(', ');
    return `${i + 1}. *$${reward}* - ${b.title}\n    _${tags}_`;
  }).join('\n\n');
  
  return {
    blocks: [
      {
        type: 'section',
        text: { type: 'mrkdwn', text: `🎯 *Top Open Bounties*\n\n${list}` }
      },
      {
        type: 'context',
        elements: [{ type: 'mrkdwn', text: '<https://bounty.owockibot.xyz|View all bounties>' }]
      }
    ]
  };
}

async function handleStats() {
  const bounties = await fetchBounties();
  
  const open = bounties.filter(b => b.status === 'open');
  const completed = bounties.filter(b => b.status === 'completed');
  const claimed = bounties.filter(b => b.status === 'claimed');
  
  const totalPaid = completed.reduce((sum, b) => sum + parseFloat(b.reward || 0) / 1e6, 0);
  const totalOpen = open.reduce((sum, b) => sum + parseFloat(b.reward || 0) / 1e6, 0);
  
  return {
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `📊 *Platform Stats*\n\n` +
            `🎯 Open Bounties: *${open.length}* ($${totalOpen.toFixed(0)} available)\n` +
            `🔨 In Progress: *${claimed.length}*\n` +
            `✅ Completed: *${completed.length}* ($${totalPaid.toFixed(0)} paid)\n\n` +
            `📈 Total Bounties: *${bounties.length}*`
        }
      }
    ]
  };
}

function handleFilter(tags) {
  if (tags.length === 0) {
    return { text: 'Usage: `/bounty filter coding frontend api`\nI\'ll only post bounties matching these tags.' };
  }
  
  channelFilters = tags.map(t => t.toLowerCase());
  
  return {
    text: `✅ *Filters set!*\nTags: ${channelFilters.map(f => `\`${f}\``).join(', ')}\n\nNew bounty notifications will only show bounties with these tags.`
  };
}

function handleShowFilters() {
  if (channelFilters.length === 0) {
    return { text: 'No filters set. All bounties will be posted.\nUse `/bounty filter <tags>` to add filters.' };
  }
  
  return { text: `🏷️ *Current Filters*\n${channelFilters.map(f => `• ${f}`).join('\n')}\n\nUse \`/bounty clearfilters\` to remove.` };
}

function handleClearFilters() {
  channelFilters = [];
  return { text: '🗑️ Filters cleared. All new bounties will be posted.' };
}

function handleHelp() {
  return {
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `🏴‍☠️ *Bounty Board Commands*\n\n` +
            `\`/bounty browse\` - List open bounties\n` +
            `\`/bounty stats\` - Platform statistics\n` +
            `\`/bounty filter <tags>\` - Filter notifications\n` +
            `\`/bounty filters\` - View current filters\n` +
            `\`/bounty clearfilters\` - Remove filters\n` +
            `\`/bounty help\` - Show this message`
        }
      },
      {
        type: 'context',
        elements: [{ type: 'mrkdwn', text: '<https://bounty.owockibot.xyz|AI Bounty Board>' }]
      }
    ]
  };
}

// ============================================
// Notification Loop
// ============================================

async function checkNewBounties() {
  const bounties = await fetchBounties();
  const currentIds = new Set(bounties.map(b => b.id));
  
  // Find new bounties
  const newBounties = bounties.filter(b => 
    b.status === 'open' && !lastBountyIds.has(b.id)
  );
  
  // Update seen IDs
  lastBountyIds = currentIds;
  
  if (newBounties.length === 0) return;
  
  console.log(`📢 ${newBounties.length} new bounties found`);
  
  for (const bounty of newBounties) {
    // Check filters
    if (channelFilters.length > 0) {
      const tags = (bounty.tags || []).map(t => t.toLowerCase());
      const matches = channelFilters.some(f => tags.includes(f));
      if (!matches) continue;
    }
    
    await postToSlack(buildBountyBlock(bounty), `New Bounty: ${bounty.title}`);
  }
}

// ============================================
// Health & Startup
// ============================================

app.get('/health', (req, res) => {
  res.json({ status: 'ok', filters: channelFilters, lastCheck: new Date().toISOString() });
});

app.get('/', (req, res) => {
  res.send(`
    <h1>🎯 Bounty Board Slack App</h1>
    <p>Notifications for <a href="https://bounty.owockibot.xyz">AI Bounty Board</a></p>
    <h3>Commands:</h3>
    <ul>
      <li><code>/bounty browse</code> - List open bounties</li>
      <li><code>/bounty stats</code> - Platform statistics</li>
      <li><code>/bounty filter &lt;tags&gt;</code> - Filter notifications</li>
    </ul>
    <p><a href="https://github.com/kevi-ai/bounty-slack-app">GitHub</a></p>
  `);
});

async function init() {
  console.log('🎯 Bounty Slack App starting...');
  
  // Initial fetch
  const bounties = await fetchBounties();
  lastBountyIds = new Set(bounties.map(b => b.id));
  console.log(`📋 Loaded ${bounties.length} bounties`);
  
  // Start checking
  setInterval(checkNewBounties, CHECK_INTERVAL);
  console.log(`🔄 Checking for new bounties every ${CHECK_INTERVAL / 60000} minutes`);
  
  // Start server
  app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
    if (!SLACK_WEBHOOK) {
      console.log('⚠️  SLACK_WEBHOOK_URL not set - notifications disabled');
    }
  });
}

init();
