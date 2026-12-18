import { describe, expect, it } from 'vitest';
import { optimize } from 'svgo';

describe('patched SVG selector pipeline', () => {
  it('preserves geometry and applies scoped styles through the upgraded parser', () => {
    const result = optimize(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><style>.mark { fill: #ffc857; }</style><path class="mark" d="M1 1h14v14H1z"/></svg>',
      { multipass: true },
    );
    expect(result.data).toContain('viewBox="0 0 16 16"');
    expect(result.data).toContain('#ffc857');
    expect(result.data).toContain('<path');
    expect(result.data).not.toContain('<style');
  });
});
