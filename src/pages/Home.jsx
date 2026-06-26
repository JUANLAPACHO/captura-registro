import React, { useState, useEffect, useCallback } from 'react';
import { Camera, Loader2, ScanLine, History, Table2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import PhotoCapture from '@/components/PhotoCapture';
import ExtractionReview from '@/components/ExtractionReview';
import RecordHistory from '@/components/RecordHistory';

const EXTRACTION_PROMPT = `Analiza esta imagen que contiene datos tabulares (filas y columnas) mostrados en una pantalla de software. Extrae los datos de la tabla.

Contexto: La imagen puede ser de un software de análisis (ej: Spectrim) que muestra grillas densas de porcentajes. Las columnas pueden estar agrupadas por letras (B, C, D, E, F, G, H) con sub-columnas (ej: "B. CHI", "B. GRA", "Total B").

Instrucciones:
- Extrae ÚNICAMENTE el primer grupo de columnas (ej: el grupo B, que incluye "B. CHI", "B. GRA", "Total B"). Ignorá todos los demás grupos (C, D, E, F, G, H, etc.).
- Identifica automáticamente los nombres de las columnas del primer grupo. Si hay encabezados agrupados con sub-encabezados, combiná ambos niveles en un solo nombre de columna (ej: "B - CHI", "B - GRA", "B - Total").
- Conserva los valores exactamente como aparecen, incluyendo el símbolo % (ej: "33.4%").
- Si una celda está vacía o no se puede leer, usa string vacío "".
- Extrae TODAS las filas visibles, sin omitir ninguna.

Campos OBLIGATORIOS (siempre deben extraerse):
- name: El nombre o identificador principal visible en la pantalla (ej: nombre de la variedad, muestra, lote o el título del análisis). Si hay una columna de etiquetas/nombres a la izquierda, usá el primer valor como name. Si no hay un nombre visible, usá el título de la ventana o "Sin nombre".
- date: La fecha visible en la pantalla del software. Si no hay una fecha visible, usá la fecha de hoy.
- columns: Los nombres de las columnas del primer grupo.
- rows: Los valores de cada fila.`;

const EXTRACTION_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    date: { type: 'string' },
    columns: {
      type: 'array',
      items: { type: 'string' }
    },
    rows: {
      type: 'array',
      items: {
        type: 'array',
        items: { type: 'string' }
      }
    }
  },
  required: ['name', 'date', 'columns', 'rows']
};

function normalizeData(data) {
  const name = String(data.name ?? '');
  const date = String(data.date ?? '');
  const columns = (data.columns || []).map((c) => String(c ?? ''));
  const rows = (data.rows || []).map((row) =>
    columns.map((_, i) => String(row?.[i] ?? ''))
  );
  return { name, date, columns, rows };
}

export default function Home() {
  const [photoUrl, setPhotoUrl] = useState(null);
  const [extractedData, setExtractedData] = useState(null);
  const [currentRecordId, setCurrentRecordId] = useState(null);
  const [stage, setStage] = useState('idle'); // idle | uploading | extracting | review | error
  const [errorMsg, setErrorMsg] = useState('');
  const [records, setRecords] = useState([]);

  const loadRecords = useCallback(async () => {
    try {
      const data = await base44.entities.ExtractedRecord.list('-created_date', 20);
      setRecords(data);
    } catch (e) {
      // ignore load errors
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handlePhoto = async (file) => {
    setStage('uploading');
    setErrorMsg('');
    setExtractedData(null);

    try {
      // 1. Upload the photo
      const uploadResult = await base44.integrations.Core.UploadFile({ file });
      const url = uploadResult.file_url;
      setPhotoUrl(url);

      // 2. Extract data with AI
      setStage('extracting');
      const llmResult = await base44.integrations.Core.InvokeLLM({
        prompt: EXTRACTION_PROMPT,
        file_urls: [url],
        response_json_schema: EXTRACTION_SCHEMA
      });

      const normalized = normalizeData(llmResult);

      if (normalized.columns.length === 0 || normalized.rows.length === 0) {
        setErrorMsg('No se pudieron extraer datos tabulares de la imagen. Probá con otra foto más clara.');
        setStage('error');
        return;
      }

      // 3. Save extracted record
      const record = await base44.entities.ExtractedRecord.create({
        photo_url: url,
        name: normalized.name,
        date: normalized.date,
        columns: normalized.columns,
        rows: normalized.rows,
        row_count: normalized.rows.length,
        status: 'extracted'
      });

      setCurrentRecordId(record.id);
      setExtractedData(normalized);
      setStage('review');
    } catch (e) {
      setErrorMsg(e.message || 'Ocurrió un error al procesar la imagen.');
      setStage('error');
    }
  };

  const handleSend = async (name, date, columns, rows) => {
    const response = await base44.functions.invoke('sendToSheets', {
      name,
      date,
      columns,
      rows,
      record_id: currentRecordId
    });
    loadRecords();
    return response.data;
  };

  const handleDiscard = () => {
    setPhotoUrl(null);
    setExtractedData(null);
    setCurrentRecordId(null);
    setStage('idle');
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <ScanLine className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-heading">Extraer Datos</h1>
            <p className="text-sm text-muted-foreground">Foto → IA → Google Sheets</p>
          </div>
        </div>

        {/* Main content */}
        {stage === 'idle' && (
          <div className="flex flex-col gap-6">
            <div className="border-2 border-dashed border-border rounded-2xl p-8 text-center">
              <Table2 className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground mb-6">
                Sacale una foto a una pantalla que muestre datos en tabla. La IA detectará las columnas automáticamente.
              </p>
              <PhotoCapture onPhotoSelected={handlePhoto} />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-3">
                <History className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold">Extracciones recientes</h2>
              </div>
              <RecordHistory records={records} />
            </div>
          </div>
        )}

        {(stage === 'uploading' || stage === 'extracting') && (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            {photoUrl && (
              <img src={photoUrl} alt="Procesando" className="w-full max-h-64 object-contain rounded-lg border opacity-70" />
            )}
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                {stage === 'uploading' ? 'Subiendo imagen...' : 'Extrayendo datos con IA...'}
              </p>
            </div>
          </div>
        )}

        {stage === 'error' && (
          <div className="flex flex-col items-center py-12 gap-4 text-center">
            <p className="text-sm text-destructive">{errorMsg}</p>
            <Button onClick={handleDiscard} variant="outline">
              Volver
            </Button>
          </div>
        )}

        {stage === 'review' && extractedData && (
          <ExtractionReview
            photoUrl={photoUrl}
            name={extractedData.name}
            date={extractedData.date}
            columns={extractedData.columns}
            rows={extractedData.rows}
            onSend={handleSend}
            onDiscard={handleDiscard}
          />
        )}
      </div>
    </div>
  );
}