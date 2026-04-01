---
name: opencode-configurator
description: "Automatically configures OpenCode models, updates oh-my-opencode plugin versions, and optimizes Agent model allocations and fallbacks based on available quotas. Use this skill when the user asks to update opencode schema, change model configurations, update the oh-my-opencode plugin, setup fallback models, or rebalance agent models after quotas are exhausted."
---

# OpenCode Configurator

This skill guides you through fully optimizing and configuring a user's OpenCode environment, specifically focusing on model schemas, plugin versions, and intelligent agent assignment with fallback strategies.

## Workflow

When the user invokes this skill, follow these sequential steps:

### 1. Update Plugin Versions

First, ensure the user has the latest architecture by updating the core plugin.
- Read `~/.config/opencode/opencode.json`
- Find the `plugin` array.
- Modify `"oh-my-opencode"` to `"oh-my-opencode@latest"`.
- If requested, also ensure `"opencode-antigravity-auth"` is set to `@latest`.

### 2. Identify Available Models & Quotas

Ask the user to provide a list of their current models that have available quotas, ordered from highest performance (most capable) to lowest (fast/cheap).
*Example user input:* "I have quota for: 1. claude-opus-4-6, 2. gpt-5.3-codex, 3. gemini-3.1-pro, 4. zhipu-glm-5"

*If the user uses Antigravity Auth and is experiencing local quota blocking before HTTP 429s:*
Remind them to ensure `~/.config/opencode/antigravity.json` contains:
```json
{
  "soft_quota_threshold_percent": 100,
  "max_rate_limit_wait_seconds": 1
}
```

### 3. Agent Allocation Strategy

The `oh-my-opencode` v3.x plugin uses a strict mapping of `agents` and `categories` in `~/.config/opencode/oh-my-opencode.json`.

**CRITICAL ARCHITECTURAL RULE FOR V3.8+:**
`sisyphus` (the multi-agent delegator) MUST NEVER be assigned a GPT/Codex model.
`hephaestus` (the single-agent deep worker) IS EXCLUSIVELY for GPT/Codex models.

Use the user's provided list of available models to allocate them according to this hierarchy:

**Tier 1: Planners & Architects (Requires highest reasoning)**
- `sisyphus`: [Best NON-GPT Model Available] (e.g., Claude Opus, Gemini Pro)
- `hephaestus`: [Best GPT Model Available] (Only if a GPT model exists in the list)
- `prometheus`: [Best NON-GPT Model Available]
- `ultrabrain`: [Best Model Available, including GPT]
- `unspecified-high`: [Best Model Available]

**Tier 2: Orchestrators & Coders (Requires perfect JSON & code following)**
- `atlas`: [Best Model Available] (GPT is excellent here)
- `oracle`: [Best Model Available] (GPT is excellent here)
- `deep`: [Best Model Available]

**Tier 3: Researchers & Creatives (Requires high context, web access, multimodal)**
- `librarian`: [Gemini 3.1 Pro or equivalent]
- `visual-engineering`: [Gemini 3.1 Pro High or equivalent]
- `artistry`: [Gemini 3.1 Pro High or equivalent]

**Tier 4: Explorers & Quick Tasks (Requires cheap, fast, high context)**
- `explore`: [Cheapest/Lowest Tier Model, e.g., GLM-5 or Gemini Flash]
- `quick`: [Cheapest/Lowest Tier Model]
- `writing`: [Cheapest/Lowest Tier Model]
- `unspecified-low`: [Cheapest/Lowest Tier Model]

### 4. Apply Fallback Strategy

For `oh-my-opencode` version 3.8.4+, you MUST implement the `runtime_fallback` configuration to ensure seamless transitions.

In `oh-my-opencode.json`, configure the global fallback block:
```json
  "runtime_fallback": {
    "enabled": true,
    "max_fallback_attempts": 3,
    "cooldown_seconds": 60,
    "retry_on_errors": [400, 401, 403, 429, 500, 502, 503, 504, 529]
  }
```

Then, for agents, configure the `fallback_models` array using the remaining available models in the user's list.
**CRITICAL:** Do NOT put a GPT model in the `fallback_models` array for `sisyphus`.

### 5. Execution

Run the provided script to automatically apply the configuration based on the user's available models.

To execute the configuration automatically:
```bash
node scripts/apply_config.js "<model1>,<model2>,<model3>,<model4>"
```
*Pass the user's available models as a comma-separated string from best to worst.*

### 6. Restart Instructions
Always inform the user that they MUST type `/exit` and restart the OpenCode CLI for the new configuration and plugin versions to take effect.
