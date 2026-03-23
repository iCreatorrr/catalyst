# Hardware-Aware Optimization
*Major Catalyst Differentiator*

## Overview
Catalyst automatically assesses user hardware and optimizes the agent stack for performance and cost efficiency. No other OpenClaw skill does this.

## Problem Statement
- **API costs**: Cloud models charge per token, background tasks add up
- **Underutilized hardware**: Users have capable machines sitting idle
- **Performance trade-offs**: Local vs cloud model decisions are manual
- **Complex setup**: Installing/local models requires technical knowledge

## Solution
Catalyst automatically:
1. **Assesses hardware** (RAM, CPU, GPU, OS)
2. **Recommends optimal model** based on capabilities
3. **Handles full setup** (Ollama, model download, configuration)
4. **Routes tasks intelligently** (background to local, reasoning to cloud)
5. **Calculates cost savings** and explains value

## Hardware Assessment Algorithm

### System Check Commands
```bash
# RAM check
total_ram=$(free -h | grep Mem | awk '{print $2}' | sed 's/Gi//')

# CPU cores
cpu_cores=$(nproc)

# GPU detection
gpu_present=$(lspci | grep -i vga | wc -l)
gpu_vram=0  # Would need nvidia-smi or similar

# Storage available
storage_available=$(df -h /home | tail -1 | awk '{print $4}' | sed 's/G//')

# OS detection
os_type=$(uname -s)
os_arch=$(uname -m)
```

### Model Recommendation Matrix

| Hardware Profile | Recommended Model | Use Case | Setup Time |
|-----------------|-------------------|----------|------------|
| **8GB RAM or less** | Cloud-only | No local setup | 0 minutes |
| **16GB RAM** | Qwen2.5:3B or Phi-3-mini | Background tasks | 3 minutes |
| **32GB RAM** | GLM-4.7-Flash or Qwen2.5:7B | Most agent tasks | 5 minutes |
| **48GB+ RAM** | Qwen2.5:14B or Devstral-Small | Full local capability | 8 minutes |
| **GPU with 8GB+ VRAM** | Larger model based on VRAM | GPU-accelerated | 10 minutes |

### Special Cases
- **Apple Silicon (M1/M2/M3)**: Recommend optimized models (llama.cpp variants)
- **Windows WSL**: Check WSL2 memory allocation
- **Cloud VPS**: Consider network latency vs local processing
- **Docker containers**: Check container resource limits

## Implementation Flow

### Phase 1: Assessment (During Interview)

#### 1.1 Silent Check
Catalyst runs hardware assessment in background during Q1-Q3:
```javascript
async assessHardware() {
  const results = {
    ram: await this.getTotalRAM(),
    cores: await this.getCPUCores(),
    gpu: await this.detectGPU(),
    storage: await this.getAvailableStorage(),
    os: await this.getOSInfo()
  };
  
  return this.recommendModel(results);
}
```

#### 1.2 User Notification
After hardware check, Catalyst informs user:
```
"I checked your system. You have [X]GB RAM and [Y] cores.
This means I can run a local AI model for background tasks.
Benefits:
- News aggregation: Free (local)
- Price monitoring: Free (local)
- Memory indexing: Free (local)
- Draft generation: Free (local)
- Complex reasoning: Cloud (paid)

Estimated API cost reduction: 60-80%
Setup time: 5 minutes
Want me to proceed?"
```

### Phase 2: Setup (Post-Interview)

#### 2.1 Ollama Installation
```bash
# Check if Ollama already installed
if ! command -v ollama &> /dev/null; then
  echo "Installing Ollama..."
  curl -fsSL https://ollama.com/install.sh | sh
fi
```

#### 2.2 Model Download
```bash
# Pull recommended model
recommended_model="qwen2.5:3b"  # Based on hardware assessment
ollama pull $recommended_model

# Verify installation
ollama list | grep $recommended_model
```

#### 2.3 OpenClaw Configuration
```bash
# Configure local model for background tasks
openclaw config set agents.defaults.localModel "$recommended_model"
openclaw config set agents.defaults.localEndpoint "http://localhost:11434"

# Define which tasks go to local model
openclaw config set agents.defaults.localTasks \
  "news-aggregation,price-monitoring,memory-indexing,draft-generation,data-processing"

# Set cloud model for complex reasoning
openclaw config set agents.defaults.cloudModel "deepseek/deepseek-chat"
openclaw config set agents.defaults.cloudTasks \
  "complex-reasoning,strategy-analysis,creative-work,decision-support"
```

#### 2.4 Test Local Model
```bash
# Simple test to verify model works
test_prompt="Hello, are you working?"
ollama run $recommended_model "$test_prompt"
```

### Phase 3: Task Routing Configuration

#### 3.1 Task Classification
Catalyst classifies all agent tasks into three categories:

**Local Tasks (Free)**
- News aggregation and filtering
- Price monitoring and alerting
- Memory indexing and search
- Draft content generation
- Data processing and summarization
- Routine report generation

**Cloud Tasks (Paid)**
- Complex reasoning and analysis
- Strategy development
- Creative writing and ideation
- Decision support with uncertainty
- Multi-step problem solving
- High-stakes recommendations

**Hybrid Tasks**
- Research: Local gathers data, cloud analyzes
- Brief generation: Local aggregates, cloud synthesizes
- Content creation: Local drafts, cloud refines

#### 3.2 Routing Rules
```javascript
class TaskRouter {
  constructor(localModel, cloudModel) {
    this.localModel = localModel;
    this.cloudModel = cloudModel;
  }
  
  routeTask(task, context) {
    // Simple classification based on task type
    const localTasks = [
      'aggregate', 'monitor', 'index', 'draft', 
      'process', 'summarize', 'scan', 'check'
    ];
    
    const cloudTasks = [
      'analyze', 'strategize', 'create', 'decide',
      'solve', 'recommend', 'plan', 'optimize'
    ];
    
    const taskType = task.toLowerCase();
    
    if (localTasks.some(lt => taskType.includes(lt))) {
      return { model: this.localModel, cost: 'free' };
    } else if (cloudTasks.some(ct => taskType.includes(ct))) {
      return { model: this.cloudModel, cost: 'paid' };
    } else {
      // Default to cloud for safety
      return { model: this.cloudModel, cost: 'paid' };
    }
  }
}
```

### Phase 4: Cost Optimization & Reporting

#### 4.1 Cost Calculation
```javascript
class CostOptimizer {
  constructor() {
    this.localTokenCost = 0;  // Free
    this.cloudTokenCost = 0.00042;  // $0.42 per million tokens (DeepSeek)
    this.dailyEstimates = {
      localTasks: 0,
      cloudTasks: 0
    };
  }
  
  calculateSavings(dailyTokens) {
    const cloudCost = dailyTokens * this.cloudTokenCost;
    const localCost = 0;  // Free
    
    // Estimate 60% of tasks can be local
    const optimizedCloudTokens = dailyTokens * 0.4;
    const optimizedCost = optimizedCloudTokens * this.cloudTokenCost;
    
    return {
      dailySavings: cloudCost - optimizedCost,
      monthlySavings: (cloudCost - optimizedCost) * 30,
      percentReduction: 60  // Conservative estimate
    };
  }
}
```

#### 4.2 User Reporting
After setup, Catalyst provides report:
```
✅ Hardware optimization complete

Your setup:
- Machine: [X]GB RAM, [Y] cores, [Z] storage
- Local model: [model name] installed and running
- Task routing: Configured for optimal cost/performance

Expected benefits:
- Background tasks: Free (local model)
- Complex reasoning: Cloud (when needed)
- Estimated API cost reduction: 60-80%
- Monthly savings: $[amount] based on average usage

Your agent now improves 24/7 without running up your API bill.
```

### Phase 5: Continuous Monitoring & Optimization

#### 5.1 Performance Monitoring
```bash
# Monitor local model performance
watch -n 60 "ollama ps"

# Track token usage by model
# (Would need custom logging implementation)
```

#### 5.2 Adaptive Optimization
Weekly, Catalyst:
1. **Reviews task distribution**: Are enough tasks going to local model?
2. **Checks model performance**: Is local model fast enough?
3. **Adjusts routing rules**: Based on actual usage patterns
4. **Recommends model upgrades**: If hardware underutilized

#### 5.3 Fallback Handling
If local model fails:
1. **Immediate fallback** to cloud for affected tasks
2. **Notification to user**: "Local model issue, using cloud (temporary cost increase)"
3. **Automatic repair attempt**: Restart Ollama, re-pull model
4. **Escalation if persistent**: Guide user through troubleshooting

## Integration with Catalyst Categories

### Morning Briefing
- **Local**: News aggregation, weather checking, calendar syncing
- **Cloud**: Priority recommendation, synthesis of multiple sources

### Crypto & Markets
- **Local**: Price monitoring, basic alert generation, data aggregation
- **Cloud**: Trading signal analysis, risk assessment, strategy development

### Research & Intelligence
- **Local**: Data gathering, source monitoring, basic filtering
- **Cloud**: Competitive analysis, trend prediction, opportunity identification

### Content & Social
- **Local**: Draft generation, scheduling, basic optimization
- **Cloud**: Creative ideation, brand voice refinement, campaign strategy

### Multi-Agent Team
- **Local**: Sub-agent coordination, task distribution, status monitoring
- **Cloud**: Complex workflow design, conflict resolution, strategy adaptation

## Technical Implementation Details

### Dependencies
```json
{
  "required": {
    "ollama": ">=0.1.0",
    "curl": "any",
    "jq": "any"
  },
  "optional": {
    "nvidia-smi": "for GPU detection",
    "vulkaninfo": "for Vulkan GPU detection"
  }
}
```

### Error Handling

#### Common Issues
1. **Ollama installation fails**
   - Fallback: Cloud-only mode
   - Message: "Couldn't install local model, using cloud-only (higher cost)"
   - Log issue for later retry

2. **Model download fails** (network/space)
   - Try smaller model
   - Fallback to cloud-only
   - Suggest manual installation

3. **Local model too slow**
   - Monitor response times
   - Suggest model downgrade
   - Adjust task routing

4. **Memory pressure**
   - Monitor system resources
   - Adjust model usage
   - Suggest hardware upgrade

#### Recovery Procedures
```bash
# Basic recovery script
#!/bin/bash
# Restart Ollama service
systemctl --user restart ollama

# Verify model
ollama ps

# Test model
ollama run qwen2.5:3b "test"

# Update OpenClaw config if needed
openclaw config get agents.defaults.localModel
```

### Security Considerations

#### Local Model Security
- **Model verification**: Checksum verification for downloaded models
- **Network isolation**: Local models don't require internet after download
- **Data privacy**: User data stays on local machine for local tasks
- **Resource limits**: Prevent local model from consuming all resources

#### Configuration Security
- **API endpoint validation**: Verify local Ollama endpoint is correct
- **Model permission checks**: Ensure model has appropriate capabilities
- **Resource monitoring**: Prevent denial of service from model tasks

## User Experience Flow

### During Interview
```
[During Q1-Q3, Catalyst runs silent hardware check]

After Q4 (autonomy question):
"Quick hardware check: You have 48GB RAM and 12 cores.
I can install a local AI model that handles background tasks for free.
This cuts your API costs by ~70%.
Takes 5 minutes to set up. Want me to proceed?"

[If yes, proceeds with setup during skill installation]
[If no, skips to cloud-only configuration]
```

### Post-Setup
```
✅ Hardware optimization complete

Local model: Qwen2.5:7B installed and running
Task routing: Configured for optimal performance
Cost savings: Estimated 70% reduction in API costs

Your agent now has:
- 24/7 background processing (free)
- Complex reasoning when needed (cloud)
- Automatic task distribution

Check `tasks/optimization-report.md` for details.
```

### Weekly Reports
```
📊 Weekly Optimization Report

Local model performance:
- Tasks handled: 1,247
- Estimated cost savings: $18.50
- Average response time: 1.2s
- Success rate: 99.3%

Recommendations:
1. Consider upgrading to Qwen2.5:14B (faster processing)
2. Add more background tasks (currently at 40% utilization)
3. Adjust routing for [specific task type]

Current cost efficiency: 72% better than cloud-only
```

## Success Metrics

### Technical Metrics
- **Local model installation success**: >90%
- **Task routing accuracy**: >95%
- **Cost reduction achieved**: 60-80%
- **System stability**: >99% uptime

### User Metrics
- **Adoption rate**: >70% of eligible users
- **Satisfaction with optimization**: >4.5/5
- **Cost savings verified**: User-reported savings match estimates
- **Retention improvement**: Users with local models stay 40% longer

### Business Metrics
- **Competitive differentiation**: Unique feature in OpenClaw ecosystem
- **Premium upgrade rate**: 30% higher for hardware-optimized users
- **Enterprise appeal**: Critical for cost-conscious organizations
- **Market positioning**: "The only agent that optimizes for your hardware"

## Implementation Timeline

### Week 1: Foundation
- Hardware assessment algorithm
- Model recommendation logic
- Basic Ollama installation

### Week 2: Integration
- Task routing system
- OpenClaw configuration
- Cost calculation engine

### Week 3: Testing
- End-to-end testing with different hardware
- Performance benchmarking
- Error handling implementation

### Week 4: Polish
- User experience refinement
- Documentation
- Production deployment

## Next Steps

1. **Implement hardware assessment** in Catalyst interview
2. **Build Ollama installation flow**
3. **Create task routing system**
4. **Test with real hardware profiles**
5. **Integrate with all 5 golden paths**

This feature transforms Catalyst from a skill installer to a complete agent optimization platform, delivering measurable value from day 1.