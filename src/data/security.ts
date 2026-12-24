/**
 * Curated security tools: official or best-in-class only, trimmed hard.
 * Every entry links its exact official URL. Commands are taken from each
 * project's official README/docs. Only scan code and sites you own or
 * have written permission to test.
 */
export interface SecurityTool {
  name: string;
  description: string;
  url: string;
  publisher: string;
  category: string;
  badge: string;
  /** Copyable install/run command from the official docs, when one exists. */
  command?: string;
}

export const securityCategories = [
  "Repo & CI",
  "Secrets",
  "Code scanning",
  "Dependencies",
  "Containers",
  "Web",
  "AI & agent",
] as const;

export const ghSecureCommands = [
  "gh extension install GitHubSecurityLab/gh-secure",
  "gh secure status",
  "gh secure --yes --dry-run",
  "gh secure",
] as const;

export const securityChecklist = [
  "Branch protection on the default branch",
  "Secret scanning with push protection",
  "Dependabot alerts and security updates",
  "CodeQL code scanning",
  "Private vulnerability reporting",
  "SECURITY.md with a reporting contact",
  "Pin GitHub Actions by full commit SHA",
  "2FA or passkeys on every account with access",
] as const;

export const securityTools: SecurityTool[] = [
  { name: "gh-secure", description: "Enable five GitHub repo security settings with one command: branch protection, private vulnerability reporting, secret scanning, Dependabot and CodeQL.", url: "https://github.com/GitHubSecurityLab/gh-secure", publisher: "GitHub Security Lab (official)", category: "Repo & CI", badge: "Free · open source", command: "gh extension install GitHubSecurityLab/gh-secure" },
  { name: "OpenSSF Scorecard", description: "Automated 0–10 score for a repo's security practices: branch protection, pinned dependencies, signed releases and more.", url: "https://github.com/ossf/scorecard", publisher: "OpenSSF (official)", category: "Repo & CI", badge: "Free · open source", command: "brew install scorecard" },
  { name: "Harden-Runner", description: "CI/CD security agent for GitHub Actions runners: monitors network, file and process activity, blocks compromised packages.", url: "https://github.com/step-security/harden-runner", publisher: "StepSecurity (official)", category: "Repo & CI", badge: "Free for public repos", command: "uses: step-security/harden-runner@v2" },
  { name: "zizmor", description: "Static analysis for CI/CD: finds template injection, credential leakage and excessive permissions in GitHub Actions workflows.", url: "https://github.com/zizmorcore/zizmor", publisher: "zizmorcore (official)", category: "Repo & CI", badge: "Free · open source", command: "pipx install zizmor" },

  { name: "Gitleaks", description: "Fast secret scanning for git repos, directories and stdin. Runs as a pre-commit hook or in CI before keys get pushed.", url: "https://github.com/gitleaks/gitleaks", publisher: "Gitleaks (official)", category: "Secrets", badge: "Free · open source", command: "brew install gitleaks" },
  { name: "TruffleHog", description: "Finds leaked credentials across git history and verifies which ones are still live, so you rotate the real risks first.", url: "https://github.com/trufflesecurity/trufflehog", publisher: "Truffle Security (official)", category: "Secrets", badge: "Free · open source", command: "brew install trufflehog" },

  { name: "Semgrep", description: "Pattern-based static analysis for 30+ languages. Catches injection, XSS and unsafe patterns in code and PRs.", url: "https://github.com/semgrep/semgrep", publisher: "Semgrep (official)", category: "Code scanning", badge: "Free · open source", command: "pipx install semgrep" },
  { name: "CodeQL", description: "GitHub's semantic code analysis engine: query code like data to find vulnerabilities. Free for open source.", url: "https://github.com/github/codeql", publisher: "GitHub (official)", category: "Code scanning", badge: "Free for open source" },

  { name: "OSV-Scanner", description: "Google's scanner that checks lockfiles and images against the OSV.dev vulnerability database across ecosystems.", url: "https://github.com/google/osv-scanner", publisher: "Google (official)", category: "Dependencies", badge: "Free · open source", command: "brew install osv-scanner" },
  { name: "Renovate", description: "Automated dependency update PRs with grouping, schedules and automerge policies across 90+ ecosystems.", url: "https://github.com/renovatebot/renovate", publisher: "Mend / Renovate (official)", category: "Dependencies", badge: "Free · open source" },
  { name: "Socket", description: "Blocks malicious packages that CVE feeds miss: install scripts, network calls, obfuscation and maintainer changes.", url: "https://socket.dev", publisher: "Socket (official)", category: "Dependencies", badge: "Free tier" },

  { name: "Trivy", description: "All-in-one scanner for container images, filesystems, IaC, secrets, licences and SBOMs in a single binary.", url: "https://github.com/aquasecurity/trivy", publisher: "Aqua Security (official)", category: "Containers", badge: "Free · open source", command: "brew install trivy" },

  { name: "ZAP", description: "Free web app scanner and intercepting proxy: spider, active scan and scriptable DAST for CI. Test only apps you own.", url: "https://github.com/zaproxy/zaproxy", publisher: "ZAP by Checkmarx (official)", category: "Web", badge: "Free · open source" },
  { name: "Nuclei", description: "Template-based scanner for known CVEs and misconfigurations, built for fast automated checks in CI pipelines.", url: "https://github.com/projectdiscovery/nuclei", publisher: "ProjectDiscovery (official)", category: "Web", badge: "Free · open source", command: "go install -v github.com/projectdiscovery/nuclei/v3/cmd/nuclei@latest" },
  { name: "Mozilla Observatory", description: "Scan a site's HTTP security headers and TLS configuration, with a grade and fix guidance.", url: "https://observatory.mozilla.org", publisher: "Mozilla (official)", category: "Web", badge: "Free" },
  { name: "SSL Labs", description: "Qualys' deep TLS/SSL server test: protocols, ciphers, certificate chain and known vulnerabilities.", url: "https://www.ssllabs.com/ssltest/", publisher: "Qualys (official)", category: "Web", badge: "Free" },

  { name: "NeMo Guardrails", description: "NVIDIA's programmable guardrails for LLM and agent apps, including tool-call and tool-result validation for MCP.", url: "https://github.com/NVIDIA/NeMo-Guardrails", publisher: "NVIDIA (official)", category: "AI & agent", badge: "Free · open source", command: "pip install nemoguardrails" },
  { name: "PurpleLlama", description: "Meta's open safety stack: Llama Guard, Prompt Guard for injection detection, and LlamaFirewall for agent runs.", url: "https://github.com/meta-llama/PurpleLlama", publisher: "Meta (official)", category: "AI & agent", badge: "Free · open weights" },
  { name: "NVIDIA SkillSpector", description: "Review AI agent skills before installation for malicious or over-permissioned behaviour, from NVIDIA.", url: "https://github.com/NVIDIA/SkillSpector/blob/main/skills/skill-inspector/SKILL.md", publisher: "NVIDIA (official)", category: "AI & agent", badge: "Free · open source" },
  { name: "Snyk Agent Scan", description: "Scan MCP servers and agent skills for tool poisoning, tool shadowing and hidden instructions before you install them.", url: "https://github.com/snyk/agent-scan", publisher: "Snyk (official)", category: "AI & agent", badge: "Free · open source", command: "uvx snyk-agent-scan@latest" },
];
