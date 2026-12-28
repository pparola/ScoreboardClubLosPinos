import { describe, expect, it } from 'vitest'
import {
  CATEGORIES,
  SPORTS,
  USER_ROLES,
  canRoleOperateSport,
  getDefaultPeriodDuration,
  getEventDefinition,
  getInitialPeriod,
  isValidCategory,
  isValidSport
} from '@/core/catalog.js'

describe('catalog', () => {
  it('excludes infantiles in Rugby and starts at M15', () => {
    expect(CATEGORIES.rugby[0]).toBe('M15')
    expect(isValidCategory(SPORTS.RUGBY, 'M14')).toBe(false)
    expect(isValidCategory(SPORTS.RUGBY, 'Escuelita')).toBe(false)
    expect(isValidCategory(SPORTS.RUGBY, 'M15')).toBe(true)
    expect(isValidCategory(SPORTS.RUGBY, 'Primera')).toBe(true)
    expect(isValidCategory(SPORTS.RUGBY, 'Veteranos')).toBe(true)
  })

  it('includes all Hockey categories from Décima to Mamis', () => {
    expect(CATEGORIES.hockey).toContain('Décima')
    expect(CATEGORIES.hockey).toContain('Quinta')
    expect(CATEGORIES.hockey).toContain('Primera')
    expect(CATEGORIES.hockey).toContain('Cuarta')
    expect(CATEGORIES.hockey).toContain('Mamis')
    expect(isValidCategory(SPORTS.HOCKEY, 'M15')).toBe(false)
  })

  it('returns default period durations and initial periods by sport/category', () => {
    expect(getDefaultPeriodDuration(SPORTS.RUGBY, 'Primera')).toBe(40)
    expect(getDefaultPeriodDuration(SPORTS.RUGBY, 'M19')).toBe(35)
    expect(getDefaultPeriodDuration(SPORTS.RUGBY, 'M15')).toBe(30)
    expect(getDefaultPeriodDuration(SPORTS.HOCKEY, 'Primera')).toBe(15)
    expect(getDefaultPeriodDuration(SPORTS.HOCKEY, 'Décima')).toBe(12)
    expect(getInitialPeriod(SPORTS.RUGBY)).toBe('1T')
    expect(getInitialPeriod(SPORTS.HOCKEY)).toBe('Q1')
  })

  it('enforces sport-specific event definitions and role permissions', () => {
    expect(getEventDefinition(SPORTS.RUGBY, 'try')?.points).toBe(5)
    expect(getEventDefinition(SPORTS.RUGBY, 'penalty-try')?.points).toBe(7)
    expect(getEventDefinition(SPORTS.RUGBY, 'green-card')).toBeNull()
    expect(getEventDefinition(SPORTS.HOCKEY, 'corner-goal')?.points).toBe(1)
    expect(getEventDefinition(SPORTS.HOCKEY, 'green-card')?.card).toBe('green')
    expect(getEventDefinition(SPORTS.HOCKEY, 'try')).toBeNull()

    expect(isValidSport('rugby')).toBe(true)
    expect(isValidSport('futbol')).toBe(false)

    expect(canRoleOperateSport(USER_ROLES.ADMIN, SPORTS.RUGBY)).toBe(true)
    expect(canRoleOperateSport(USER_ROLES.OP_RUGBY, SPORTS.RUGBY)).toBe(true)
    expect(canRoleOperateSport(USER_ROLES.OP_RUGBY, SPORTS.HOCKEY)).toBe(false)
    expect(canRoleOperateSport(USER_ROLES.OP_HOCKEY, SPORTS.HOCKEY)).toBe(true)
    expect(canRoleOperateSport(USER_ROLES.OP_HOCKEY, SPORTS.RUGBY)).toBe(false)
    expect(canRoleOperateSport(USER_ROLES.OP_GENERAL, SPORTS.HOCKEY)).toBe(true)
  })
})
