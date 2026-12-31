'use client';

import * as React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ShieldCheck, Search, Eye, Filter } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface AuditTrailClientProps {
  logs: any[];
}

export function AuditTrailClient({ logs = [] }: AuditTrailClientProps) {
  const [search, setSearch] = React.useState('');
  const [actionFilter, setActionFilter] = React.useState('ALL');
  const [selectedLog, setSelectedLog] = React.useState<any | null>(null);

  const filteredLogs = React.useMemo(() => {
    return (logs || []).filter((l) => {
      const matchSearch =
        l.summary?.toLowerCase().includes(search.toLowerCase()) ||
        l.entityType?.toLowerCase().includes(search.toLowerCase()) ||
        l.entityId?.toLowerCase().includes(search.toLowerCase());

      const matchAction = actionFilter === 'ALL' || l.action === actionFilter;

      return matchSearch && matchAction;
    });
  }, [logs, search, actionFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">MCA-Compliant Immutable Audit Trail</h2>
          <p className="text-xs text-slate-500">
            Append-only change log recording every stock dispatch, return, invoice finalization, voucher post, and master alteration
          </p>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-xs font-semibold">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Section 134/143 Audit Rule Active</span>
        </div>
      </div>

      <Card className="border-slate-200/80 shadow-2xs">
        <CardHeader className="p-4 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-64">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder="Search audit events, entities..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 pl-8 text-xs bg-slate-50 border-slate-200"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="h-8 rounded-md border border-input bg-background px-2 text-xs font-medium"
              >
                <option value="ALL">All Actions</option>
                <option value="DISPATCH">DISPATCH</option>
                <option value="RETURN">RETURN</option>
                <option value="INVOICE">INVOICE</option>
                <option value="PAYMENT">PAYMENT</option>
                <option value="VOID">VOID</option>
                <option value="CREATE">CREATE</option>
                <option value="UPDATE">UPDATE</option>
                <option value="DELETE">DELETE</option>
              </select>
            </div>
          </div>

          <span className="text-xs text-slate-500 font-mono">
            Showing {filteredLogs.length} of {logs.length} Logged Events
          </span>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Entity Type</th>
                  <th className="py-2.5 px-4">Summary</th>
                  <th className="py-2.5 px-3 font-mono">Entity ID</th>
                  <th className="py-2.5 px-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-400">
                      No matching audit logs found.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors h-11">
                      <td className="py-2 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {formatDate(log.createdAt, true)}
                      </td>
                      <td className="py-2 px-3">
                        <Badge
                          variant="outline"
                          className={`font-mono text-[10px] px-1.5 py-0 ${
                            log.action === 'DISPATCH'
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : log.action === 'RETURN'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : log.action === 'INVOICE'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : log.action === 'PAYMENT'
                              ? 'bg-teal-50 text-teal-800 border-teal-200'
                              : log.action === 'VOID'
                              ? 'bg-rose-50 text-rose-800 border-rose-200 font-bold'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {log.action}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700 font-semibold">{log.entityType}</td>
                      <td className="py-2 px-4 text-slate-900 font-medium">{log.summary}</td>
                      <td className="py-2 px-3 font-mono text-[10px] text-slate-400 truncate max-w-[120px]">{log.entityId}</td>
                      <td className="py-2 px-3 text-right">
                        {(log.beforeState || log.afterState) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedLog(log)}
                            className="h-6 px-2 text-[10px] text-slate-600 hover:text-slate-900 font-semibold hover:bg-slate-100"
                          >
                            <Eye className="h-3 w-3 mr-1" /> View Diff
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Before / After Audit Diff Viewer Modal */}
      {selectedLog && (
        <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Audit Record Diff: {selectedLog.action} · {selectedLog.entityType}
              </DialogTitle>
              <p className="text-xs text-slate-500 font-mono">
                ID: {selectedLog.entityId} · {formatDate(selectedLog.createdAt, true)}
              </p>
            </DialogHeader>

            <div className="space-y-3 pt-2 text-xs">
              <div className="p-2.5 rounded bg-slate-50 border border-slate-200 font-medium text-slate-800">
                {selectedLog.summary}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-[11px]">
                <div>
                  <span className="font-sans font-bold text-slate-700 block mb-1">State Before Change:</span>
                  <pre className="p-3 bg-rose-50/50 border border-rose-200 rounded text-rose-950 overflow-x-auto max-h-60 leading-tight">
                    {selectedLog.beforeState
                      ? JSON.stringify(
                          typeof selectedLog.beforeState === 'string'
                            ? JSON.parse(selectedLog.beforeState)
                            : selectedLog.beforeState,
                          null,
                          2
                        )
                      : 'None (Initial Creation)'}
                  </pre>
                </div>

                <div>
                  <span className="font-sans font-bold text-slate-700 block mb-1">State After Change:</span>
                  <pre className="p-3 bg-emerald-50/50 border border-emerald-200 rounded text-emerald-950 overflow-x-auto max-h-60 leading-tight">
                    {selectedLog.afterState
                      ? JSON.stringify(
                          typeof selectedLog.afterState === 'string'
                            ? JSON.parse(selectedLog.afterState)
                            : selectedLog.afterState,
                          null,
                          2
                        )
                      : 'None (Deleted)'}
                  </pre>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-3">
              <Button size="sm" variant="outline" onClick={() => setSelectedLog(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
