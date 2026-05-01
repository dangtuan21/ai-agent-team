import { Session } from '../types';

interface SessionCardProps {
  session: Session;
}

const statusColors = {
  processing: 'text-yellow-600',
  waiting: 'text-gray-600',
  completed: 'text-green-600',
  error: 'text-red-600',
};

export function SessionCard({ session }: SessionCardProps) {
  return (
    <div className="border-b border-gray-200 py-3">
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-sm">{session.session_id}</span>
        <span className={`text-xs font-medium capitalize ${statusColors[session.status]}`}>
          {session.status}
        </span>
      </div>

      <div className="text-xs text-gray-500 mb-2">
        Started: {new Date(session.startedAt).toLocaleString()}
        {session.endedAt && (
          <> • Duration: {session.totalDuration?.toFixed(1)}s</>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        {Object.entries(session.agents).map(([agentName, agent]) => (
          <div
            key={agentName}
            className="flex items-center gap-2 text-xs"
          >
            <span className="font-medium">{agentName}:</span>
            <span className={`capitalize ${agent.status === 'done' ? 'text-green-600' : agent.status === 'error' ? 'text-red-600' : 'text-gray-600'}`}>
              {agent.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
