const fs = require('fs');
const os = require('os');
const path = require('path');

const args = process.argv.slice(2);
if (args.length === 0) {
    console.error("Please provide a comma-separated list of available models (best to worst).");
    process.exit(1);
}

const models = args[0].split(',').map(m => m.trim());
if (models.length === 0 || !models[0]) {
    console.error("Invalid model list.");
    process.exit(1);
}

const bestModel = models[0];
const secondBestModel = models.length > 1 ? models[1] : bestModel;
const researcherModel = models.find(m => m.toLowerCase().includes('gemini')) || secondBestModel;
const cheapestModel = models[models.length - 1];

// Find the best non-GPT model for Sisyphus
const bestNonGptModel = models.find(m => !m.toLowerCase().includes('gpt') && !m.toLowerCase().includes('o1') && !m.toLowerCase().includes('o3')) || researcherModel;

const getFallbacks = (primaryModel) => {
    return models.filter(m => m !== primaryModel).slice(0, 3);
};

const homeDir = os.homedir();
const configPath = path.join(homeDir, '.config', 'opencode', 'oh-my-opencode.json');

let config = {};
try {
    if (fs.existsSync(configPath)) {
        config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
} catch (e) {
    console.error("Failed to read existing config, creating new one.");
}

config["$schema"] = "https://raw.githubusercontent.com/code-yeongyu/oh-my-opencode/master/assets/oh-my-opencode.schema.json";
config.google_auth = false;

// Apply Global Fallback
config.runtime_fallback = {
    enabled: true,
    max_fallback_attempts: 3,
    cooldown_seconds: 60,
    retry_on_errors: [400, 401, 403, 429, 500, 502, 503, 504, 529]
};

// Apply Agents
config.agents = {
    // Sisyphus must never use GPT
    sisyphus: {
        model: bestNonGptModel,
        fallback_models: getFallbacks(bestNonGptModel).filter(m => !m.toLowerCase().includes('gpt'))
    },
    // Hephaestus is the deep worker for GPT
    hephaestus: {
        model: bestModel.toLowerCase().includes('gpt') ? bestModel : undefined,
        fallback_models: bestModel.toLowerCase().includes('gpt') ? getFallbacks(bestModel) : undefined
    },
    prometheus: {
        model: bestNonGptModel,
        fallback_models: getFallbacks(bestNonGptModel)
    },
    oracle: {
        model: bestModel,
        fallback_models: getFallbacks(bestModel)
    },
    atlas: {
        model: bestModel,
        fallback_models: getFallbacks(bestModel)
    },
    librarian: {
        model: researcherModel
    },
    explore: {
        model: cheapestModel
    }
};

// Clean undefined models and fallbacks
Object.keys(config.agents).forEach(k => {
    if (config.agents[k].model === undefined) {
        delete config.agents[k];
    } else {
        if (!config.agents[k].fallback_models || config.agents[k].fallback_models.length === 0) {
            delete config.agents[k].fallback_models;
        }
    }
});

// Apply Categories
config.categories = {
    "visual-engineering": { model: researcherModel },
    "writing": { model: cheapestModel },
    "ultrabrain": { model: bestModel },
    "deep": { model: bestModel },
    "artistry": { model: researcherModel },
    "quick": { model: cheapestModel },
    "unspecified-low": { model: secondBestModel },
    "unspecified-high": { model: bestModel }
};

fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

// Copy to Documents backup if it exists
const backupPath = path.join(homeDir, 'Documents', 'opencode', 'oh-my-opencode.json');
try {
    if (fs.existsSync(path.dirname(backupPath))) {
        fs.writeFileSync(backupPath, JSON.stringify(config, null, 2));
    }
} catch (e) {}

console.log(`\nSuccessfully applied OpenCode Configuration!`);
console.log(`Tier 1 (Sisyphus/Claude logic): ${bestNonGptModel}`);
if (bestModel.toLowerCase().includes('gpt')) {
    console.log(`Tier 1 (Hephaestus/GPT logic): ${bestModel}`);
}
console.log(`Tier 2 (Coders/Oracle/Atlas): ${bestModel}`);
console.log(`Tier 3 (Research): ${researcherModel}`);
console.log(`Tier 4 (Explore): ${cheapestModel}`);
