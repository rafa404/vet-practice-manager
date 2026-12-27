import { CrudPage } from '../components/CrudPage';
import type { AuditLog } from '../types';

export function AuditLogs() {
  return (
    <CrudPage<AuditLog>
      title="Audit Logs"
      subtitle="Recent system activity and security-relevant events."
      endpoint="/audit"
      queryKey="audit"
      fields={[]}
      canWrite={false}
      getDefaults={() => ({})}
      columns={[
        { header: 'Action', value: (log) => log.action },
        { header: 'Entity', value: (log) => log.entity },
        { header: 'Actor', value: (log) => log.actorName || 'System' },
        { header: 'When', value: (log) => (log.createdAt ? new Date(log.createdAt).toLocaleString() : '-') },
      ]}
    />
  );
}
