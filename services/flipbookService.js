const axios = require('axios');
const { AppError } = require('../utils/errorHandler');

/**
 * Heyzine FlipBook API Service
 * Handles all interactions with Heyzine FlipBook API
 */
class FlipbookService {
  constructor() {
    this.apiKey = process.env.FLIPBOOK_API_KEY;
    this.clientId = process.env.FLIPBOOK_CLIENT_ID || this.apiKey;
    this.apiUrl = process.env.FLIPBOOK_API_URL || 'https://heyzine.com/api1';
    this.client = axios.create({
      baseURL: this.apiUrl,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000, // Longer timeout for PDF conversion
    });
  }

  /**
   * Convert PDF to Flipbook using Heyzine API
   * @param {string} pdfUrl - URL to the PDF file
   * @param {object} options - Conversion options
   */
  async convertPdfToFlipbook(pdfUrl, options = {}) {
    try {
      const params = {
        pdf: pdfUrl,
        k: this.clientId,
        ...options,
      };

      const response = await this.client.get('', { params });
      return response.data;
    } catch (error) {
      console.error('Heyzine Conversion Error:', error.response?.data || error.message);
      throw new AppError('Failed to convert PDF to Flipbook', 500);
    }
  }

  /**
   * Fetch all available magazines from Heyzine
   * Returns an array (empty if API returns non-array or endpoint missing)
   */
  async getMagazines() {
    try {
      // Endpoint is flipbook-list (relative to https://heyzine.com/api1)
      const response = await this.client.get('flipbook-list');
      const data = response.data;
      
      // The API returns an array directly
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.flipbooks)) return data.flipbooks;
      if (data && Array.isArray(data.data)) return data.data;
      
      return [];
    } catch (error) {
      console.error('Heyzine API Error:', error.response?.data || error.message);
      if (error.response?.status === 404) {
        return [];
      }
      throw new AppError('Failed to fetch magazines from Heyzine', 500);
    }
  }

  /**
   * Get a specific magazine/flipbook by ID
   */
  async getMagazineById(magazineId) {
    try {
      const response = await this.client.post('/flipbook-details', {
        id: magazineId
      }, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new AppError('Magazine not found', 404);
      }
      console.error('Heyzine Get Magazine Error:', error.response?.data || error.message);
      throw new AppError('Failed to fetch magazine from Heyzine', 500);
    }
  }

  /**
   * Get embed URL for a magazine/flipbook
   * @param {string} magazineId - Heyzine flipbook ID
   * @param {boolean} secure - Whether to get secure/authenticated URL
   */
  async getEmbedUrl(magazineId, secure = false) {
    try {
      const response = await this.client.get(`/flipbooks/${magazineId}/embed`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });

      // Heyzine typically returns embed code or URL
      const embedData = response.data;
      return embedData.embedUrl || embedData.url || embedData.embed_code || embedData.iframe_url;
    } catch (error) {
      console.error('Heyzine Embed URL Error:', error.response?.data || error.message);
      throw new AppError('Failed to get embed URL from Heyzine', 500);
    }
  }

  /**
   * Verify access to a magazine/flipbook
   * @param {string} magazineId - Heyzine flipbook ID
   * @param {string} userId - User ID (optional)
   */
  async verifyAccess(magazineId, userId) {
    try {
      const response = await this.client.post(`/flipbooks/${magazineId}/verify-access`, {
        userId,
      }, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });
      return response.data.hasAccess || false;
    } catch (error) {
      console.error('Heyzine Access Verification Error:', error.response?.data || error.message);
      return false;
    }
  }

  /**
   * Create a new flipbook from PDF URL
   * @param {string} pdfUrl - URL to PDF file
   * @param {object} options - Flipbook options (title, description, etc.)
   */
  async createFlipbook(pdfUrl, options = {}) {
    try {
      const params = {
        pdf: pdfUrl,
        k: this.clientId,
        t: options.title || '',
        s: options.subtitle || '',
        ds: options.description || '',
        d: options.allowDownload !== false ? '1' : '0',
        fs: options.fullscreen !== false ? '1' : '0',
        sh: options.allowShare !== false ? '1' : '0',
        pn: options.showNavigation !== false ? '1' : '0',
        st: options.showText !== false ? '1' : '0',
        bg: options.backgroundColor || '',
        lg: options.logoUrl || '',
      };

      const response = await this.client.get('', { params });
      return response.data;
    } catch (error) {
      console.error('Heyzine Create Flipbook Error:', error.response?.data || error.message);
      throw new AppError('Failed to create flipbook in Heyzine', 500);
    }
  }
}

module.exports = new FlipbookService();
