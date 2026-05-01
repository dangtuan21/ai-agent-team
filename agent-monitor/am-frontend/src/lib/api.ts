import { Session, Team } from '../types';

const API_BASE = '/api';

export async function fetchTeams(): Promise<Team[]> {
  const response = await fetch(`${API_BASE}/teams`);
  if (!response.ok) {
    throw new Error('Failed to fetch teams');
  }
  return response.json();
}

export async function fetchSessions(teamName: string): Promise<Session[]> {
  const response = await fetch(`${API_BASE}/teams/${teamName}/sessions`);
  if (!response.ok) {
    throw new Error('Failed to fetch sessions');
  }
  return response.json();
}

export async function fetchAllSessions(): Promise<Session[]> {
  const response = await fetch(`${API_BASE}/sessions`);
  if (!response.ok) {
    throw new Error('Failed to fetch sessions');
  }
  return response.json();
}
