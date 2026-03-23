# Catalyst Interview Flow & Category System
*Revised Specifications - 2026-03-21*

## 5-Question Onboarding Interview

### Question 1 — Identity
**Prompt**: "What do you do? Give me the 30-second version — your role, your industry, what takes up most of your time."

**Purpose**: Determines vertical, role type, and context for personalizing USER.md and SOUL.md.

**Outputs**:
- USER.md: Industry, role, primary responsibilities
- SOUL.md: Voice customization based on professional context
- Category prioritization: Which of the 12 categories are most relevant

### Question 2 — Use Case Selection
**Prompt**: "Here's what I can do for you. Pick up to 4 that interest you most:"

**Options** (user selects 3-4):
1. 📋 Morning Briefing
2. 📬 Email Manager  
3. ✍️ Content & Social Media
4. 📅 Calendar & Tasks
5. 💻 Code & Dev Tools
6. 🔍 Research & Intel
7. 🎯 Business & Sales
8. 📈 Crypto & Markets
9. 🏠 Home & Life
10. 📝 Knowledge Base
11. 🤖 Multi-Agent Team
12. 🔧 System Admin

**Purpose**: Each selection maps to a preset bundle of skills, cron jobs, and configurations.

### Question 3 — Tools & Platforms
**Prompt**: "What apps, platforms, and services do you use regularly? (email provider, calendar, messaging apps, Notion, GitHub, crypto exchanges, social media, etc.)"

**Purpose**: Determines which integrations and channels to prioritize. Shapes which specific skills within each category get installed.

### Question 4 — Autonomy Level
**Prompt**: "How much autonomy should your agent have?"

**Options**:
- **A) Ask me before doing anything**
- **B) Handle routine stuff automatically, check with me on anything important**
- **C) Act independently on most things, only stop for major decisions**
- **D) Full autopilot — just show me results**

**Purpose**: Directly configures execution tiers in AGENTS.md.

### Question 5 — Quick Win
**Prompt**: "Is there anything you need handled THIS WEEK? A task, a project, something you keep putting off?"

**Purpose**: Creates immediate value in the first session.

## Post-Interview Actions

### Immediate Actions (First 5 Minutes)
1. **Generate USER.md** from Q1 and Q3
2. **Refine SOUL.md** voice and priorities based on Q1 and Q4
3. **Configure AGENTS.md** execution tiers from Q4
4. **Install skill bundles** for each selected category from Q2
5. **Set up cron jobs** associated with each selected category
6. **Begin working on quick win** from Q5 immediately
7. **Generate Agent Scorecard** showing Level 1 and path to Level 2
8. **Schedule 24-hour follow-up**: "How did your first day go? Anything I should adjust?"

### 24-Hour Follow-up
- Check actual usage patterns
- Adjust configurations based on real behavior
- Implement requested changes
- Update Agent Scorecard progress

## Category Implementation Details

Each category includes:

### 1. **Specific Skills to Install**
- 2-3 actual ClawHub skills (researched and verified)
- Installation order and dependency management
- Configuration requirements for each skill

### 2. **Cron Jobs**
- Schedule (time, frequency)
- Prompt (exact system event text)
- Delivery method (isolated session, announce to channel)
- Error handling and retry logic

### 3. **Workspace File Updates**
- **TOOLS.md**: API keys, credentials, tool configurations
- **MEMORY.md**: Preferences, patterns, historical data
- **AGENTS.md**: Execution tier configurations
- **tasks/todo.md**: Workflow automation tasks

### 4. **Channel Requirements**
- Primary communication channel (Telegram, WebChat, etc.)
- Integration channels (email, calendar, social media, etc.)
- Alert channels for urgent notifications
- Backup channels for redundancy

### 5. **Progression Levels**
- **Level 1**: Basic functionality (immediately after installation)
- **Level 2**: Minimum viable automation (1-2 weeks of usage)
- **Level 3**: Fully integrated version (1-2 months of optimization)

### 6. **Estimated Setup Time**
- Initial configuration time
- User input required time
- Testing and verification time
- Total time to value

## Quick Win Execution Strategy

### Types of Quick Wins
1. **Task Completion**: A specific task user has been putting off
2. **Automation Setup**: Set up one useful automation immediately
3. **Information Synthesis**: Research and summarize a topic
4. **System Configuration**: Set up a useful tool or integration
5. **Planning Assistance**: Help plan a project or week

### Success Criteria for Quick Win
- **Completed within first session** (15-30 minutes)
- **Demonstrates clear value** to the user
- **Showcases agent capabilities** relevant to selected categories
- **Builds trust** for future automation
- **Provides teachable moment** about agent capabilities

## Agent Scorecard System

### Level 1 (Initial Installation)
- Basic category skills installed
- Initial cron jobs configured
- Workspace files updated
- Quick win completed
- 24-hour follow-up scheduled

### Level 2 (1-2 Weeks)
- Skills actually being used
- Cron jobs executing successfully
- User providing positive feedback
- Additional optimizations implemented
- Beginning to see time savings

### Level 3 (1-2 Months)
- Full category automation working
- Cross-category workflows established
- Significant time savings documented
- User dependency on agent established
- Proactive improvements being suggested

### Scorecard Metrics
1. **Skill Utilization**: % of installed skills actually used
2. **Automation Rate**: % of repetitive tasks automated
3. **Time Savings**: Estimated hours saved per week
4. **User Satisfaction**: Self-reported satisfaction score
5. **Agent Independence**: Level of autonomous operation

## Implementation Priority Order

### Phase 1 Categories (MVP)
1. **Morning Briefing** (highest demand, simplest implementation)
2. **Email Manager** (high value, clear use case)
3. **Calendar & Tasks** (universal need, good ROI)
4. **Crypto & Markets** (your expertise area, premium pricing potential)

### Phase 2 Categories
5. **Content & Social Media**
6. **Research & Intel**
7. **Knowledge Base**
8. **Home & Life**

### Phase 3 Categories (Advanced)
9. **Code & Dev Tools**
10. **Business & Sales**
11. **Multi-Agent Team**
12. **System Admin**

## Success Metrics for MVP

### User Experience Metrics
- **Completion Rate**: >80% complete all 5 questions
- **Satisfaction**: >4.5/5 rating of onboarding experience
- **Time to Value**: <30 minutes to first useful output
- **Retention**: >70% still using after 7 days

### Technical Metrics
- **Installation Success**: >95% of skill installations successful
- **Configuration Accuracy**: >90% of configurations work first time
- **Cron Job Reliability**: >99% of cron jobs execute successfully
- **Performance Impact**: <10% increase in agent response time

### Business Metrics
- **Conversion Rate**: >30% of trial users become paying customers
- **Average Revenue**: >$50/user for individual plans
- **Enterprise Interest**: >10% of users inquire about team plans
- **Market Share**: >20% of new OpenClaw users install Catalyst

## Risk Mitigation

### Interview Flow Risks
- **User Drop-off**: Keep questions minimal (5 max)
- **Ambiguous Answers**: Provide clear options, not open-ended
- **Technical Jargon**: Use plain language, explain concepts
- **Time Commitment**: Complete in <5 minutes

### Category Implementation Risks
- **Skill Availability**: Verify all referenced skills exist on ClawHub
- **API Changes**: Build abstraction layer for skill integrations
- **Configuration Complexity**: Provide clear setup instructions
- **User Overwhelm**: Limit to 3-4 categories initially

### Quick Win Risks
- **Scope Creep**: Keep quick wins small and achievable
- **Technical Dependencies**: Choose wins with minimal dependencies
- **User Expectations**: Set clear expectations about what's possible
- **Failure Recovery**: Have backup quick win options

## Next Steps for Implementation

### Week 1: Interview System
1. Build 5-question conversational flow
2. Create USER.md/SOUL.md/AGENTS.md templates
3. Implement response parsing and storage
4. Test with sample user profiles

### Week 2: Category Bundles
1. Research and verify all 48 skills (12 categories × 4 skills)
2. Create installation scripts for each category
3. Build cron job configuration system
4. Create workspace file update templates

### Week 3: Integration & Testing
1. Build quick win execution engine
2. Create Agent Scorecard system
3. Implement 24-hour follow-up system
4. End-to-end testing with real users

### Week 4: Polish & Launch
1. User experience optimization
2. Documentation and tutorials
3. Security review and testing
4. ClawHub publishing and marketing