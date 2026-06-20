"""Headroom compression manager for reducing token usage in agent outputs."""
import json
import logging
from typing import Any, Dict
from datetime import datetime

log = logging.getLogger("compression.headroom_manager")


class HeadroomManager:
    """Manages compression of agent outputs using Headroom."""

    def __init__(self, enabled: bool = True):
        self.enabled = enabled
        self.metrics = []

    async def compress_agent_output(
        self,
        agent_name: str,
        output: str,
        session_id: str
    ) -> str:
        """Compress individual agent output (text) before synthesis."""

        if not self.enabled:
            return output

        try:
            # Estimate tokens before compression (1 token ≈ 4 characters)
            original_tokens = len(output) // 4

            # Simple text compression: remove common verbose patterns
            compressed = self._compress_text(output)
            compressed_tokens = len(compressed) // 4

            savings_pct = ((original_tokens - compressed_tokens) / original_tokens) * 100 if original_tokens > 0 else 0

            # Log metrics only if there's actual compression
            if savings_pct > 0:
                metric = {
                    'timestamp': datetime.now().isoformat(),
                    'session_id': session_id,
                    'agent': agent_name,
                    'original_tokens': original_tokens,
                    'compressed_tokens': compressed_tokens,
                    'savings_percent': savings_pct
                }
                self.metrics.append(metric)

                log.info(
                    f"[{agent_name}] Compression: {original_tokens} → {compressed_tokens} tokens "
                    f"({savings_pct:.1f}% savings)"
                )

            return compressed

        except Exception as e:
            log.error(f"Compression failed for {agent_name}: {e}")
            return output  # Fallback to original

    async def compress_synthesis_input(
        self,
        agent_outputs: Dict[str, str],
        session_id: str
    ) -> Dict[str, str]:
        """Compress all agent outputs before final synthesis."""

        if not self.enabled:
            return agent_outputs

        try:
            original_text = "".join(agent_outputs.values())
            original_tokens = len(original_text) // 4

            # Compress each output more aggressively
            compressed_outputs = {}
            for agent_name, output in agent_outputs.items():
                compressed_outputs[agent_name] = self._compress_text(output, aggressive=True)

            compressed_text = "".join(compressed_outputs.values())
            compressed_tokens = len(compressed_text) // 4

            savings_pct = ((original_tokens - compressed_tokens) / original_tokens) * 100 if original_tokens > 0 else 0

            if savings_pct > 0:
                log.info(
                    f"[Synthesis] Compression: {original_tokens} → {compressed_tokens} tokens "
                    f"({savings_pct:.1f}% savings)"
                )

            return compressed_outputs

        except Exception as e:
            log.error(f"Synthesis compression failed: {e}")
            return agent_outputs

    def _compress_text(self, text: str, aggressive: bool = False) -> str:
        """Compress text by removing boilerplate and verbose patterns."""
        if not text:
            return text

        lines = text.split('\n')
        compressed_lines = []

        for line in lines:
            stripped = line.strip()

            # Skip empty lines
            if not stripped:
                continue

            # Skip overly verbose headers/separators
            if stripped.startswith('=') or stripped.startswith('---') or stripped.startswith('***'):
                continue

            # Skip repetitive explanation text
            if any(pattern in stripped.lower() for pattern in [
                'as mentioned', 'as stated', 'as discussed', 'in summary',
                'to summarize', 'in conclusion', 'furthermore', 'moreover',
                'additionally', 'also', 'similar to', 'like the'
            ]):
                continue

            # Keep important lines
            if aggressive:
                # In aggressive mode, keep only lines with key metrics
                if any(keyword in stripped.lower() for keyword in [
                    'buy', 'sell', 'hold', 'price', 'target', 'stop', 'risk',
                    'support', 'resistance', 'rsi', 'macd', 'pe ratio', '%',
                    '$', 'key', 'reason', 'strong', 'weak'
                ]):
                    compressed_lines.append(stripped)
            else:
                compressed_lines.append(stripped)

        return '\n'.join(compressed_lines)

    def _compress_dict(self, obj: Any, preserve_keys: set, aggressive: bool = False) -> Any:
        """Recursively compress a dict by removing low-value keys."""
        if not isinstance(obj, dict):
            return obj

        result = {}
        for key, value in obj.items():
            # Keep important keys
            if key in preserve_keys:
                if isinstance(value, dict):
                    result[key] = self._compress_dict(value, preserve_keys, aggressive)
                elif isinstance(value, list):
                    if aggressive and len(value) > 3:
                        # Limit list length in aggressive mode
                        result[key] = value[:3]
                    else:
                        result[key] = value
                else:
                    result[key] = value
            else:
                # Skip verbose/redundant keys
                if aggressive:
                    # In aggressive mode, skip most non-key fields
                    continue
                elif not self._is_verbose_key(key):
                    if isinstance(value, dict):
                        result[key] = self._compress_dict(value, preserve_keys, aggressive)
                    elif isinstance(value, list) and len(value) <= 5:
                        result[key] = value
                    elif not isinstance(value, (dict, list)):
                        result[key] = value

        return result

    @staticmethod
    def _is_verbose_key(key: str) -> bool:
        """Check if a key contains verbose/redundant information."""
        verbose_patterns = {
            'verbose', 'debug', 'raw', 'full', 'history', 'trace',
            'metadata', 'extra', 'padding', 'temp', 'cache'
        }
        return any(pattern in key.lower() for pattern in verbose_patterns)

    def get_metrics(self) -> Dict[str, Any]:
        """Return compression metrics for this session."""
        if not self.metrics:
            return {
                'total_original_tokens': 0,
                'total_compressed_tokens': 0,
                'total_savings_percent': 0,
                'by_agent': {}
            }

        total_original = sum(m['original_tokens'] for m in self.metrics)
        total_compressed = sum(m['compressed_tokens'] for m in self.metrics)

        return {
            'total_original_tokens': total_original,
            'total_compressed_tokens': total_compressed,
            'total_savings_percent': ((total_original - total_compressed) / total_original * 100) if total_original > 0 else 0,
            'by_agent': {m['agent']: m['savings_percent'] for m in self.metrics}
        }
