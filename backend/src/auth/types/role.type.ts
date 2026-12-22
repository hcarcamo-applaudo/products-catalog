import { ROLES } from '../constants/role.constants.js';

/**
 * Type representing the roles used in the application.
 */
export type Role = typeof ROLES[keyof typeof ROLES];
