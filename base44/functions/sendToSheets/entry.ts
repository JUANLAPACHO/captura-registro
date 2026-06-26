import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { name, date, columns, rows, record_id } = body;

    if (!name || !name.trim()) {
      return Response.json({ error: 'El nombre es obligatorio' }, { status: 400 });
    }
    if (!date || !date.trim()) {
      return Response.json({ error: 'La fecha es obligatoria' }, { status: 400 });
    }
    if (!columns || !Array.isArray(columns)) {
      return Response.json({ error: 'columns array is required' }, { status: 400 });
    }
    if (!rows || !Array.isArray(rows)) {
      return Response.json({ error: 'rows array is required' }, { status: 400 });
    }

    // Prepend Nombre and Fecha to columns and to each row
    const fullColumns = ['Nombre', 'Fecha', ...columns];
    const fullRows = rows.map((row) => [name, date, ...row]);

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlesheets');

    if (!accessToken) {
      return Response.json({ error: 'Google Sheets no está conectado' }, { status: 500 });
    }

    // Get or create spreadsheet config for this user
    const configs = await base44.entities.SheetConfig.filter({ created_by_id: user.id });
    let config = configs[0];

    if (!config) {
      // Create a new spreadsheet
      const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          properties: { title: 'Datos Extraídos de Fotos' },
          sheets: [{ properties: { title: 'Datos' } }]
        })
      });

      if (!createRes.ok) {
        const errText = await createRes.text();
        return Response.json({ error: 'Error al crear la planilla: ' + errText }, { status: 500 });
      }

      const sheetData = await createRes.json();
      config = await base44.entities.SheetConfig.create({
        spreadsheet_id: sheetData.spreadsheetId,
        spreadsheet_url: sheetData.spreadsheetUrl,
        spreadsheet_name: 'Datos Extraídos de Fotos',
        headers_written: false
      });
    }

    const spreadsheetId = config.spreadsheet_id;
    const sheetName = 'Datos';

    if (!config.headers_written) {
      // First write: headers + all data rows
      const values = [fullColumns, ...fullRows];
      const writeRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName + '!A1')}?valueInputOption=RAW`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ values })
        }
      );

      if (!writeRes.ok) {
        const errText = await writeRes.text();
        return Response.json({ error: 'Error al escribir datos: ' + errText }, { status: 500 });
      }

      await base44.entities.SheetConfig.update(config.id, { headers_written: true });
    } else {
      // Append data rows only (headers already exist)
      if (fullRows.length > 0) {
        const appendRes = await fetch(
          `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName + '!A:Z')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ values: fullRows })
          }
        );

        if (!appendRes.ok) {
          const errText = await appendRes.text();
          return Response.json({ error: 'Error al agregar datos: ' + errText }, { status: 500 });
        }
      }
    }

    // Update the extracted record
    if (record_id) {
      await base44.entities.ExtractedRecord.update(record_id, {
        status: 'sent',
        name: name,
        date: date,
        spreadsheet_url: config.spreadsheet_url
      });
    }

    return Response.json({
      success: true,
      spreadsheet_url: config.spreadsheet_url,
      rows_written: fullRows.length
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});