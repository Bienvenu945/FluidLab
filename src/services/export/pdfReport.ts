import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { HardyCrossSolveOutput, MeshedNetworkSpec } from '../../physics/calculations/hardyCross';
import { formatScientific } from '../../physics/units/units';
import { FluidLabSettings, TpReportRecord } from '../storage/localStore';

/**
 * Normalizes technical Unicode characters that are absent from standard PDF WinAnsi/Helvetica fonts
 * while preserving French diacritics (é, è, ê, à, â, ç, ù, î, ô, °, ±, ², ³).
 */
export function toPdfSafeText(input: string): string {
  return input
    .replace(/[\u00A0\u202F]/g, ' ')
    .replace(/[’‘]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[—–]/g, '-')
    .replace(/…/g, '...')
    .replace(/→/g, '->')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/≈/g, '~')
    .replace(/Δ/g, 'Delta ')
    .replace(/η/g, 'eta')
    .replace(/ρ/g, 'rho')
    .replace(/μ/g, 'mu')
    .replace(/ν/g, 'nu')
    .replace(/ε/g, 'epsilon')
    .replace(/β/g, 'beta')
    .replace(/τ/g, 'tau');
}

export function exportReportToPdf(
  report: TpReportRecord,
  settings: FluidLabSettings,
  chartImageDataUrl?: string | null
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  let cursorY = 18;

  const fmt = (val: number) =>
    toPdfSafeText(formatScientific(val, settings.decimals, settings.useFrenchComma));

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - 18) {
      doc.addPage();
      cursorY = 18;
    }
  };

  const addSection = (heading: string, body: string) => {
    const cleanBody = toPdfSafeText(body.trim() || 'Non renseigné.');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    const lines = doc.splitTextToSize(cleanBody, contentWidth) as string[];
    const needed = 8 + lines.length * 4.5 + 4;
    ensureSpace(Math.min(needed, 45));

    doc.setTextColor(15, 23, 42);
    doc.text(toPdfSafeText(heading), marginX, cursorY);
    cursorY += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    for (const line of lines) {
      ensureSpace(6);
      doc.text(line, marginX, cursorY);
      cursorY += 4.5;
    }
    cursorY += 3.5;
  };

  const embedChartImage = (caption: string) => {
    if (!chartImageDataUrl || !chartImageDataUrl.startsWith('data:image/')) return;
    try {
      const props = doc.getImageProperties(chartImageDataUrl);
      const imgW = contentWidth;
      const rawH = props.width > 0 ? (props.height / props.width) * imgW : 75;
      const imgH = Math.min(95, Math.max(40, rawH));
      ensureSpace(imgH + 14);
      doc.setDrawColor(226, 232, 240);
      doc.rect(marginX, cursorY, imgW, imgH);
      doc.addImage(chartImageDataUrl, 'PNG', marginX + 0.5, cursorY + 0.5, imgW - 1, imgH - 1);
      cursorY += imgH + 4;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(toPdfSafeText(caption), marginX, cursorY);
      cursorY += 6;
    } catch {
      // Ignore malformed image captures without blocking PDF export
    }
  };

  // Top Header Band with Optional Custom User Logo
  const branding = settings.pdfBranding;
  const hasLogo = Boolean(branding?.logoDataUrl);
  let headerTextX = marginX;
  let headerTextW = contentWidth;
  let headerBottomY = cursorY;

  if (hasLogo && branding?.logoDataUrl) {
    try {
      const imgProps = doc.getImageProperties(branding.logoDataUrl);
      const maxLogoH = 14;
      const maxLogoW = 36;
      const ratio = imgProps.width > 0 && imgProps.height > 0 ? imgProps.width / imgProps.height : 2.2;
      let logoW = maxLogoH * ratio;
      let logoH = maxLogoH;
      if (logoW > maxLogoW) {
        logoW = maxLogoW;
        logoH = logoW / ratio;
      }
      const imgFormat = branding.logoDataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      const logoX = branding.logoPosition === 'right' ? pageWidth - marginX - logoW : marginX;
      doc.addImage(branding.logoDataUrl, imgFormat, logoX, cursorY - 3, logoW, logoH);
      headerTextW = contentWidth - logoW - 6;
      if (branding.logoPosition !== 'right') {
        headerTextX = marginX + logoW + 6;
      }
      headerBottomY = Math.max(headerBottomY, cursorY - 3 + logoH + 2);
    } catch {
      // Ignore invalid logo buffer without breaking PDF generation
    }
  }

  doc.setFillColor(2, 132, 199);
  doc.rect(marginX, cursorY - 5, contentWidth, 1.4, 'F');
  cursorY += 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(2, 132, 199);
  const orgLabel = branding?.organizationName?.trim()
    ? `${branding.organizationName.trim()}  |  FLUIDLAB`
    : "FLUIDLAB  |  RAPPORT TECHNIQUE D'INGENIERIE HYDRAULIQUE";
  doc.text(toPdfSafeText(orgLabel), headerTextX, cursorY);
  cursorY += 5;

  if (branding?.subtitle?.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(toPdfSafeText(branding.subtitle.trim()), headerTextX, cursorY);
    cursorY += 4.5;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(toPdfSafeText(report.title || 'Rapport technique'), headerTextW) as string[];
  for (const line of titleLines) {
    doc.text(line, headerTextX, cursorY);
    cursorY += 6;
  }
  cursorY = Math.max(cursorY, headerBottomY);

  // Metadata row
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const metaLine = toPdfSafeText(
    `Auteur : ${report.author || 'Non précisé'}   |   Date : ${report.date}   |   Fluide : ${report.fluidName}`
  );
  const metaLines = doc.splitTextToSize(metaLine, contentWidth) as string[];
  for (const line of metaLines) {
    doc.text(line, marginX, cursorY);
    cursorY += 4.5;
  }
  cursorY += 3;

  doc.setDrawColor(226, 232, 240);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 7;

  // Sections 1-3
  addSection('1. Objectif et contexte de l\'étude', report.objective);
  addSection('2. Provenance des données et protocole', report.protocol);
  addSection(
    '3. Hypothèses et méthode de calcul',
    `${report.hypotheses}${report.methodDescription ? `\nMéthode : ${report.methodDescription}` : ''}`
  );

  // Section 4: Structured data & calculation tables
  if (report.experimentType === 'pump' && report.pumpSnapshot) {
    const p = report.pumpSnapshot;
    ensureSpace(32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      toPdfSafeText(`4. Synthèse hydraulique et courbes caractéristiques - ${p.pumpName}`),
      marginX,
      cursorY
    );
    cursorY += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(
      toPdfSafeText(
        `Source : ${p.provenanceLabel} | Constructeur : ${p.manufacturer} (${p.modelRef}) | N = ${p.ratedSpeedRpm ?? 'N/C'} tr/min`
      ),
      marginX,
      cursorY
    );
    cursorY += 5;

    if (p.operatingPoint) {
      const op = p.operatingPoint;
      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        theme: 'grid',
        styles: { fontSize: 8.5, cellPadding: 2.5 },
        headStyles: { fillColor: [2, 132, 199], textColor: 255, fontStyle: 'bold' },
        head: [['Débit Q_f', 'Hauteur H_f (m)', 'Rendement (%)', 'Puissance (kW)', 'Marge NPSHa - NPSHr (m)']],
        body: [
          [
            toPdfSafeText(`${fmt(op.qDisplay)} ${p.qUnit}`),
            fmt(op.hM),
            op.etaPercent !== null ? fmt(op.etaPercent) : 'N/C',
            op.pAbsKw !== null ? fmt(op.pAbsKw) : 'N/C',
            op.cavitationMarginM !== null ? fmt(op.cavitationMarginM) : 'Non évaluée',
          ],
        ],
      });
      const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      cursorY = (lastTable?.finalY ?? cursorY + 18) + 6;
    } else {
      doc.setTextColor(180, 83, 9);
      doc.text(
        toPdfSafeText('Aucune intersection trouvée entre la courbe de pompe et la courbe du réseau.'),
        marginX,
        cursorY
      );
      cursorY += 6;
    }

    if (p.curveRows.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        theme: 'striped',
        styles: { fontSize: 8.5, cellPadding: 2.2 },
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' },
        head: [
          [
            toPdfSafeText(`Q (${p.qUnit})`),
            'H pompe (m)',
            toPdfSafeText('H réseau (m)'),
            'P abs (kW)',
            'eta (%)',
            'NPSHr (m)',
          ],
        ],
        body: p.curveRows.map((r) => [
          fmt(r.q),
          fmt(r.hM),
          fmt(r.hNetM),
          r.pAbsKw !== null ? fmt(r.pAbsKw) : '-',
          r.etaPercent !== null ? fmt(r.etaPercent) : '-',
          r.npshrM !== null ? fmt(r.npshrM) : '-',
        ]),
      });
      const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      cursorY = (lastTable?.finalY ?? cursorY + 25) + 7;
    }
    embedChartImage('Figure 1 : Courbes caractéristiques H(Q) et H_réseau(Q) — Apache ECharts');
  } else {
    ensureSpace(26);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      toPdfSafeText('4. Tableau comparatif : Mesures expérimentales vs Modèle théorique SI'),
      marginX,
      cursorY
    );
    cursorY += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      toPdfSafeText(
        `Paramètres fixes : rho = ${report.fixedParams.density} kg/m3, mu = ${report.fixedParams.viscosity} Pa.s, D1 = ${report.fixedParams.diameterMm} mm, L = ${report.fixedParams.lengthM} m, g = ${settings.gravity} m/s2`
      ),
      marginX,
      cursorY
    );
    cursorY += 5;

    if (report.trials.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        theme: 'striped',
        styles: { fontSize: 8.5, cellPadding: 2.3 },
        headStyles: { fillColor: [2, 132, 199], textColor: 255, fontStyle: 'bold' },
        head: [
          [
            toPdfSafeText(`Paramètre (${report.parameterUnit})`),
            toPdfSafeText(`Mesure ± Incert. (${report.measuredUnit})`),
            toPdfSafeText(`Théorie SI (${report.measuredUnit})`),
            'Écart relatif (%)',
          ],
        ],
        body: report.trials.map((row) => [
          fmt(row.parameterValue),
          `${fmt(row.measuredValue)} ± ${fmt(row.uncertaintyValue)}`,
          fmt(row.theoreticalValue),
          `${row.relativeErrorPercent >= 0 ? '+' : ''}${fmt(row.relativeErrorPercent)} %`,
        ]),
      });
      const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      cursorY = (lastTable?.finalY ?? cursorY + 25) + 7;
    } else {
      doc.setFontSize(9);
      doc.text('Aucune ligne de mesure enregistrée dans ce rapport.', marginX, cursorY);
      cursorY += 7;
    }
    embedChartImage(
      'Figure 1 : Comparaison entre modèle théorique SI et mesures expérimentales — Apache ECharts'
    );
  }

  // Section 5: Limits & comments
  const section5Body = [
    report.limitsAndWarnings ? `Limites / Avertissements : ${report.limitsAndWarnings}` : '',
    report.comments ? `Analyse / Conclusion : ${report.comments}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
  addSection('5. Interprétation physique, limites et commentaires', section5Body);

  // Section 6: Bibliography
  if (report.bibliographyRefs && report.bibliographyRefs.length > 0) {
    addSection(
      '6. Références bibliographiques et normatives',
      report.bibliographyRefs.map((ref, idx) => `${idx + 1}. ${ref}`).join('\n')
    );
  }

  // Page numbering footers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      toPdfSafeText(`FLUIDLAB (calcul & PDF hors ligne)  -  Page ${i} / ${totalPages}`),
      marginX,
      pageHeight - 10
    );
  }

  const safeBaseName =
    report.title.replace(/[^a-z0-9_-]/gi, '_').slice(0, 60).toLowerCase() || 'rapport_fluidlab';
  const fileName = `${safeBaseName}.pdf`;
  doc.save(fileName);
  return fileName;
}

export function exportNetworkReportToPdf(
  network: MeshedNetworkSpec,
  solved: HardyCrossSolveOutput,
  settings: FluidLabSettings
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  let cursorY = 18;

  const fmt = (val: number, d: number = settings.decimals) =>
    toPdfSafeText(formatScientific(val, d, settings.useFrenchComma));

  const branding = settings.pdfBranding;
  let textX = marginX;
  let textW = contentWidth;
  let bottomY = cursorY;

  if (branding?.logoDataUrl) {
    try {
      const imgProps = doc.getImageProperties(branding.logoDataUrl);
      const ratio = imgProps.width > 0 && imgProps.height > 0 ? imgProps.width / imgProps.height : 2.2;
      let logoW = Math.min(34, 13 * ratio);
      let logoH = logoW / ratio;
      if (logoH > 13) {
        logoH = 13;
        logoW = logoH * ratio;
      }
      const imgFormat = branding.logoDataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      const logoX = branding.logoPosition === 'right' ? pageWidth - marginX - logoW : marginX;
      doc.addImage(branding.logoDataUrl, imgFormat, logoX, cursorY - 3, logoW, logoH);
      textW = contentWidth - logoW - 6;
      if (branding.logoPosition !== 'right') textX = marginX + logoW + 6;
      bottomY = Math.max(bottomY, cursorY - 3 + logoH + 2);
    } catch {
      // Ignore malformed image
    }
  }

  doc.setFillColor(2, 132, 199);
  doc.rect(marginX, cursorY - 5, contentWidth, 1.4, 'F');
  cursorY += 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(2, 132, 199);
  doc.text(
    toPdfSafeText(
      branding?.organizationName?.trim()
        ? `${branding.organizationName.trim()}  |  SOLVEUR HARDY-CROSS FLUIDLAB`
        : 'FLUIDLAB  |  NOTE DE CALCUL RESEAU MAILLE (HARDY-CROSS)'
    ),
    textX,
    cursorY
  );
  cursorY += 5.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(toPdfSafeText(network.name), textW) as string[];
  for (const line of titleLines) {
    doc.text(line, textX, cursorY);
    cursorY += 6;
  }
  cursorY = Math.max(cursorY, bottomY) + 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    toPdfSafeText(
      `Fluide : ${network.fluidName} (rho = ${network.fluidDensityKgM3} kg/m3)  |  Convergence : ${solved.iterations} iterations (residu boucle = ${fmt(solved.maxLoopResidualM, 4)} m)`
    ),
    marginX,
    cursorY
  );
  cursorY += 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Equilibrage des conduites (Darcy-Weisbach / Colebrook-White)', marginX, cursorY);
  cursorY += 4;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    theme: 'striped',
    styles: { fontSize: 8.2, cellPadding: 2.2 },
    headStyles: { fillColor: [2, 132, 199], textColor: 255, fontStyle: 'bold' },
    head: [['Conduite', 'Noeuds', 'Debit Q (L/s)', 'Vitesse (m/s)', 'Reynolds', 'f', 'Perte dH (m)']],
    body: solved.pipes.map((p) => [
      p.id,
      `${p.fromNodeId} -> ${p.toNodeId}`,
      fmt(p.flowLs, 2),
      fmt(p.velocityMs, 2),
      fmt(p.reynolds, 0),
      fmt(p.frictionFactor, 4),
      fmt(p.headLossM, 3),
    ]),
  });

  const afterPipes = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? cursorY + 30;
  cursorY = afterPipes + 8;
  if (cursorY > pageHeight - 50) {
    doc.addPage();
    cursorY = 18;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Charges piezometriques et pressions nodales', marginX, cursorY);
  cursorY += 4;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: { fontSize: 8.2, cellPadding: 2.2 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' },
    head: [['Noeud', 'Cote z (m)', 'Demande (L/s)', 'Charge H (m)', 'Pression (mCE)', 'Pression (kPa)']],
    body: solved.nodes.map((n) => [
      toPdfSafeText(`${n.id} (${n.label})`),
      fmt(n.elevationM, 2),
      fmt(n.demandLs, 2),
      fmt(n.headM, 2),
      fmt(n.pressureHeadM, 2),
      fmt(n.pressureKpa, 1),
    ]),
  });

  const safeBase =
    network.name.replace(/[^a-z0-9_-]/gi, '_').slice(0, 50).toLowerCase() || 'reseau_hardy_cross';
  const fileName = `${safeBase}.pdf`;
  doc.save(fileName);
  return fileName;
}
