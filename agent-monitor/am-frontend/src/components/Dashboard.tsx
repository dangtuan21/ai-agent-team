import { useState, useEffect } from 'react';
import { Team, Session } from '../types';
import { fetchTeams, fetchSessions } from '../lib/api';
import { useSSE } from '../hooks/useSSE';
import { Activity, Clock, CheckCircle2, XCircle } from 'lucide-react';

const statusColors: Record<string, string> = {
  processing: 'text-yellow-600',
  waiting: 'text-gray-600',
  completed: 'text-green-600',
  error: 'text-red-600',
  pending: 'text-gray-600',
  done: 'text-green-600',
  running: 'text-yellow-600',
  timeout: 'text-orange-600',
};

const statusIcons = {
  processing: Clock,
  waiting: Clock,
  completed: CheckCircle2,
  error: XCircle,
};

export function Dashboard() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [teamSessions, setTeamSessions] = useState<Record<string, Session[]>>({});
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const { sessions: sseSessions, connected } = useSSE('/api/events');

  useEffect(() => {
    loadTeams();
  }, []);

  useEffect(() => {
    // Merge SSE sessions into team sessions
    if (sseSessions.length > 0) {
      setTeamSessions((prev) => {
        const updated = { ...prev };
        sseSessions.forEach((session) => {
          if (!updated[session.team]) {
            updated[session.team] = [];
          }
          const index = updated[session.team].findIndex(
            (s) => s.session_id === session.session_id
          );
          if (index >= 0) {
            updated[session.team][index] = session;
          } else {
            updated[session.team] = [session, ...updated[session.team]];
          }
        });
        return updated;
      });
    }
  }, [sseSessions]);

  const loadTeams = async () => {
    try {
      const teamsData = await fetchTeams();
      setTeams(teamsData);
      
      // Load sessions for each team
      const sessionsData: Record<string, Session[]> = {};
      for (const team of teamsData) {
        const sessions = await fetchSessions(team.name);
        sessionsData[team.name] = sessions;
      }
      setTeamSessions(sessionsData);
      
      // Select first team by default
      if (teamsData.length > 0) {
        setSelectedTeam(teamsData[0].name);
      }
    } catch (error) {
      console.error('Error loading teams:', error);
    }
  };

  const allSessions = selectedTeam ? (teamSessions[selectedTeam] || []) : [];
  const runningSessions = allSessions.filter(s => s.status === 'processing');
  const recentSessions = allSessions.filter(s => s.status !== 'processing').slice(0, 10);

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Agent Monitor</h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm">
              <Activity className={`w-4 h-4 ${connected ? 'text-green-500' : 'text-red-500'}`} />
              <span>{connected ? 'Connected' : 'Disconnected'}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left Column: Session List */}
          <div className="md:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="px-4 py-3 border-b border-gray-200">
                <h2 className="font-semibold text-gray-900">Teams</h2>
              </div>
              <div className="divide-y divide-gray-200">
                {teams.map((team) => {
                  const isSelected = selectedTeam === team.name;
                  return (
                    <button
                      key={team.name}
                      onClick={() => setSelectedTeam(team.name)}
                      style={{
                        backgroundColor: isSelected ? '#eff6ff' : 'transparent',
                        borderLeft: isSelected ? '4px solid #3b82f6' : '4px solid transparent'
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-gray-50 transition"
                    >
                      <div className="font-medium text-gray-900">{team.name}</div>
                      <div className="text-sm text-gray-500">{team.agents.length} agents</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedTeam && (
              <div className="bg-white rounded-lg shadow mt-4">
                <div className="px-4 py-3 border-b border-gray-200">
                  <h2 className="font-semibold text-gray-900">Sessions</h2>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {/* RUNNING Section */}
                  {runningSessions.length > 0 && (
                    <>
                      <div className="px-4 py-2 bg-yellow-50 border-b border-gray-200">
                        <h3 className="text-xs font-semibold text-yellow-800 uppercase">Running</h3>
                      </div>
                      <div className="divide-y divide-gray-200">
                        {runningSessions.map((session) => {
                          const StatusIcon = statusIcons[session.status];
                          const agentsCompleted = Object.values(session.agents).filter(a => a.status === 'done').length;
                          const totalAgents = Object.keys(session.agents).length;
                          const isSelected = selectedSession?.session_id === session.session_id;
                          return (
                            <button
                              key={session.session_id}
                              onClick={() => setSelectedSession(session)}
                              style={{
                                backgroundColor: isSelected ? '#eff6ff' : 'transparent',
                                borderLeft: isSelected ? '4px solid #3b82f6' : '4px solid transparent'
                              }}
                              className="w-full px-4 py-3 text-left hover:bg-gray-50 transition"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-medium text-sm text-gray-900">{session.message || session.session_id}</span>
                                <div className="flex items-center gap-2">
                                  <span className={`text-xs capitalize ${statusColors[session.status]}`}>
                                    {session.status}
                                  </span>
                                  <StatusIcon className="w-4 h-4" />
                                </div>
                              </div>
                              <div className="text-xs text-gray-500 mb-1">
                                {new Date(session.startedAt).toLocaleString()}
                              </div>
                              <div className="flex items-center gap-3 text-xs text-gray-600">
                                <span>{agentsCompleted}/{totalAgents} agents</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {/* RECENT Section */}
                  {recentSessions.length > 0 && (
                    <>
                      <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
                        <h3 className="text-xs font-semibold text-gray-800 uppercase">Recent</h3>
                      </div>
                      <div className="divide-y divide-gray-200">
                        {recentSessions.map((session) => {
                          const StatusIcon = statusIcons[session.status];
                          const agentsCompleted = Object.values(session.agents).filter(a => a.status === 'done').length;
                          const totalAgents = Object.keys(session.agents).length;
                          const isSelected = selectedSession?.session_id === session.session_id;
                          return (
                            <button
                              key={session.session_id}
                              onClick={() => setSelectedSession(session)}
                              style={{
                                backgroundColor: isSelected ? '#eff6ff' : 'transparent',
                                borderLeft: isSelected ? '4px solid #3b82f6' : '4px solid transparent'
                              }}
                              className="w-full px-4 py-3 text-left hover:bg-gray-50 transition"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-medium text-sm text-gray-900">{session.message || session.session_id}</span>
                                <div className="flex items-center gap-2">
                                  <span className={`text-xs capitalize ${statusColors[session.status]}`}>
                                    {session.status}
                                  </span>
                                  <StatusIcon className="w-4 h-4" />
                                </div>
                              </div>
                              <div className="text-xs text-gray-500 mb-1">
                                {new Date(session.startedAt).toLocaleString()}
                              </div>
                              <div className="flex items-center gap-3 text-xs text-gray-600">
                                <span>{agentsCompleted}/{totalAgents} agents</span>
                                {session.totalDuration && (
                                  <span>{session.totalDuration.toFixed(1)}s</span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {runningSessions.length === 0 && recentSessions.length === 0 && (
                    <p className="text-center text-gray-500 py-4">No sessions yet</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Session Detail */}
          <div className="md:col-span-2">
            {selectedSession ? (
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">{selectedSession.message || selectedSession.session_id}</h2>
                      <p className="text-sm text-gray-500 mt-1">
                        Started: {new Date(selectedSession.startedAt).toLocaleString()}
                        {selectedSession.endedAt && (
                          <> • Duration: {selectedSession.totalDuration?.toFixed(1)}s</>
                        )}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${statusColors[selectedSession.status]}`}>
                      {selectedSession.status}
                    </span>
                  </div>
                </div>

                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Agent Status</h3>
                  <div className="grid grid-cols-5 gap-4 text-sm">
                    <div className="font-medium text-gray-900">Agent</div>
                    <div className="font-medium text-gray-900">Status</div>
                    <div className="font-medium text-gray-900">Started</div>
                    <div className="font-medium text-gray-900">Elapsed</div>
                    <div className="font-medium text-gray-900">Tokens</div>
                    {Object.entries(selectedSession.agents).map(([agentName, agent]) => (
                      <>
                        <div className="text-gray-700">{agentName}</div>
                        <div className={`capitalize ${statusColors[agent.status]}`}>
                          {agent.status}
                        </div>
                        <div className="text-gray-500">
                          {agent.startedAt ? new Date(agent.startedAt).toLocaleTimeString() : '-'}
                        </div>
                        <div className="text-gray-500">
                          {agent.elapsed !== undefined ? `${agent.elapsed.toFixed(2)}s` : '-'}
                        </div>
                        <div className="text-gray-500">
                          {(agent.tokenInput !== undefined || agent.tokenOutput !== undefined) ? (
                            <span>{(agent.tokenInput || 0) + (agent.tokenOutput || 0)} ({agent.tokenInput?.toLocaleString() || 0} / {agent.tokenOutput?.toLocaleString() || 0})</span>
                          ) : '-'}
                        </div>
                      </>
                    ))}
                  </div>
                  {selectedSession.tokenMetrics && selectedSession.tokenMetrics.totalInputTokens > 0 && (
                    <div className="mt-4 bg-blue-50 border border-blue-200 rounded p-3">
                      <div className="text-sm font-semibold text-blue-900 mb-1">Total Token Usage</div>
                      <div className="text-sm text-gray-700">
                        {(selectedSession.tokenMetrics.totalInputTokens + selectedSession.tokenMetrics.totalOutputTokens).toLocaleString()} total ({selectedSession.tokenMetrics.totalInputTokens.toLocaleString()} input / {selectedSession.tokenMetrics.totalOutputTokens.toLocaleString()} output)
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <p className="text-gray-500">Select a session to view details</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
