# Project Constitution (claude.md)

## Data Schemas
*To be defined.*

## Behavioral Rules
1. **Deterministic Logic**: LLMs manage navigation; Python scripts execute business logic.
2. **Data-First**: No coding without a confirmed payload shape in `gemini.md`.
3. **Self-Healing**: Failures must result in an SOP update to prevent recurrence.
4. **Clean Workspace**: Use `.tmp/` for intermediates; only final payloads go to the destination.

## Architectural Invariants
- 3-Layer Architecture (Architecture, Navigation, Tools).
- All tools must be atomic and testable.
