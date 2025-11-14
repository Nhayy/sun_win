// API Client for fetching predictions
const APIClient = {
  baseURL: '',
  
  async fetchPrediction() {
    try {
      const response = await fetch('/api/sunwin/prediction');
      if (!response.ok) {
        console.error('API returned error status:', response.status, response.statusText);
        return null;
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching prediction:', error);
      return null;
    }
  },

  async fetchPredictionHistory() {
    try {
      const response = await fetch('/api/sunwin/prediction-history');
      if (!response.ok) {
        console.error('API returned error status:', response.status, response.statusText);
        return [];
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching prediction history:', error);
      return [];
    }
  },

  async validateKey(key) {
    try {
      const response = await fetch('/api/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key })
      });
      return await response.json();
    } catch (error) {
      console.error('Error validating key:', error);
      return { success: false, error: 'Validation failed' };
    }
  }
};

window.APIClient = APIClient;
