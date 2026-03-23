# Morning Briefing Golden Path
*Complete end-to-end implementation guide*

## Overview
The Morning Briefing use case delivers a personalized daily digest at 7:00 AM local time covering: weather, calendar, top tasks, news relevant to user interests, and one priority recommendation.

## Target User Profile
- **Primary**: Busy professionals, founders, executives
- **Secondary**: Knowledge workers, content creators, traders
- **Pain point**: Information overload, morning routine chaos, missing priorities

## Complete Implementation Path

### Phase 1: Interview & Configuration (5 minutes)

#### 1.1 Category Selection
- User selects "Morning Briefing" during Q2
- Catalyst explains: "I'll set up a daily 7 AM brief with your calendar, tasks, news, and priorities"

#### 1.2 Tool Discovery
Catalyst checks for:
- **Calendar**: Google Calendar (primary), Outlook, Apple Calendar
- **Task manager**: Todoist, Asana, Notion, ClickUp
- **News sources**: User's industry/vertical
- **Weather**: Location-based (optional)
- **Messaging channel**: Telegram (preferred), WebChat, Discord

#### 1.3 Hardware Check
- **RAM check**: Determine if local model feasible for news aggregation
- **Storage check**: Ensure space for skill installation
- **Network check**: Verify internet for API calls

### Phase 2: Skill Installation (2 minutes)

#### 2.1 Required Skills
1. **`market-morning-brief`** (3.380 score)
   - Purpose: Market-focused news aggregation
   - Installation: `clawhub install market-morning-brief`
   - Configuration: Set news categories based on user vertical

2. **`morning-briefing`** (2.569 score)
   - Purpose: General briefing framework
   - Installation: `clawhub install morning-briefing`
   - Configuration: Set briefing structure

3. **`calendar`** (1.308 score)
   - Purpose: Calendar integration
   - Installation: `clawhub install calendar`
   - Configuration: Connect to user's calendar

#### 2.2 Optional Skills (based on user tools)
4. **`weather`** (pre-installed skill)
   - Purpose: Weather information
   - Condition: User provides location
   - Configuration: Set location coordinates

5. **Task manager skill** (varies)
   - Purpose: Task integration
   - Examples: `todoist-integration`, `notion-tasks`
   - Installation: Based on user's tool

#### 2.3 Installation Process
```bash
# Catalyst executes automatically
clawhub install market-morning-brief
clawhub install morning-briefing  
clawhub install calendar

# If user has Todoist
clawhub install todoist-integration

# If user wants weather
# (weather skill is pre-installed, just needs configuration)
```

### Phase 3: API & Channel Configuration (3 minutes)

#### 3.1 Zero-Config Services (immediate)
- **Public news feeds**: RSS, news APIs (no keys needed)
- **Weather**: OpenWeatherMap (free tier, optional key)
- **Web search**: Brave Search (if API key configured)

#### 3.2 API Key Services (user input required)
1. **Google Calendar** (if used)
   - Prompt: "I need access to your Google Calendar. Open this link to authorize: [OAuth URL]"
   - Time: 30 seconds if user ready

2. **Task manager** (if used)
   - Prompt: "Enter your Todoist/Asana API key:"
   - Time: 30 seconds

3. **News API** (optional premium)
   - Prompt: "For better news filtering, add NewsAPI key (optional):"
   - Time: Optional

#### 3.3 Channel Setup
1. **Primary channel**: Telegram (preferred)
   - Prompt: "I'll send your briefs to Telegram. Start chat with @YourBotName"
   - Setup: User starts chat, Catalyst captures chat ID

2. **Fallback channel**: WebChat
   - Always available
   - Used if Telegram not configured

### Phase 4: Cron Job Creation (1 minute)

#### 4.1 Main Briefing Job
```yaml
Job ID: morning-brief-daily
Schedule: "0 7 * * *" (7:00 AM local time)
Timezone: User's local timezone
Session: isolated
Prompt: |
  Generate morning brief covering:
  1) Weather for [user location]
  2) Today's calendar events from Google Calendar
  3) Top 3 tasks from Todoist
  4) News relevant to [user industry/vertical]
  5) One priority recommendation for today
Delivery: announce to Telegram (or WebChat)
```

#### 4.2 News Monitoring Job (optional)
```yaml
Job ID: news-monitor
Schedule: "*/30 8-18 * * *" (Every 30 minutes 8AM-6PM)
Purpose: Monitor for breaking news
Prompt: |
  Scan news for breaking stories in [user vertical]
  Alert if urgent news detected
Delivery: urgent alerts only
```

### Phase 5: Hardware Optimization (2-5 minutes)

#### 5.1 Hardware Assessment
Catalyst runs system check:
```bash
# Check RAM
free -h | grep Mem

# Check CPU
nproc

# Check GPU
lspci | grep -i vga

# Check storage
df -h /home
```

#### 5.2 Model Recommendation
Based on hardware:

| Hardware | Recommendation | Benefit |
|----------|----------------|---------|
| 8GB RAM or less | Cloud-only | No local setup needed |
| 16GB RAM | Qwen2.5:3B or Phi-3-mini | Background news aggregation |
| 32GB RAM | GLM-4.7-Flash or Qwen2.5:7B | Full briefing generation |
| 48GB+ RAM | Qwen2.5:14B | Complete local processing |
| GPU available | Larger model based on VRAM | Faster processing |

#### 5.3 Local Model Setup (if applicable)
```bash
# Install Ollama if not present
curl -fsSL https://ollama.com/install.sh | sh

# Pull recommended model
ollama pull qwen2.5:3b

# Configure OpenClaw to use local model for background tasks
openclaw config set agents.defaults.localModel "qwen2.5:3b"
openclaw config set agents.defaults.localTasks "news-aggregation,weather-check,calendar-sync"
```

#### 5.4 Cost Optimization Explanation
Catalyst explains to user:
```
"Your setup: [Hardware specs]
I'm installing [recommended model] for background tasks.
This means:
- News aggregation: Free (local)
- Weather checking: Free (local)  
- Calendar syncing: Free (local)
- Brief generation: Cloud (complex reasoning)
Estimated API cost reduction: 60-80%
```

### Phase 6: First Brief Generation & Testing (Immediate)

#### 6.1 Test Brief Generation
Catalyst generates immediate test brief:
```bash
# Generate test brief
openclaw cron run morning-brief-daily --force
```

#### 6.2 Verification Steps
1. **Content check**: Brief contains all 5 sections
2. **Calendar check**: Events correctly pulled
3. **News check**: Relevant news included
4. **Delivery check**: Received on correct channel
5. **Format check**: Clean, readable format

#### 6.3 User Feedback Loop
Prompt after first brief:
```
"How was your first brief?
- Timing (7 AM okay?)
- Content (too much/too little?)
- Format (easy to read?)
- Missing anything important?"
```

### Phase 7: Continuous Improvement (Weekly)

#### 7.1 Usage Monitoring
Catalyst tracks:
- Brief open rates (if Telegram)
- User interactions with brief
- Manual requests for information
- Calendar/task changes after brief

#### 7.2 Weekly Optimization
Every Sunday, Catalyst proposes:
1. **Timing adjustment**: "Move to 7:30 AM?"
2. **Content adjustment**: "Add crypto prices?"
3. **Source adjustment**: "Different news sources?"
4. **Format adjustment**: "Bullet points vs paragraphs?"

#### 7.3 Level Progression

**Level 2 (Week 1)**
- Basic brief running daily
- Calendar integration working
- News relevant to vertical

**Level 3 (Week 2-3)**
- Personalized content based on usage
- Task integration automated
- Weather included (if location provided)
- Priority recommendations improving

**Level 4 (Week 4+)**
- Predictive scheduling suggestions
- Meeting prep materials generated
- Cross-reference with email for context
- Sentiment analysis on news

### Technical Implementation Details

#### Skill Dependencies
```yaml
market-morning-brief:
  requires:
    env: []
    bins: []
    config: ["browser.enabled"]

morning-briefing:
  requires:
    env: []
    bins: []
    config: []

calendar:
  requires:
    env: ["GOOGLE_CALENDAR_CREDENTIALS"]
    bins: []
    config: []
```

#### Workspace File Updates

**USER.md additions:**
```markdown
## Morning Briefing Preferences
- Time: 7:00 AM local time
- Content: Weather, calendar, tasks, news, priority
- News verticals: [user's industry]
- Delivery channel: Telegram/WebChat
```

**TOOLS.md additions:**
```markdown
## Morning Briefing Configuration
- Calendar: Google Calendar (connected)
- Task manager: Todoist (connected)
- News: [sources]
- Weather: OpenWeatherMap (location: [city])
- Delivery: Telegram chat ID: [id]
```

**MEMORY.md logging:**
```markdown
## Morning Briefing History
- [Date]: First brief delivered
- [Date]: User feedback: [feedback]
- [Date]: Configuration adjusted: [changes]
```

#### Error Handling

**Common issues & solutions:**
1. **Calendar connection fails**
   - Retry OAuth flow
   - Fallback to manual schedule input
   - Log error for manual resolution

2. **News API rate limit**
   - Switch to alternative source
   - Cache results for 4 hours
   - Notify user of limited news

3. **Delivery failure**
   - Retry after 5 minutes
   - Fallback to WebChat
   - Log delivery issue

4. **Local model fails**
   - Fallback to cloud processing
   - Notify user of increased cost
   - Schedule model reinstall

#### Security Considerations

**Tier 1 (Auto-apply):**
- Brief generation cron job
- News aggregation configuration
- Workspace file updates

**Tier 2 (One-tap approve):**
- Calendar API connection
- Task manager integration
- Telegram channel setup

**Tier 3 (Full review):**
- Any financial news integration
- Enterprise calendar systems
- Custom news source configuration

### Success Metrics

#### Technical Metrics
- **Installation success rate**: >95%
- **Brief generation reliability**: >99%
- **API connection stability**: >98%
- **Delivery success rate**: >99%

#### User Metrics
- **Daily open rate**: >80%
- **User satisfaction**: >4.5/5
- **Time saved**: >15 minutes/day
- **7-day retention**: >70%

#### Business Metrics
- **Category adoption rate**: 40% of Catalyst users
- **Upgrade to premium**: 25% of users
- **Enterprise interest**: 15% inquire about team features

### Testing Checklist

#### Pre-launch Testing
- [ ] Skill installation works
- [ ] Calendar integration tested
- [ ] News aggregation functional
- [ ] Brief generation produces valid output
- [ ] Delivery to Telegram works
- [ ] Error handling tested
- [ ] Local model setup tested (if applicable)

#### User Testing
- [ ] 5 users complete full flow
- [ ] Feedback incorporated
- [ ] Timing adjustments made
- [ ] Content quality verified
- [ ] Delivery reliability confirmed

#### Production Readiness
- [ ] Documentation complete
- [ ] Error logging implemented
- [ ] Monitoring configured
- [ ] Rollback procedure defined
- [ ] Support channels established

### Implementation Timeline

**Day 1 (Today)**
- Complete golden path documentation
- Test skill installation
- Verify cron job creation

**Day 2**
- Test with 2-3 sample users
- Gather feedback
- Adjust configuration flow

**Day 3**
- Implement hardware optimization
- Test local model integration
- Verify cost savings calculation

**Day 4**
- Final testing
- Documentation polish
- Prepare for ClawHub publishing

**Day 5**
- Launch Morning Briefing golden path
- Monitor initial adoption
- Gather metrics

### Next Steps

1. **Implement this golden path** in Catalyst code
2. **Test end-to-end** with real users
3. **Gather metrics** for optimization
4. **Expand to other 4 use cases**

This golden path ensures every Morning Briefing user gets a working, valuable automation from day 1, with continuous improvement built in.