# Checks

Project: [github.com/ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity)

Each finding prints the detail and the doc link from this page. Each check page has the rationale and the fix. Agent loading rules are in [agents.md](agents.md).

- [INS01](checks/INS01.md): CLAUDE.md and AGENTS.md diverge
- [INS02](checks/INS02.md): CLAUDE.md points at AGENTS.md in prose
- [INS03](checks/INS03.md): Near-copy instruction files are not linked
- [INS04](checks/INS04.md): Nested AGENTS.md is hidden from Claude Code
- [INS05](checks/INS05.md): Nested CLAUDE.md has no AGENTS.md beside it
- [INS06](checks/INS06.md): Broken import or symlink
- [INS07](checks/INS07.md): AGENTS.md chain exceeds the Codex budget
- [INS08](checks/INS08.md): Root CLAUDE.md and no AGENTS.md
- [INS09](checks/INS09.md): Root GEMINI.md and no AGENTS.md
- [INS10](checks/INS10.md): Copilot instructions are the only root instructions
- [INS11](checks/INS11.md): Instruction file cites a missing path or script
- [INS12](checks/INS12.md): Instruction context over budget
- [SKL01](checks/SKL01.md): Claude Code cannot see .agents/skills
- [SKL02](checks/SKL02.md): Codex and Gemini CLI cannot see .claude/skills
- [SKL03](checks/SKL03.md): Skills sit in a nonstandard directory
- [SKL04](checks/SKL04.md): The same skill name has different contents
- [SKL05](checks/SKL05.md): Skills sit in a directory only some agents scan
- [SKL06](checks/SKL06.md): Skill name is missing or invalid
- [SKL07](checks/SKL07.md): Skill description is missing or too long
- [SKL08](checks/SKL08.md): Skill name does not match its folder
- [SKL09](checks/SKL09.md): Skill uses fields outside the Agent Skills spec
- [EXT01](checks/EXT01.md): A command, subagent, hook, or prompt is loaded by one agent
- [MCP01](checks/MCP01.md): MCP server lists differ
- [MCP02](checks/MCP02.md): MCP server command or URL differs
- [MCP03](checks/MCP03.md): Hardcoded MCP secret
- [MCP04](checks/MCP04.md): Unsupported MCP interpolation
- [LOC01](checks/LOC01.md): A local override file is committed
- [RUL01](checks/RUL01.md): Legacy .cursorrules
- [RUL02](checks/RUL02.md): Plain markdown in .cursor/rules
- [RUL03](checks/RUL03.md): Always-on Cursor rules and no AGENTS.md
- [COP01](checks/COP01.md): Copilot path instruction has no applyTo
- [COP02](checks/COP02.md): Copilot path instructions are Copilot-only
- [WIN01](checks/WIN01.md): Windsurf rule files
- [CLR01](checks/CLR01.md): Always-on Claude rules
- [IGN01](checks/IGN01.md): Ignore coverage is missing for some agents
- [IGN02](checks/IGN02.md): Sensitive ignore pattern is not shared
