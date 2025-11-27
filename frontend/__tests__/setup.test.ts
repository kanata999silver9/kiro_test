import * as fc from 'fast-check';

describe('Project Setup Verification', () => {
  it('should have fast-check installed and working', () => {
    // Simple property test to verify fast-check is working
    fc.assert(
      fc.property(fc.integer(), (n) => {
        return n + 0 === n;
      }),
      { numRuns: 100 }
    );
  });

  it('should verify TypeScript types are working', () => {
    const testString: string = 'test';
    const testNumber: number = 42;
    
    expect(typeof testString).toBe('string');
    expect(typeof testNumber).toBe('number');
  });
});
