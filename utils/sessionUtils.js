/**
 * Session utility functions
 */

/**
 * Generate a unique session ID
 * @returns {string} Session ID
 */
function generateSessionId() {
  return 'sqs-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

/**
 * Validate session ID format
 * @param {string} sessionId - Session ID to validate
 * @returns {boolean} True if valid
 */
function isValidSessionId(sessionId) {
  return typeof sessionId === 'string' && sessionId.length > 0 && sessionId.startsWith('sqs-');
}

module.exports = {
  generateSessionId,
  isValidSessionId,
};
