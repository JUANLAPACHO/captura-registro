import React, { useState } from 'react';
import { Check, RotateCcw, Send, Loader2, ExternalLink, Trash2, Plus, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ExtractionReview({ photoUrl, name, date, columns, rows, onSend, onDiscard }) {
  const [editableName, setEditableName] = useState(name || '');
  const [editableDate, setEditableDate] = useState(date || '');
  const [editableColumns, setEditableColumns] = useState(columns);
  const [editableRows, setEditableRows] = useState(rows);
  const [sending, setSending] = useState(false);
  const [successUrl, setSuccessUrl] = useState(null);
  const [touched, setTouched] = useState(false);

  const updateCell = (rowIdx, colIdx, value) => {
    setEditableRows((prev) => {
      const next = [...prev];
      next[rowIdx] = [...next[rowIdx]];
      next[rowIdx][colIdx] = value;
      return next;
    });
  };

  const updateColumn = (colIdx, value) => {
    setEditableColumns((prev) => {
      const next = [...prev];
      next[colIdx] = value;
      return next;
    });
  };

  const deleteRow = (rowIdx) => {
    setEditableRows((prev) => prev.filter((_, i) => i !== rowIdx));
  };

  const addRow = () => {
    setEditableRows((prev) => [...prev, editableColumns.map(() => '')]);
  };

  const nameError = touched && !editableName.trim();
  const dateError = touched && !editableDate.trim();
  const hasErrors = !editableName.trim() || !editableDate.trim();

  const handleSend = async () => {
    if (hasErrors) {
      setTouched(true);
      return;
    }
    setSending(true);
    try {
      const result = await onSend(editableName, editableDate, editableColumns, editableRows);
      if (result?.spreadsheet_url) {
        setSuccessUrl(result.spreadsheet_url);
      }
    } finally {
      setSending(false);
    }
  };

  if (successUrl) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
          <Check className="w-8 h-8 text-green-600" />
        </div>
        <div>
          <h3 className="text-lg font-semibold">¡Datos enviados!</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {editableRows.length} fila{editableRows.length !== 1 ? 's' : ''} guardada{editableRows.length !== 1 ? 's' : ''} en Google Sheets
          </p>
        </div>
        <a href={successUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-primary hover:underline">
          <ExternalLink className="w-4 h-4" />
          Abrir planilla
        </a>
        <Button onClick={onDiscard} variant="outline" className="mt-2">
          Sacar otra foto
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {photoUrl && (
        <img src={photoUrl} alt="Foto capturada" className="w-full max-h-48 object-contain rounded-lg border" />
      )}

      {/* Confirmation banner */}
      <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200">
        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm font-medium text-amber-900">Revisá los datos antes de enviar</p>
          <p className="text-xs text-amber-700 mt-0.5">
            Nombre, Fecha y los valores de la tabla son obligatorios. Verificá que todo sea correcto antes de enviar.
          </p>
        </div>
      </div>

      {/* Required fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-sm font-medium">
            Nombre <span className="text-destructive">*</span>
          </Label>
          <Input
            type="text"
            value={editableName}
            onChange={(e) => setEditableName(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="Nombre o identificador"
            className={nameError ? 'border-destructive focus-visible:ring-destructive' : ''}
          />
          {nameError && <p className="text-xs text-destructive">El nombre es obligatorio</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label className="text-sm font-medium">
            Fecha <span className="text-destructive">*</span>
          </Label>
          <Input
            type="date"
            value={editableDate}
            onChange={(e) => setEditableDate(e.target.value)}
            onBlur={() => setTouched(true)}
            className={dateError ? 'border-destructive focus-visible:ring-destructive' : ''}
          />
          {dateError && <p className="text-xs text-destructive">La fecha es obligatoria</p>}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">
          {editableRows.length} fila{editableRows.length !== 1 ? 's' : ''} · {editableColumns.length} columna{editableColumns.length !== 1 ? 's' : ''}
        </h3>
        <Button onClick={onDiscard} variant="ghost" size="sm" disabled={sending} className="gap-1">
          <RotateCcw className="w-4 h-4" />
          Descartar
        </Button>
      </div>

      <div className="overflow-auto border rounded-lg max-h-[40vh]">
        <table className="text-sm border-collapse">
          <thead className="bg-muted sticky top-0 z-10">
            <tr>
              <th className="px-2 py-2 border-r border-border bg-muted text-center font-semibold text-xs text-muted-foreground">#</th>
              {editableColumns.map((col, colIdx) => (
                <th key={colIdx} className="p-0 border-r border-border last:border-r-0 min-w-[80px]">
                  <input
                    type="text"
                    value={col}
                    onChange={(e) => updateColumn(colIdx, e.target.value)}
                    className="w-full px-2 py-2 bg-transparent text-left font-semibold focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </th>
              ))}
              <th className="px-2 py-2 bg-muted sticky right-0 z-10"></th>
            </tr>
          </thead>
          <tbody>
            {editableRows.map((row, rowIdx) => (
              <tr key={rowIdx} className="border-t border-border hover:bg-muted/30">
                <td className="px-2 py-1.5 border-r border-border text-center text-xs text-muted-foreground bg-muted/20">{rowIdx + 1}</td>
                {editableColumns.map((_, colIdx) => (
                  <td key={colIdx} className="p-0 border-r border-border last:border-r-0 min-w-[80px]">
                    <input
                      type="text"
                      value={row[colIdx] ?? ''}
                      onChange={(e) => updateCell(rowIdx, colIdx, e.target.value)}
                      className="w-full px-2 py-1.5 bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/30 focus:bg-primary/5"
                    />
                  </td>
                ))}
                <td className="px-2 py-1.5 border-l border-border sticky right-0 bg-card">
                  <button
                    onClick={() => deleteRow(rowIdx)}
                    disabled={sending}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                    title="Eliminar fila"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Button onClick={addRow} variant="outline" size="sm" disabled={sending} className="gap-1 self-start">
        <Plus className="w-4 h-4" />
        Agregar fila
      </Button>

      <Button onClick={handleSend} disabled={sending} size="lg" className="w-full gap-2">
        {sending ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Enviando a Google Sheets...
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            Confirmar y enviar a Google Sheets
          </>
        )}
      </Button>
    </div>
  );
}