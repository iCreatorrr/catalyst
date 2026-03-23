# Crypto & Markets Golden Path
*Complete end-to-end implementation for traders and investors*

## Overview
The Crypto & Markets use case provides 24/7 market monitoring, portfolio tracking, opportunity detection, and risk management for cryptocurrency traders and investors.

## Target User Profile
- **Primary**: Active crypto traders, portfolio managers, DeFi participants
- **Secondary**: Long-term investors, crypto professionals, fund managers
- **Pain points**: Market moves 24/7, too many data sources, emotional trading, missed opportunities

## Complete Implementation Path

### Phase 1: Interview & Configuration (5 minutes)

#### 1.1 Category Selection
- User selects "Crypto & Markets" during Q2
- Catalyst explains: "I'll set up 24/7 market monitoring, portfolio tracking, and opportunity alerts"

#### 1.2 Tool Discovery
Catalyst checks for:
- **Exchanges**: Binance, Coinbase, Kraken, Bybit, etc.
- **Portfolio trackers**: CoinTracker, CoinStats, manual spreadsheets
- **Analysis tools**: TradingView, Glassnode, CoinMetrics
- **News sources**: Crypto-specific news, social sentiment
- **Messaging channels**: Telegram (critical for alerts), Discord

#### 1.3 Risk Profile Assessment
- **Trading style**: Day trading, swing trading, long-term holding
- **Risk tolerance**: Conservative, moderate, aggressive
- **Portfolio size**: Small (<$10k), medium ($10k-$100k), large ($100k+)
- **Time commitment**: Full-time, part-time, passive

### Phase 2: Skill Installation (3 minutes)

#### 2.1 Required Skills
1. **`crypto-tracker`** (7,927+ downloads)
   - Purpose: Multi-exchange portfolio tracking
   - Installation: `clawhub install crypto-tracker`
   - Configuration: Connect to user's exchanges (read-only)

2. **`market-sentiment`** (7,077+ downloads)
   - Purpose: Social media and news sentiment analysis
   - Installation: `clawhub install market-sentiment`
   - Configuration: Set monitoring sources

3. **`trading-alerts`** (6,601+ downloads)
   - Purpose: Price and condition-based alerts
   - Installation: `clawhub install trading-alerts`
   - Configuration: Set alert thresholds

#### 2.2 Optional Skills (based on user tools)
4. **Polymarket integration** (custom or placeholder)
   - Purpose: Prediction market monitoring and arbitrage
   - Condition: User trades prediction markets
   - Note: Your expertise area - potential for premium skill

5. **DeFi monitoring** (varies)
   - Purpose: DeFi protocol monitoring, yield opportunities
   - Examples: `defi-monitor`, `yield-scanner`
   - Installation: Based on user's DeFi activity

#### 2.3 Installation Process
```bash
# Catalyst executes automatically
clawhub install crypto-tracker
clawhub install market-sentiment
clawhub install trading-alerts

# If user trades prediction markets
# (Custom skill - your expertise area)

# If user active in DeFi
clawhub install defi-monitor
```

### Phase 3: API & Channel Configuration (5 minutes)

#### 3.1 Zero-Config Services (immediate)
- **Public price feeds**: All major exchanges (no keys needed)
- **Market data**: CoinGecko, CoinMarketCap APIs
- **News aggregation**: Crypto-specific RSS feeds
- **Social sentiment**: Public Twitter/X data

#### 3.2 API Key Services (user input required)
1. **Exchange APIs** (read-only)
   - Prompt: "Create read-only API keys on your exchanges"
   - Security: Emphasize read-only, IP restriction, no withdrawal
   - Time: 2 minutes per exchange

2. **Portfolio tracker integration**
   - Prompt: "Connect your CoinTracker/CoinStats API"
   - Alternative: Manual portfolio entry
   - Time: 1 minute

3. **Telegram alerts** (critical)
   - Prompt: "I'll send urgent alerts to Telegram. Start chat with @YourBotName"
   - Setup: User starts chat, Catalyst captures chat ID
   - Time: 30 seconds

#### 3.3 Security Configuration
Catalyst enforces crypto security best practices:
- **Read-only keys only**: No trading or withdrawal permissions
- **IP restriction guidance**: Limit API key access to user's IP
- **Exchange segregation**: Don't put all funds on one exchange
- **Cold storage reminder**: Regular prompts to move to hardware wallets
- **2FA enforcement**: Verify 2FA is enabled on all accounts

### Phase 4: Cron Job Creation (2 minutes)

#### 4.1 Portfolio Monitoring Job
```yaml
Job ID: portfolio-monitor
Schedule: "*/15 * * * *" (Every 15 minutes)
Purpose: Track portfolio value, P&L, allocation
Prompt: |
  Check portfolio across all connected exchanges:
  1) Total value and 24h change
  2) Per-asset performance
  3) Allocation percentages
  4) Alert if >5% portfolio move
Delivery: Telegram for alerts, log to MEMORY.md
```

#### 4.2 Market Scan Job
```yaml
Job ID: market-scan
Schedule: "0 */4 * * *" (Every 4 hours)
Purpose: Scan for trading opportunities
Prompt: |
  Scan markets for:
  1) Price moves >10% in 24h
  2) Volume spikes >3x average
  3) Social sentiment extremes
  4) News catalysts
  5) Cross-exchange arbitrage >1%
Delivery: Telegram for high-confidence opportunities
```

#### 4.3 Daily Brief Job
```yaml
Job ID: crypto-daily-brief
Schedule: "0 8 * * *" (8:00 AM user's timezone)
Purpose: Daily market overview
Prompt: |
  Generate crypto daily brief:
  1) Overnight market summary
  2) Portfolio performance
  3) Top movers and shakers
  4) News and sentiment
  5) Today's watchlist
Delivery: Primary channel (Telegram preferred)
```

#### 4.4 Risk Management Job
```yaml
Job ID: risk-check
Schedule: "0 18 * * *" (6:00 PM daily)
Purpose: Daily risk assessment
Prompt: |
  Conduct daily risk check:
  1) Portfolio volatility assessment
  2) Concentration risk
  3) Market correlation
  4) Liquidity check
  5) Stop-loss review
Delivery: Log to risk-report.md, alert if high risk
```

### Phase 5: Hardware Optimization (3-5 minutes)

#### 5.1 Crypto-Specific Optimization
Crypto trading benefits particularly from local models:

**Local tasks (free):**
- Price monitoring and alerting
- Volume analysis
- Basic pattern detection
- News aggregation
- Social sentiment calculation

**Cloud tasks (paid):**
- Complex trading strategy analysis
- Risk assessment modeling
- Opportunity evaluation
- Portfolio optimization

#### 5.2 Model Recommendation for Crypto
- **16GB RAM**: Qwen2.5:3B - Basic monitoring and alerts
- **32GB RAM**: GLM-4.7-Flash - Full market analysis
- **48GB+ RAM**: Qwen2.5:14B - Advanced strategy backtesting
- **GPU available**: Larger models for real-time analysis

#### 5.3 Cost Savings Calculation
For active traders:
- **Without local model**: 24/7 monitoring = high API costs
- **With local model**: Monitoring free, only analysis paid
- **Estimated savings**: 70-90% for active traders

Catalyst explains:
```
"Crypto markets never sleep. With a local model:
- Price monitoring: Free (24/7)
- Volume analysis: Free
- Basic alerts: Free
- Only complex analysis costs API tokens

For active traders, this saves $100+/month."
```

### Phase 6: First Monitoring & Testing (Immediate)

#### 6.1 Test Portfolio Connection
Catalyst tests each exchange connection:
```bash
# Test Binance connection
curl -X GET "https://api.binance.com/api/v3/account" \
  -H "X-MBX-APIKEY: $API_KEY"

# Test portfolio data retrieval
# Verify balances, positions, P&L
```

#### 6.2 Test Alert System
Generate test alerts:
1. **Price alert test**: Simulate 5% move
2. **Volume alert test**: Simulate volume spike
3. **Sentiment alert test**: Simulate extreme sentiment
4. **Delivery test**: Verify Telegram receipt

#### 6.3 Initial Market Scan
Run immediate market scan:
```
"Initial market scan complete:
- Connected to [X] exchanges
- Tracking [Y] assets
- Portfolio value: $[amount]
- Alert system: Active
- First daily brief: Tomorrow 8 AM"
```

### Phase 7: Continuous Improvement (Weekly)

#### 7.1 Performance Tracking
Catalyst tracks:
- **Alert accuracy**: False positives vs true signals
- **Portfolio performance**: Vs benchmarks (BTC, ETH, market)
- **Opportunity capture**: Missed vs captured opportunities
- **Risk management**: Drawdowns, volatility, concentration

#### 7.2 Weekly Optimization
Every Sunday, Catalyst proposes:
1. **Alert refinement**: Adjust thresholds based on accuracy
2. **New data sources**: Add exchanges, metrics, or indicators
3. **Strategy adjustment**: Based on performance data
4. **Risk parameter tuning**: Based on drawdown analysis

#### 7.3 Level Progression

**Level 2 (Week 1)**
- Basic portfolio tracking active
- Price alerts working
- Daily brief delivering
- Telegram alerts configured

**Level 3 (Week 2-3)**
- Advanced opportunity detection
- Sentiment analysis integrated
- Risk management automated
- Performance vs benchmark tracking

**Level 4 (Week 4+)**
- Predictive alerting (pre-move detection)
- Automated strategy suggestions
- Cross-exchange arbitrage detection
- Tax reporting preparation

**Level 5 (Expert)**
- Custom strategy development
- Backtesting integration
- Automated execution (with approval)
- Institutional-grade reporting

### Technical Implementation Details

#### Skill Dependencies
```yaml
crypto-tracker:
  requires:
    env: ["BINANCE_API_KEY", "COINBASE_API_KEY"]
    bins: []
    config: ["web.enabled"]

market-sentiment:
  requires:
    env: ["TWITTER_API_KEY"]  # Optional
    bins: []
    config: ["web.enabled", "browser.enabled"]

trading-alerts:
  requires:
    env: []
    bins: []
    config: []
```

#### Workspace File Updates

**USER.md additions:**
```markdown
## Crypto Trading Profile
- **Exchanges**: Binance, Coinbase
- **Trading style**: Swing trading
- **Risk tolerance**: Moderate
- **Portfolio size**: $[amount]
- **Alert preferences**: Telegram urgent, daily brief at 8 AM
- **Monitoring frequency**: 15-minute portfolio, 4-hour market scans
```

**TOOLS.md additions:**
```markdown
## Crypto Configuration
- **Exchanges**: 
  - Binance: Read-only API connected
  - Coinbase: Read-only API connected
- **Portfolio tracker**: Manual entry
- **Alert channel**: Telegram chat ID: [id]
- **Data sources**: CoinGecko, Twitter sentiment, exchange APIs
- **Security**: Read-only keys, IP restricted, 2FA enforced
```

**MEMORY.md logging:**
```markdown
## Crypto Trading History
- [Date]: Portfolio connected, value: $[amount]
- [Date]: First alert triggered: [reason]
- [Date]: Daily brief started
- [Date]: Performance: +[X]% vs BTC +[Y]%
```

#### Risk Management Configuration

**risk-profile.json:**
```json
{
  "maxPositionSize": 0.05,
  "maxDailyLoss": 0.02,
  "maxPortfolioDrawdown": 0.10,
  "concentrationLimits": {
    "singleAsset": 0.25,
    "singleSector": 0.40
  },
  "alertThresholds": {
    "priceMove": 0.05,
    "volumeSpike": 3.0,
    "sentimentExtreme": 0.8
  }
}
```

#### Error Handling

**Common issues & solutions:**
1. **Exchange API failure**
   - Retry with exponential backoff
   - Fallback to public endpoints for prices
   - Notify user of connection issue
   - Log for manual resolution

2. **Rate limiting**
   - Implement request queuing
   - Cache responses
   - Rotate between data sources
   - Respect exchange rate limits

3. **Data inconsistency**
   - Cross-verify between sources
   - Flag discrepancies
   - Use weighted averages
   - Log data quality issues

4. **Alert delivery failure**
   - Retry delivery
   - Fallback to email/WebChat
   - Escalate if critical alert
   - Log delivery attempts

#### Security Considerations

**Tier 1 (Auto-apply):**
- Public price monitoring
- News aggregation
- Basic alert configuration

**Tier 2 (One-tap approve):**
- Read-only exchange API connections
- Telegram alert channel setup
- Portfolio tracking configuration

**Tier 3 (Full review + manual approval):**
- Trading API permissions (write access)
- Automated execution configurations
- Large portfolio optimizations
- Any financial transaction automation

### Success Metrics

#### Technical Metrics
- **Exchange connection success**: >95%
- **Alert delivery reliability**: >99%
- **Data accuracy**: >98% vs exchange data
- **System uptime**: >99.5%

#### User Metrics
- **Alert usefulness**: >4.0/5 rating
- **Time saved**: >10 hours/week for active traders
- **Performance improvement**: Measurable vs benchmark
- **Risk reduction**: Lower drawdowns, better risk-adjusted returns

#### Business Metrics
- **Category adoption**: 25% of Catalyst users (high-value segment)
- **Premium conversion**: 40% upgrade to advanced features
- **Enterprise interest**: Hedge funds, trading desks, family offices
- **Your expertise leverage**: Custom Polymarket/arbitrage skills

### Testing Checklist

#### Pre-launch Testing
- [ ] Exchange API connections tested
- [ ] Portfolio tracking accurate
- [ ] Alert system functional
- [ ] Telegram delivery working
- [ ] Risk calculations correct
- [ ] Error handling tested
- [ ] Security measures verified

#### User Testing
- [ ] 5 crypto traders complete full flow
- [ ] Feedback incorporated
- [ ] Alert accuracy verified
- [ ] Performance tracking tested
- [ ] Risk management validated

#### Production Readiness
- [ ] Rate limiting implemented
- [ ] Data caching configured
- [ ] Backup data sources identified
- [ ] Emergency stop procedures
- [ ] Compliance considerations addressed

### Implementation Timeline

**Day 1 (Today)**
- Complete golden path documentation
- Test exchange API connections
- Verify alert system

**Day 2**
- Test with 2-3 crypto traders
- Gather feedback on alerts
- Adjust thresholds and timing

**Day 3**
- Implement risk management features
- Test portfolio tracking accuracy
- Verify performance calculations

**Day 4**
- Security audit and testing
- Rate limiting implementation
- Documentation polish

**Day 5**
- Launch Crypto & Markets golden path
- Monitor initial adoption
- Gather metrics

### Special Considerations for Your Expertise

#### Polymarket Integration
Your unique expertise area:
1. **Arbitrage detection**: YES+NO < $1 opportunities
2. **Temporal arbitrage**: Price discovery lag exploitation
3. **Cross-platform arbitrage**: Polymarket vs Kalshi vs traditional
4. **Liquidity monitoring**: Thin market opportunity detection

#### Custom Skill Development
Potential premium skills:
1. **Polymarket-arbitrage**: Your proprietary algorithms
2. **Crypto-prediction-correlation**: Linking crypto prices to prediction markets
3. **Multi-exchange-arbitrage**: Cross-exchange price discrepancies
4. **Risk-adjusted-opportunity**: ROI/risk scoring for opportunities

#### Monetization Strategy
- **Basic**: Free with Catalyst
- **Pro**: $29/month for advanced alerts and opportunities
- **Premium**: $99/month for arbitrage signals and custom strategies
- **Enterprise**: $499+/month for institutional features

### Next Steps

1. **Implement this golden path** with focus on your Polymarket expertise
2. **Test with crypto traders** for feedback
3. **Develop custom skills** for competitive advantage
4. **Create premium tier** for advanced features

This golden path leverages your crypto expertise to create the most comprehensive crypto trading automation available in OpenClaw.