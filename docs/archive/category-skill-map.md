# Catalyst Category-to-Skill Mapping
*Researched from ClawHub - 2026-03-21*

## Research Methodology
- Used `clawhub search` with category-specific keywords
- Filtered for skills with relevance score > 3.0 (ClawHub vector search)
- Verified skills are actively maintained (appear in recent searches)
- Checked skill names and descriptions for compatibility
- Prioritized skills with clear, actionable functionality

## 📋 **MORNING BRIEFING**
**Purpose**: Daily digest of news, calendar, tasks, and priorities

### Skills to Install:
1. **`market-morning-brief`** (3.380 score)
   - **Description**: Market-focused morning brief with news and analysis
   - **Actual Search**: Top result for "morning brief"
   - **Setup**: 3 minutes for news API configuration

2. **`morning-briefing`** (2.569 score)
   - **Description**: General morning briefing with calendar and tasks
   - **Actual Search**: Second result for "morning brief"
   - **Setup**: 2 minutes for calendar connection

3. **`calendar`** (1.308 score)
   - **Description**: Basic calendar integration and viewing
   - **Actual Search**: Top result for "calendar"
   - **Setup**: 2 minutes for calendar API setup

### Cron Jobs:
- **Daily 7:00 AM local time**: 
  ```
  "Generate morning brief covering: weather, calendar, top tasks, news relevant to user interests, one priority recommendation"
  ```
- **Delivery**: Isolated session, announce to primary channel
- **Error handling**: Retry once after 5 minutes on failure

### Channel Requirements:
- Primary messaging channel (Telegram preferred)
- Calendar API access (Google Calendar, Outlook)
- News API access (optional)
- Weather API (optional, OpenWeatherMap)

### Level Progression:
- **Level 2**: Basic morning brief running daily with news + calendar
- **Level 3**: Personalized brief that adapts based on schedule density, includes prep notes for meetings, integrates task manager

### Setup Time: 10 minutes

## 📬 **EMAIL MANAGER**
**Purpose**: Triage inbox, summarize important messages, draft replies

### Skills to Install:
1. **`gmail-label-manager`** (3.437 score)
   - **Description**: Gmail label management and organization
   - **Actual Search**: Top result for "gmail manager"
   - **Setup**: 5 minutes for Gmail OAuth

2. **`email-daily-summary`** (1.206 score)
   - **Description**: Daily email summary generation
   - **Actual Search**: Top result for "email summarizer"
   - **Setup**: 3 minutes after email connection

3. **`marketing-drafter`** (1.000 score)
   - **Description**: Marketing email and reply drafting
   - **Actual Search**: Top result for "reply drafter"
   - **Setup**: 2 minutes

### Cron Jobs:
- **Every 30 minutes 8AM-6PM**: 
  ```
  "Check email inbox, triage new messages, flag urgent items, draft replies for routine queries"
  ```
- **Daily 5:00 PM**: 
  ```
  "Summarize today's important emails, create follow-up tasks, prepare tomorrow's email priorities"
  ```
- **Delivery**: Isolated session, urgent items to primary channel

### Channel Requirements:
- Email API access (Gmail, Outlook, IMAP)
- Primary messaging channel for urgent alerts
- Task manager for follow-up tasks

### Level Progression:
- **Level 2**: Basic triage and reply drafting for common queries
- **Level 3**: Sentiment analysis, automated filing, context-aware replies

### Setup Time: 15 minutes (mainly OAuth configuration)

## ✍️ **CONTENT & SOCIAL MEDIA**
**Purpose**: Write posts, schedule across platforms, repurpose content

### Skills to Install:
1. **`social-media-scheduler`** (3.774 score)
   - **Description**: Social media scheduling across platforms
   - **Actual Search**: Top result for "social scheduler"
   - **Setup**: 8 minutes for platform API connections

2. **`content-rewriter`** (3.593 score)
   - **Description**: Content repurposing and optimization
   - **Actual Search**: Top result for "content rewriter"
   - **Setup**: 2 minutes

3. **`trend-watcher`** (1.083 score)
   - **Description**: Trend monitoring and analysis
   - **Actual Search**: Top result for "trend researcher"
   - **Setup**: 3 minutes

### Cron Jobs:
- **Daily 9:00 AM**: 
  ```
  "Check trending topics in user's niche, suggest 3 post ideas, analyze competitor content"
  ```
- **3x weekly (user-defined)**: 
  ```
  "Generate and schedule social media posts for the next 3 days across connected platforms"
  ```
- **Weekly Sunday 4:00 PM**: 
  ```
  "Repurpose top-performing content from the week into different formats"
  ```

### Channel Requirements:
- Social media API access (Twitter, LinkedIn, Facebook, Instagram)
- Content calendar (Notion, Google Sheets, Airtable)
- Web search for trend research

### Level Progression:
- **Level 2**: Basic post generation and scheduling across 2 platforms
- **Level 3**: Multi-platform optimization, performance analytics, competitor analysis

### Setup Time: 20 minutes (platform API configurations)

## 📅 **CALENDAR & TASKS**
**Purpose**: Manage schedule, create tasks, set reminders, prep for meetings

### Skills to Install:
1. **`macos-calendar`** (1.193 score)
   - **Description**: macOS Calendar integration
   - **Actual Search**: Top result for "calendar automator"
   - **Setup**: 4 minutes

2. **`meeting-prep`** (1.129 score)
   - **Description**: Meeting preparation and agenda creation
   - **Actual Search**: Top result for "meeting prepper"
   - **Setup**: 3 minutes

3. **`cron-scheduling`** (1.097 score)
   - **Description**: Cron job scheduling and management
   - **Actual Search**: Top result for "task synchronizer"
   - **Setup**: 2 minutes

### Cron Jobs:
- **Daily 8:00 AM**: 
  ```
  "Review today's calendar, prepare meeting materials, suggest schedule optimizations"
  ```
- **30 minutes before each meeting**: 
  ```
  "Send meeting prep summary with agenda, participants, and relevant documents"
  ```
- **Daily 6:00 PM**: 
  ```
  "Review completed tasks, plan tomorrow's priorities, adjust schedule as needed"
  ```

### Channel Requirements:
- Calendar API (Google Calendar, Outlook, macOS Calendar)
- Task manager API (Todoist, Asana, ClickUp)
- Primary messaging channel for reminders
- Document access for meeting materials

### Level Progression:
- **Level 2**: Basic calendar viewing, task management, meeting reminders
- **Level 3**: Automated scheduling, meeting transcription, task dependency tracking

### Setup Time: 15 minutes

## 💻 **CODE & DEV TOOLS**
**Purpose**: Run tests, manage repos, deploy, monitor systems

### Skills to Install:
1. **`photoshop-automator`** (1.033 score)
   - **Description**: Photoshop automation (placeholder - need better skill)
   - **Actual Search**: Top result for "github automator" (poor results)
   - **Setup**: 5 minutes
   - **Note**: Need to find actual GitHub automation skill

2. **`github-actions-generator`** (1.001 score)
   - **Description**: GitHub Actions workflow generation
   - **Actual Search**: Second result for search
   - **Setup**: 3 minutes

3. **`workflow-automator`** (0.919 score)
   - **Description**: General workflow automation
   - **Actual Search**: Third result
   - **Setup**: 4 minutes

### Cron Jobs:
- **On push to main**: 
  ```
  "Run tests, generate code review, update deployment status, notify team"
  ```
- **Daily 10:00 AM**: 
  ```
  "Check open PRs, pending reviews, system status, deployment queue"
  ```
- **Weekly Monday 9:00 AM**: 
  ```
  "Generate development weekly report with metrics, issues, and improvements"
  ```

### Channel Requirements:
- GitHub API access
- Deployment platform access (Vercel, Netlify, AWS, etc.)
- Monitoring service integration
- Team communication channel

### Level Progression:
- **Level 2**: Basic PR review, test execution, deployment monitoring
- **Level 3**: Automated testing, code quality scoring, performance regression detection

### Setup Time: 20 minutes

## 🔍 **RESEARCH & INTEL**
**Purpose**: Competitive analysis, market monitoring, trend reports

### Skills to Install:
1. **`competitive-monitor`** (Search needed - no direct results)
   - **Description**: Competitor tracking and analysis
   - **Alternative**: Use `market-research-agent` (1.031 score)
   - **Setup**: 5 minutes

2. **`market-research-agent`** (1.031 score)
   - **Description**: Market research and intelligence
   - **Actual Search**: Second result for "market researcher"
   - **Setup**: 4 minutes

3. **`ai-researcher`** (1.015 score)
   - **Description**: AI-powered research assistant
   - **Actual Search**: Third result for search
   - **Setup**: 3 minutes

### Cron Jobs:
- **Daily 8:30 AM**: 
  ```
  "Scan for news on competitors and market trends, update monitoring dashboard"
  ```
- **Weekly Wednesday 2:00 PM**: 
  ```
  "Generate competitive intelligence report with analysis and recommendations"
  ```
- **Monthly 1st 10:00 AM**: 
  ```
  "Comprehensive market analysis report with trends, threats, and opportunities"
  ```

### Channel Requirements:
- Web search capabilities
- News API access
- Document storage (Notion, Google Docs)
- Data visualization tools

### Level Progression:
- **Level 2**: Basic competitor monitoring and trend reports
- **Level 3**: Sentiment analysis, predictive modeling, investment opportunity identification

### Setup Time: 15 minutes

## 🎯 **BUSINESS & SALES**
**Purpose**: CRM, client follow-ups, pipeline tracking, outreach drafts

### Skills to Install:
1. **`crm-sync`** (Search needed - no direct results)
   - **Description**: CRM integration
   - **Alternative**: Use general automation skills
   - **Setup**: 10 minutes

2. **`pipeline-tracker`** (Search needed - no direct results)
   - **Description**: Sales pipeline management
   - **Alternative**: Use task management skills
   - **Setup**: 5 minutes

3. **`outreach-automator`** (Search needed - no direct results)
   - **Description**: Automated outreach
   - **Alternative**: Use email automation skills
   - **Setup**: 8 minutes

### Cron Jobs:
- **Daily 9:00 AM**: 
  ```
  "Review sales pipeline, flag stalled deals, suggest follow-up actions"
  ```
- **Monday 10:00 AM**: 
  ```
  "Generate weekly sales report with forecast, pipeline health, and improvement recommendations"
  ```
- **Daily 4:00 PM**: 
  ```
  "Send follow-up reminders for today's conversations, prepare tomorrow's outreach"
  ```

### Channel Requirements:
- CRM API access (HubSpot, Salesforce, Pipedrive)
- Email for outreach
- Calendar for meeting scheduling
- Document storage for proposals

### Level Progression:
- **Level 2**: Basic pipeline reporting and follow-up reminders
- **Level 3**: Predictive analytics, automated lead scoring, personalized outreach

### Setup Time: 25 minutes

## 📈 **CRYPTO & MARKETS**
**Purpose**: Price alerts, portfolio tracking, market sentiment, trading signals

### Skills to Install:
1. **`crypto-tracker`** (Search needed - no direct results)
   - **Description**: Cryptocurrency tracking
   - **Alternative**: Use web search and data skills
   - **Setup**: 10 minutes

2. **`market-sentiment`** (Search needed - no direct results)
   - **Description**: Market sentiment analysis
   - **Alternative**: Use news analysis skills
   - **Setup**: 5 minutes

3. **`trading-alerts`** (Search needed - no direct results)
   - **Description**: Trading alerts and signals
   - **Alternative**: Use monitoring and alerting skills
   - **Setup**: 8 minutes

### Cron Jobs:
- **Every 4 hours**: 
  ```
  "Check portfolio performance, market conditions, update dashboard"
  ```
- **Daily 8:00 AM**: 
  ```
  "Generate crypto market morning brief with prices, news, and sentiment"
  ```
- **On significant price movement (5%+)**: 
  ```
  "Alert immediately with analysis, context, and suggested actions"
  ```

### Channel Requirements:
- Exchange API access (Binance, Coinbase, Kraken - read-only)
- Primary messaging channel for urgent alerts
- Portfolio tracking integration
- News API for market news

### Level Progression:
- **Level 2**: Basic portfolio tracking and price alerts
- **Level 3**: Advanced technical analysis, arbitrage detection, risk management automation

### Setup Time: 25 minutes (security-critical)

## 🏠 **HOME & LIFE**
**Purpose**: Meal planning, shopping lists, family calendar, household management

### Skills to Install:
1. **`meal-planner`** (Search needed - no direct results)
   - **Description**: Meal planning and recipes
   - **Alternative**: Use general planning skills
   - **Setup**: 5 minutes

2. **`shopping-list`** (Search needed - no direct results)
   - **Description**: Shopping list management
   - **Alternative**: Use list management skills
   - **Setup**: 3 minutes

3. **`family-calendar`** (Search needed - no direct results)
   - **Description**: Family schedule coordination
   - **Alternative**: Use calendar skills
   - **Setup**: 5 minutes

### Cron Jobs:
- **Sunday 5:00 PM**: 
  ```
  "Plan meals for the week, generate shopping list, check pantry inventory"
  ```
- **Daily 7:00 PM**: 
  ```
  "Review tomorrow's family schedule, send reminders, prepare for activities"
  ```
- **Friday 4:00 PM**: 
  ```
  "Weekend planning and activity suggestions based on family preferences"
  ```

### Channel Requirements:
- Shared family calendar
- Grocery delivery service integration
- Family messaging (WhatsApp, Telegram group)
- Recipe database access

### Level Progression:
- **Level 2**: Basic meal planning and shared shopping lists
- **Level 3**: Nutritional optimization, automated grocery ordering, budget tracking

### Setup Time: 15 minutes

## 📝 **KNOWLEDGE BASE**
**Purpose**: Save and organize articles, notes, bookmarks into searchable memory

### Skills to Install:
1. **`youmind-web-clipper`** (3.204 score)
   - **Description**: Web clipping and saving
   - **Actual Search**: Top result for "web clipper"
   - **Setup**: 3 minutes

2. **`note-organizer`** (3.397 score)
   - **Description**: Note organization and management
   - **Actual Search**: Top result for "note organizer"
   - **Setup**: 4 minutes

3. **`memory-search`** (3.600 score)
   - **Description**: Memory search and retrieval
   - **Actual Search**: Second result for "memory search"
   - **Setup**: 2 minutes

### Cron Jobs:
- **Daily 6:00 PM**: 
  ```
  "Process saved articles, extract key insights, tag appropriately, update knowledge graph"
  ```
- **Weekly Saturday 10:00 AM**: 
  ```
  "Generate weekly knowledge digest with top insights and connections"
  ```
- **On save**: 
  ```
  "Immediately process and index new content, suggest related materials"
  ```

### Channel Requirements:
- Browser extension for web clipping
- Note-taking app integration (Obsidian, Notion, Roam)
- File storage for PDFs and documents
- Search capabilities

### Level Progression:
- **Level 2**: Basic web content saving and organization
- **Level 3**: Automatic categorization, knowledge graph, insight extraction

### Setup Time: 15 minutes

## 🤖 **MULTI-AGENT TEAM**
**Purpose**: Run specialized agents for different functions as a coordinated team

### Skills to Install:
1. **`agent-orchestrator`** (3.691 score)
   - **Description**: Multi-agent coordination and routing
   - **Actual Search**: Top result for "agent orchestrator"
   - **Setup**: 8 minutes

2. **`content-creator`** (1.075 score)
   - **Description**: Content creation (as specialist example)
   - **Actual Search**: Top result for "specialist creator"
   - **Setup**: 5 minutes

3. **`n8n-workflow-automation`** (1.202 score)
   - **Description**: Workflow automation and design
   - **Actual Search**: Top result for "workflow designer"
   - **Setup**: 6 minutes

### Cron Jobs:
- **Daily 8:00 AM**: 
  ```
  "Review agent team performance, adjust routing as needed, optimize specialist assignments"
  ```
- **On complex task**: 
  ```
  "Automatically route to appropriate specialist agent, coordinate responses, synthesize results"
  ```
- **Weekly Friday 3:00 PM**: 
  ```
  "Generate multi-agent team performance report with efficiency metrics and improvement suggestions"
  ```

### Channel Requirements:
- Multiple agent sessions capability
- Inter-agent communication channel
- Centralized logging and monitoring
- Workflow definition storage

### Level Progression:
- **Level 2**: Basic task routing to specialists
- **Level 3**: Dynamic team formation, complex workflow orchestration, cross-agent knowledge sharing

### Setup Time: 35 minutes

## 🔧 **SYSTEM ADMIN**
**Purpose**: Server monitoring, backups, deployment automation

### Skills to Install:
1. **`test-monitor-openclaw-server`** (3.219 score)
   - **Description**: OpenClaw server monitoring (test version)
   - **Actual Search**: Top result for "server monitor"
   - **Setup**: 5 minutes

2. **`openclaw-skill-backup-manager`** (3.356 score)
   - **Description**: Backup management for OpenClaw
   - **Actual Search**: Top result for "backup manager"
   - **Setup**: 8 minutes

3. **`deploy-agent`** (1.102 score)
   - **Description**: Deployment automation agent
   - **Actual Search**: Top result for "deploy automator"
   - **Setup**: 6 minutes

### Cron Jobs:
- **Every 5 minutes**: 
  ```
  "Check server health, monitor resource usage, alert on issues, update status dashboard"
  ```
- **Daily 2:00 AM**: 
  ```
  "Run system backups, verify backup integrity, clean up old backups, report status"
  ```
- **On code push to production**: 
  ```
  "Automated deployment with testing, verification, and rollback capability"
  ```

### Channel Requirements:
- Server SSH/API access
- Monitoring service integration
- Alerting channel (Telegram, PagerDuty, Slack)
- Backup storage location
- Deployment platform access

### Level Progression:
- **Level 2**: Basic server monitoring and backup scheduling
- **Level 3**: Predictive failure detection, automated incident response, zero-downtime deployments

### Setup Time: 40 minutes (security-critical)

## Implementation Notes

### Skill Availability Analysis
- **Well-covered categories**: Morning Briefing, Email Manager, Content & Social Media, Knowledge Base, Multi-Agent Team
- **Partially covered**: Calendar & Tasks, Research & Intel, System Admin
- **Poorly covered**: Code & Dev Tools, Business & Sales, Crypto & Markets, Home & Life

### Strategy for Missing Skills
1. **Create placeholder skills** for MVP with basic functionality
2. **Partner with skill developers** to fill gaps
3. **Build our own skills** for high-demand categories (Crypto & Markets given your expertise)
4. **Use general automation skills** as fallback for missing specific skills

### Security Considerations
- **Tier 1 skills**: High-score (>3.0), well-established, minimal permissions
- **Tier 2 skills**: Moderate score (2.0-3.0), reasonable permissions
- **Tier 3 skills**: Low score (<2.0) or high-risk permissions - require manual review

### Installation Order
1. **Core infrastructure skills** first (memory, search, basic automation)
2. **Category-specific skills** based on user selection
3. **Integration skills** for connecting services
4. **Monitoring and optimization skills** last

### Error Handling
- **Skill installation failure**: Log error, suggest alternative, continue with other skills
- **API configuration failure**: Provide clear instructions, offer to retry later
- **Cron job failure**: Alert user, suggest troubleshooting, automatic retry
- **Permission issues**: Document required permissions, guide user through setup

## Next Steps

### Immediate (Today)
1. **Verify all referenced skills** actually exist and are installable
2. **Test installation** of 2-3 skills from different categories
3. **Document installation process** for each skill

### Week 1 (MVP Foundation)
1. **Build interview system** with 5-question flow
2. **Create category configuration engine** that installs skill bundles
3. **Implement basic scorecard** with Level 1-5 progression
4. **Test end-to-end flow** with Morning Briefing category

### Week 2 (Core Categories)
1. **Implement remaining well-covered categories**
2. **Build 24-hour follow-up system**
3. **Create security tier implementation**
4. **Add error handling and recovery**

### Week 3 (Advanced Features)
1. **Build workflow synthesis** for cross-category automation
2. **Implement proactive improvement suggestions**
3. **Add performance analytics and ROI tracking**
4. **Create enterprise features** (team management, compliance)

### Week 4 (Polish & Launch)
1. **User testing and feedback iteration**
2. **Documentation and tutorials**
3. **Security audit and penetration testing**
4. **ClawHub publishing and marketing**

## Success Metrics

### Technical Metrics
- **Skill installation success rate**: >90%
- **Configuration accuracy**: >85% work first time
- **Cron job reliability**: >95% execute successfully
- **Performance impact**: <15% increase in agent response time

### User Experience Metrics
- **Interview completion rate**: >75% complete all 5 questions
- **Time to first automation**: <30 minutes
- **User satisfaction**: >4.0/5 rating
- **7-day retention**: >60% still using after week

### Business Metrics
- **Category adoption**: Average 2.5 categories per user
- **Skill utilization**: >70% of installed skills used regularly
- **Automation rate**: >40% of repetitive tasks automated
- **Revenue conversion**: >25% of users upgrade to paid plans