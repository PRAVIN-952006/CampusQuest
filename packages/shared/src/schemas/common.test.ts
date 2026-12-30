import { describe, expect, it } from 'vitest';
import { id, key, oneOf, optionalText, rupees, slugSchema, text, wholeNumber } from './common.js';

describe('shared schema helpers (common.ts)', () => {
  describe('text & optionalText', () => {
    const titleSchema = text('Title', 3, 10);
    const nonEmptySchema = text('Name', 1, 20);
    const bioSchema = optionalText('Bio', 12);

    it('trims surrounding whitespace and validates min/max boundaries', () => {
      expect(titleSchema.parse('  abc  ')).toBe('abc');
      expect(titleSchema.parse('1234567890')).toBe('1234567890');
      expect(nonEmptySchema.parse(' a ')).toBe('a');
    });

    it('rejects null, undefined, non-strings, whitespace-only, and out-of-range strings', () => {
      expect(titleSchema.safeParse(undefined).success).toBe(false);
      expect(titleSchema.safeParse(null).success).toBe(false);
      expect(titleSchema.safeParse(123).success).toBe(false);
      expect(titleSchema.safeParse('ab').success).toBe(false);
      expect(titleSchema.safeParse('   ab   ').success).toBe(false);
      expect(titleSchema.safeParse('12345678901').success).toBe(false);

      const emptyErr = nonEmptySchema.safeParse('   ');
      expect(emptyErr.success).toBe(false);
      if (!emptyErr.success) {
        expect(emptyErr.error.issues[0]?.message).toBe("Name can't be empty");
      }
    });

    it('allows undefined and empty strings for optionalText but enforces max and type', () => {
      expect(bioSchema.parse(undefined)).toBeUndefined();
      expect(bioSchema.parse('   ')).toBe('');
      expect(bioSchema.parse('  hello  ')).toBe('hello');
      expect(bioSchema.safeParse(null).success).toBe(false);
      expect(bioSchema.safeParse(42).success).toBe(false);
      expect(bioSchema.safeParse('1234567890123').success).toBe(false);
    });
  });

  describe('id, slugSchema, and key', () => {
    const placeId = id('Place ID');
    const npcKey = key('NPC key');

    it('validates id length bounds (1..64)', () => {
      expect(placeId.parse('seed-trivia-01')).toBe('seed-trivia-01');
      expect(placeId.parse('a'.repeat(64))).toBe('a'.repeat(64));
      expect(placeId.safeParse('').success).toBe(false);
      expect(placeId.safeParse('a'.repeat(65)).success).toBe(false);
    });

    it('enforces lowercase alphanumeric single-hyphen slugs', () => {
      expect(slugSchema.parse('bh1-night-canteen')).toBe('bh1-night-canteen');
      expect(slugSchema.safeParse('ab').success).toBe(false);
      expect(slugSchema.safeParse('BH1-Canteen').success).toBe(false);
      expect(slugSchema.safeParse('bh1--canteen').success).toBe(false);
      expect(slugSchema.safeParse('-bh1-canteen').success).toBe(false);
      expect(slugSchema.safeParse('bh1-canteen-').success).toBe(false);
    });

    it('enforces lowercase alphanumeric single-underscore keys', () => {
      expect(npcKey.parse('npc_chef_1')).toBe('npc_chef_1');
      expect(npcKey.safeParse('npc__chef').success).toBe(false);
      expect(npcKey.safeParse('NPC_CHEF').success).toBe(false);
      expect(npcKey.safeParse('npc-chef').success).toBe(false);
      expect(npcKey.safeParse('').success).toBe(false);
    });
  });

  describe('wholeNumber, rupees, and oneOf', () => {
    const rating = wholeNumber('Rating', 1, 5);
    const price = rupees('Price');
    const role = oneOf('Role', ['student', 'moderator'] as const);

    it('validates wholeNumber boundaries and rejects floats/NaN/non-numbers', () => {
      expect(rating.parse(1)).toBe(1);
      expect(rating.parse(5)).toBe(5);
      expect(rating.safeParse(0).success).toBe(false);
      expect(rating.safeParse(6).success).toBe(false);
      expect(rating.safeParse(2.5).success).toBe(false);
      expect(rating.safeParse(Number.NaN).success).toBe(false);
      expect(rating.safeParse('3').success).toBe(false);
    });

    it('validates rupees from 0 to 10000 and rejects negative or fractional values', () => {
      expect(price.parse(0)).toBe(0);
      expect(price.parse(10000)).toBe(10000);
      expect(price.safeParse(-1).success).toBe(false);
      expect(price.safeParse(10001).success).toBe(false);
      expect(price.safeParse(45.5).success).toBe(false);
      expect(price.safeParse(undefined).success).toBe(false);
    });

    it('validates enum choices with clear error messages', () => {
      expect(role.parse('student')).toBe('student');
      expect(role.parse('moderator')).toBe('moderator');
      const invalid = role.safeParse('admin');
      expect(invalid.success).toBe(false);
      if (!invalid.success) {
        expect(invalid.error.issues[0]?.message).toBe('Role must be one of: student, moderator');
      }
    });
  });
});
