import React from 'react';
import { Clock, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export default function RecordHistory({ records, onSelect }) {
  if (!records || records.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-muted-foreground">
        <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
        Todavía no hay extracciones
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {records.map((record) => (
        <div
          key={record.id}
          className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors"
        >
          {record.photo_url && (
            <img src={record.photo_url} alt="" className="w-12 h-12 rounded object-cover flex-shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              {record.status === 'sent' && <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />}
              {record.status === 'extracted' && <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
              {record.status === 'error' && <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />}
              <span className="text-sm font-medium truncate">
                {record.name || 'Sin nombre'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {record.date && <span>{record.date}</span>}
              <span>·</span>
              <span>{record.row_count || 0} fila{record.row_count !== 1 ? 's' : ''}</span>
              <span>·</span>
              <span>{formatDate(record.created_date)}</span>
            </div>
          </div>
          {record.spreadsheet_url && (
            <a
              href={record.spreadsheet_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary flex-shrink-0"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      ))}
    </div>
  );
}