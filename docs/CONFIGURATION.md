# Configuration Guide

## Overview

The-Machine can be configured through environment variables, configuration files, or programmatically.

## Configuration Options

### AI Provider Configuration

#### OpenAI

```json
{
  "enableAI": true,
  "aiProvider": "openai",
  "aiModel": "gpt-4"
}
```

Set `AI_API_KEY` environment variable with your OpenAI API key.

```bash
export AI_API_KEY=sk-...
```

#### Anthropic

```json
{
  "enableAI": true,
  "aiProvider": "anthropic",
  "aiModel": "claude-3-opus"
}
```

Set `AI_API_KEY` environment variable with your Anthropic API key.

```bash
export AI_API_KEY=sk-ant-...
```

#### Local (Default)

```json
{
  "enableAI": true,
  "aiProvider": "local"
}
```

Uses rule-based explanations without external API calls.

### Detection Methods

Configure which detectors to enable:

```json
{
  "detectionMethods": [
    "reentrancy",
    "access-control",
    "unchecked-call",
    "integer-overflow",
    "delegatecall-risk"
  ]
}
```

### Scoring Weights

Customize how scores are calculated:

```json
{
  "scoringWeights": {
    "vulnerabilityScore": 0.60,  // Weight for vulnerability findings
    "codeComplexity": 0.20,       // Weight for code complexity
    "bestPractices": 0.20         // Weight for best practices
  }
}
```

### Features

```json
{
  "exploitSimulationEnabled": true,  // Enable exploit simulation
  "learningEnabled": true,            // Enable audit learning
  "reportFormat": "markdown"          // default report format
}
```

## Configuration File Locations

The-Machine checks for configuration in this order:

1. `./the-machine.config.json` (current directory)
2. `~/.the-machine/config.json` (home directory)
3. `/etc/the-machine/config.json` (system-wide)
4. Environment variables
5. Default configuration

## Environment Variables

```bash
# AI Configuration
AI_PROVIDER=openai|anthropic|local
AI_API_KEY=your-api-key
AI_MODEL=gpt-4|claude-3|default

# Report Configuration
REPORT_FORMAT=json|markdown|html
OUTPUT_DIR=./reports
FAIL_ON_CRITICAL=true|false

# Learning System
AUDIT_DB_PATH=./audit-database.json
ENABLE_LEARNING=true|false

# Logging
LOG_LEVEL=debug|info|warn|error
VERBOSE=true|false
```

## Example Configurations

### Minimal Configuration

```json
{
  "enableAI": false,
  "aiProvider": "local",
  "detectionMethods": ["reentrancy", "access-control"],
  "exploitSimulationEnabled": false,
  "learningEnabled": false
}
```

### Production Configuration

```json
{
  "enableAI": true,
  "aiProvider": "openai",
  "aiModel": "gpt-4",
  "detectionMethods": [
    "reentrancy",
    "access-control",
    "unchecked-call",
    "integer-overflow",
    "delegatecall-risk",
    "timestamp-dependency"
  ],
  "scoringWeights": {
    "vulnerabilityScore": 0.70,
    "codeComplexity": 0.15,
    "bestPractices": 0.15
  },
  "exploitSimulationEnabled": true,
  "learningEnabled": true
}
```

### CI/CD Configuration

```json
{
  "enableAI": true,
  "aiProvider": "local",
  "detectionMethods": [
    "reentrancy",
    "access-control",
    "unchecked-call"
  ],
  "exploitSimulationEnabled": false,
  "learningEnabled": false
}
```

## Per-Directory Configuration

Create a `.themachine.json` in your contract directory:

```json
{
  "contracts": ["Token.sol", "Vault.sol"],
  "excludePatterns": ["mock", "test", "example"],
  "customDetectors": ["./detectors/custom.ts"],
  "severity": {
    "overrides": {
      "reentrancy": "CRITICAL",
      "gas-optimization": "INFO"
    }
  }
}
```

## Security Configuration

### API Key Management

Never commit API keys to version control!

```bash
# Use .env file (add to .gitignore)
echo "AI_API_KEY=your-key" > .env
export $(cat .env | xargs)

# Or use environment directly
export AI_API_KEY=sk-...
```

### Report Access Control

Configure report permissions:

```json
{
  "reports": {
    "publicAccess": false,
    "allowedUsers": ["security-team@org.com"],
    "encryptionEnabled": true
  }
}
```

## Performance Tuning

### Analysis Timeout

```json
{
  "analysis": {
    "timeoutMs": 300000,
    "maxFileSizeMb": 10,
    "maxASTDepth": 100
  }
}
```

### AI Request Batching

```json
{
  "ai": {
    "batchSize": 5,
    "rateLimit": 10,
    "timeout": 30000
  }
}
```

## Logging Configuration

```json
{
  "logging": {
    "level": "info",
    "format": "json",
    "file": "./logs/analysis.log",
    "maxSize": "100mb",
    "maxFiles": 10
  }
}
```

## Debugging

### Enable Debug Logging

```bash
VERBOSE=true the-machine analyze contracts/Token.sol
```

### Log Configuration

```json
{
  "logging": {
    "level": "debug",
    "includeStackTrace": true,
    "file": "./logs/debug.log"
  }
}
```

## Configuration Validation

Validate your configuration:

```bash
the-machine validate-config
```

This will check for:
- Invalid settings
- Missing required fields
- Unreachable API keys
- File path accessibility

## Troubleshooting

### Configuration Not Being Used

1. Check file location: `./ the-machine.config.json`
2. Verify JSON syntax is valid
3. Check file permissions (must be readable)
4. Environment variables override config file

### API Key Not Working

1. Verify `AI_API_KEY` environment variable is set
2. Check API key validity with provider
3. Ensure `aiProvider` matches the API key type
4. Check network connectivity

### Detection Not Finding Issues

1. Verify detection methods are enabled
2. Check contract syntax is valid Solidity
3. Review detection method documentation
4. Enable debug logging for details
