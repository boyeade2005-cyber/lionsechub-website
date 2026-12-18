import { describe, expect, it } from 'vitest';
import {
  campaignPhase,
  campaignProgrammes,
  january2027Campaign,
} from '../src/data/campaigns';
import { countryCodes, region, suggestCountry } from '../src/data/regions';

describe('January 2027 campaign and region detection', () => {
  it('uses only the explicit available intake list and keeps incentives disabled', () => {
    const selected = campaignProgrammes(january2027Campaign);
    expect(selected).toHaveLength(8);
    expect(selected.every((programme) => programme.status === 'available')).toBe(true);
    expect(january2027Campaign.earlyBird.enabled).toBe(false);
  });

  it('expires campaign phases at the configured Africa/Lagos instants', () => {
    expect(campaignPhase(january2027Campaign, Date.parse('2026-12-18T00:00:00+01:00'))).toBe('early_bird');
    expect(campaignPhase(january2027Campaign, Date.parse('2027-01-01T00:00:00+01:00'))).toBe('standard');
    expect(campaignPhase(january2027Campaign, Date.parse('2027-01-11T00:00:00+01:00'))).toBe('in_session');
  });

  it('prioritizes Lagos time zone evidence over an unreliable Svalbard locale hint', () => {
    expect(suggestCountry(['en-SJ'], 'Africa/Lagos')).toBe('NG');
    expect(region('NG').currency).toBe('NGN');
    expect(region('FR').currency).toBe('EUR');
    expect(region('US').currency).toBe('USD');
    expect(countryCodes.every((country) => region(country).currency)).toBe(true);
  });
});
