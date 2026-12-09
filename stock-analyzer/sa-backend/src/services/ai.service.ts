import axios from 'axios';
import { AnalyzeDto, AnalyzeResponse } from '../types';

const SA_AI_URL = process.env.SA_AI_URL || 'http://localhost:5040';

export class AIService {
  async analyze(dto: AnalyzeDto): Promise<AnalyzeResponse> {
    try {
      const response = await axios.post(`${SA_AI_URL}/analyze`, {
        query: dto.query,
        compression_enabled: dto.compression_enabled ?? true
      });
      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw new Error(error.response.data.detail || 'AI service error');
      }
      throw new Error('Failed to connect to AI service');
    }
  }
}
