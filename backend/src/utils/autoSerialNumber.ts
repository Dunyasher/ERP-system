/**
 * Generate a unique serial number for different entities
 * @param prefix Prefix for the serial number (e.g., 'COL', 'STU')
 * @returns Promise<string>
 */
export const generateSerialNumber = async (prefix: string): Promise<string> => {
  // Simple implementation using timestamp for now
  // In production, this would query the DB for the last sequence
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}-${timestamp}-${random}`;
};
