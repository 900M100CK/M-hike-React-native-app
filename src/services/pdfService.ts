/**
 * PDF Export & Sharing service.
 *
 * Uses expo-print to generate a styled PDF report and expo-sharing to share
 * the resulting PDF file.
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { Hike, Observation } from '../types';
import { formatMinutes } from '../utils/durationCalculator';

export const generateAndShareHikePdf = async (
  hike: Hike,
  observations: Observation[]
): Promise<void> => {
  const html = buildPdfHtml(hike, observations);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Share Hike Report',
  });
};

const buildPdfHtml = (hike: Hike, obs: Observation[]): string => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 40px; color: #1C1B1F; }
    .header { background: #386A1F; color: #FFFFFF; padding: 24px; border-radius: 8px; margin-bottom: 24px; }
    .header h1 { margin: 0; font-size: 28px; }
    .header p { margin: 4px 0 0 0; opacity: 0.9; font-size: 14px; }
    h2 { color: #386A1F; margin-top: 24px; margin-bottom: 8px; border-bottom: 2px solid #B7F397; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; margin-bottom: 24px; }
    td { padding: 10px 12px; border-bottom: 1px solid #E1E4D5; font-size: 14px; }
    td.label { font-weight: 600; color: #55624C; width: 35%; }
    .desc { background: #FDFDF5; border-left: 4px solid #386A1F; padding: 12px; margin: 16px 0; border-radius: 4px; }
    .obs-card { background: #F4F6EC; padding: 12px 16px; border-radius: 6px; margin-bottom: 12px; border: 1px solid #E1E4D5; }
    .obs-header { display: flex; justify-content: space-between; font-weight: 600; color: #1C1B1F; margin-bottom: 4px; }
    .obs-meta { font-size: 12px; color: #55624C; margin-top: 6px; }
    .badge { display: inline-block; background: #D9E8CB; color: #042100; padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-right: 6px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>M-Hike Report</h1>
    <p>Generated on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
  </div>

  <h2>${escapeHtml(hike.name)}</h2>
  <table>
    <tr><td class="label">Location</td><td>${escapeHtml(hike.location)}</td></tr>
    <tr><td class="label">Date</td><td>${hike.date}</td></tr>
    <tr><td class="label">Length</td><td>${hike.lengthKm} km</td></tr>
    <tr><td class="label">Difficulty</td><td>${hike.difficulty}</td></tr>
    <tr><td class="label">Parking Available</td><td>${hike.parkingAvailable ? 'Yes' : 'No'}</td></tr>
    <tr><td class="label">Estimated Duration</td><td>${formatMinutes(hike.estimatedDurationMin)}</td></tr>
    <tr><td class="label">Actual Duration</td><td>${hike.actualDurationMin > 0 ? formatMinutes(hike.actualDurationMin) : 'N/A'}</td></tr>
    <tr><td class="label">Weather Condition</td><td>${hike.weatherCondition ?? 'Not recorded'}</td></tr>
    <tr><td class="label">Trail Rating</td><td>${hike.trailRating ? hike.trailRating + ' / 5 stars' : 'Not rated'}</td></tr>
    <tr><td class="label">GPS Coordinates</td><td>${hike.latitude ? `${hike.latitude.toFixed(6)}, ${hike.longitude?.toFixed(6)}` : 'Not recorded'}</td></tr>
    ${hike.customField1 ? `<tr><td class="label">Custom Field 1</td><td>${escapeHtml(hike.customField1)}</td></tr>` : ''}
    ${hike.customField2 ? `<tr><td class="label">Custom Field 2</td><td>${escapeHtml(hike.customField2)}</td></tr>` : ''}
  </table>

  ${hike.description ? `
    <h2>Description</h2>
    <div class="desc">${escapeHtml(hike.description)}</div>
  ` : ''}

  ${hike.weatherNotes ? `
    <h2>Weather Notes</h2>
    <div class="desc">${escapeHtml(hike.weatherNotes)}</div>
  ` : ''}

  ${hike.trailNotes ? `
    <h2>Trail Notes</h2>
    <div class="desc">${escapeHtml(hike.trailNotes)}</div>
  ` : ''}

  <h2>Observations (${obs.length})</h2>
  ${obs.length === 0 ? '<p style="color:#73796D;">No observations recorded for this hike.</p>' : ''}
  ${obs.map(o => `
    <div class="obs-card">
      <div class="obs-header">
        <span>${escapeHtml(o.title)}</span>
        <span style="color:#55624C;">${o.obsTime}</span>
      </div>
      ${o.comment ? `<p style="margin:4px 0 8px 0;font-size:14px;">${escapeHtml(o.comment)}</p>` : ''}
      <div class="obs-meta">
        ${o.stepCount != null ? `<span class="badge">👣 ${o.stepCount} steps</span>` : ''}
        ${o.temperatureCelsius != null ? `<span class="badge">🌡️ ${o.temperatureCelsius}°C</span>` : ''}
      </div>
    </div>
  `).join('')}
</body>
</html>
`;

const escapeHtml = (str: string): string => {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};
