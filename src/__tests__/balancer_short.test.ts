import { scaleDistribution } from '../lib/balancer';

describe('balancer scaling logic', () => {
  it('should scale down target counts correctly', () => {
    const originalConfig = {
      'Português': 20,
      'Matemática': 20,
      'Conhecimentos Específicos': 60
    };
    
    // 50% scaling (2 hours)
    const scaled50 = scaleDistribution(originalConfig, 0.5);
    expect(scaled50['Português']).toBe(10);
    expect(scaled50['Matemática']).toBe(10);
    expect(scaled50['Conhecimentos Específicos']).toBe(30);

    // 25% scaling (1 hour)
    const scaled25 = scaleDistribution(originalConfig, 0.25);
    expect(scaled25['Português']).toBe(5);
    expect(scaled25['Matemática']).toBe(5);
    expect(scaled25['Conhecimentos Específicos']).toBe(15);
  });
});