import { jsPDF } from 'jspdf';
import fluidLabWordmarkSvg from '../../assets/brand/fluidlab-wordmark.svg?raw';
import autoTable from 'jspdf-autotable';
import { stripMathDelimiters } from '../../components/scientific/MathFormula';
import { HardyCrossSolveOutput, MeshedNetworkSpec } from '../../physics/calculations/hardyCross';
import { formatScientific } from '../../physics/units/units';
import { FluidLabSettings, TpReportRecord } from '../storage/localStore';

const REPORT_FONT = 'courier';

/**
 * Normalizes technical Unicode characters that are absent from standard PDF WinAnsi/Courier fonts
 * while preserving French diacritics (é, è, ê, à, â, ç, ù, î, ô, °, ±, ², ³).
 */
export function toPdfSafeText(input: string): string {
  return stripMathDelimiters(input)
    .replace(/[\u00A0\u202F]/g, ' ')
    .replace(/[’‘]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[—–]/g, '-')
    .replace(/…/g, '...')
    .replace(/→/g, '->')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/≈/g, '~')
    .replace(/×/g, 'x')
    .replace(/·/g, '.')
    .replace(/ΔḢ/g, 'Delta H_dot')
    .replace(/Δ/g, 'Delta ')
    .replace(/Q̇/g, 'Q_dot')
    .replace(/ṁ/g, 'm_dot')
    .replace(/η/g, 'eta')
    .replace(/ρ/g, 'rho')
    .replace(/μ/g, 'mu')
    .replace(/ν/g, 'nu')
    .replace(/ε/g, 'epsilon')
    .replace(/β/g, 'beta')
    .replace(/γ/g, 'gamma')
    .replace(/θ/g, 'theta')
    .replace(/σ/g, 'sigma')
    .replace(/τ/g, 'tau')
    .replace(/ω/g, 'omega')
    .replace(/λ/g, 'lambda')
    .replace(/[φϕ]/g, 'phi')
    .replace(/₀/g, '0')
    .replace(/₁/g, '1')
    .replace(/₂/g, '2')
    .replace(/₃/g, '3')
    .replace(/ₙ/g, 'n')
    .replace(/✓/g, '[OK]')
    .replace(/✕/g, '[KO]');
}

function buildReferenceCode(report: TpReportRecord): string {
  const prefix =
    report.experimentType === 'pump'
      ? 'PMP'
      : report.experimentType === 'turbine'
        ? 'TRB'
        : report.experimentType === 'compressor'
          ? 'CMP'
          : report.experimentType === 'venturi'
            ? 'VNT'
            : report.experimentType === 'hydrostatics'
              ? 'HYD'
              : 'PDC';
  const datePart = (report.date || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
  const idTail = (report.id || '001').slice(-4).toUpperCase().replace(/[^A-Z0-9]/g, '0');
  return `FLD-${prefix}-${datePart}-${idTail}`;
}

function drawFluidLabWatermark(doc: jsPDF): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const watermarkSvg = fluidLabWordmarkSvg.replace(/#1045ad/gi, '#E6EDF9');
  const width = Math.min(142, pageWidth - 48);
  const height = width / (1438 / 563);
  const x = (pageWidth - width) / 2;
  const y = (pageHeight - height) / 2;
  try {
    // jsPDF's SVG plugin rasterizes the original vector mark for crisp PDF output.
    doc.addSvgAsImage(watermarkSvg, x, y, width, height, 'fluidlab-report-watermark');
  } catch {
    // Keep report generation available if a browser lacks the optional SVG rasterizer.
  }
}

function drawEngineeringPageChrome(
  doc: jsPDF,
  refCode: string,
  pageIndex: number,
  totalPages: number
): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const frameMargin = 10;

  // Fine engineering sheet perimeter frame
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.25);
  doc.rect(
    frameMargin,
    frameMargin,
    pageWidth - frameMargin * 2,
    pageHeight - frameMargin * 2
  );

  // Subtle corner ticks (drafting folio style)
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.45);
  doc.line(frameMargin, frameMargin, frameMargin + 4, frameMargin);
  doc.line(frameMargin, frameMargin, frameMargin, frameMargin + 4);
  doc.line(pageWidth - frameMargin - 4, frameMargin, pageWidth - frameMargin, frameMargin);
  doc.line(pageWidth - frameMargin, frameMargin, pageWidth - frameMargin, frameMargin + 4);

  // Running folio footer with reference & page counter
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.line(frameMargin + 4, pageHeight - 15, pageWidth - frameMargin - 4, pageHeight - 15);

  doc.setFont(REPORT_FONT, 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    toPdfSafeText(`REF. ${refCode}  -  NOTE DE CALCUL & COMPTE RENDU HORS LIGNE  -  FLUIDLAB`),
    frameMargin + 5,
    pageHeight - 11.5
  );
  doc.setFont(REPORT_FONT, 'bold');
  doc.text(`PAGE ${pageIndex} / ${totalPages}`, pageWidth - frameMargin - 5, pageHeight - 11.5, {
    align: 'right',
  });
}

function drawSectionBanner(
  doc: jsPDF,
  marginX: number,
  contentWidth: number,
  cursorY: number,
  title: string
): number {
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.3);
  doc.rect(marginX, cursorY - 4.2, contentWidth, 6.2, 'FD');

  doc.setFont(REPORT_FONT, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(toPdfSafeText(title.toUpperCase()), marginX + 2.5, cursorY);
  return cursorY + 6.5;
}

export function buildReportPdfDocument(
  report: TpReportRecord,
  settings: FluidLabSettings,
  chartImageDataUrl?: string | null
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const refCode = buildReferenceCode(report);
  let cursorY = 17;

  const fmt = (val: number) =>
    toPdfSafeText(formatScientific(val, settings.decimals, settings.useFrenchComma));

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - 21) {
      doc.addPage();
      cursorY = 18;
    }
  };

  const addSection = (heading: string, body: string) => {
    const cleanBody = toPdfSafeText(body.trim() || 'Non renseigné.');
    doc.setFont(REPORT_FONT, 'normal');
    doc.setFontSize(8.8);
    const lines = doc.splitTextToSize(cleanBody, contentWidth - 2) as string[];
    ensureSpace(Math.min(18 + lines.length * 4.2, 48));

    cursorY = drawSectionBanner(doc, marginX, contentWidth, cursorY, heading);

    doc.setFont(REPORT_FONT, 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(30, 41, 59);
    for (const line of lines) {
      ensureSpace(6);
      doc.text(line, marginX + 1, cursorY);
      cursorY += 4.2;
    }
    cursorY += 4;
  };

  const embedFramedImage = (
    dataUrl: string | null | undefined,
    caption: string,
    x: number,
    y: number,
    boxW: number,
    maxH: number
  ): number => {
    if (!dataUrl || !dataUrl.startsWith('data:image/')) return 0;
    try {
      const props = doc.getImageProperties(dataUrl);
      const ratio = props.width > 0 && props.height > 0 ? props.height / props.width : 0.6;
      const imgH = Math.min(maxH, Math.max(32, boxW * ratio));
      const imgFormat = dataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';

      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.35);
      doc.rect(x, y, boxW, imgH);
      doc.addImage(dataUrl, imgFormat, x + 0.6, y + 0.6, boxW - 1.2, imgH - 1.2);

      doc.setFont(REPORT_FONT, 'italic');
      doc.setFontSize(7.6);
      doc.setTextColor(71, 85, 105);
      const capLines = doc.splitTextToSize(toPdfSafeText(caption), boxW) as string[];
      capLines.slice(0, 2).forEach((l, idx) => {
        doc.text(l, x, y + imgH + 3.8 + idx * 3.4);
      });
      return imgH + 4 + Math.min(2, capLines.length) * 3.4;
    } catch {
      return 0;
    }
  };

  // ===========================================================================
  // ENGINEERING CARTOUCHE HEADER (Courier typewriter / technical lab aesthetic)
  // ===========================================================================
  const branding = settings.pdfBranding;
  const hasLogo = Boolean(branding?.logoDataUrl);
  const cartoucheTop = cursorY - 3;

  // Double dark slate rules above cartouche
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.8);
  doc.line(marginX, cartoucheTop, pageWidth - marginX, cartoucheTop);
  doc.setLineWidth(0.25);
  doc.line(marginX, cartoucheTop + 1.2, pageWidth - marginX, cartoucheTop + 1.2);

  cursorY = cartoucheTop + 6;
  let headerTextX = marginX + 2;
  let headerTextW = contentWidth - 4;
  let logoBottomY = cursorY;

  if (hasLogo && branding?.logoDataUrl) {
    try {
      const imgProps = doc.getImageProperties(branding.logoDataUrl);
      const maxLogoH = 14;
      const maxLogoW = 34;
      const ratio =
        imgProps.width > 0 && imgProps.height > 0 ? imgProps.width / imgProps.height : 2.2;
      let logoW = maxLogoH * ratio;
      let logoH = maxLogoH;
      if (logoW > maxLogoW) {
        logoW = maxLogoW;
        logoH = logoW / ratio;
      }
      const imgFormat = branding.logoDataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      const logoX =
        branding.logoPosition === 'right' ? pageWidth - marginX - logoW - 2 : marginX + 2;
      doc.addImage(branding.logoDataUrl, imgFormat, logoX, cursorY - 2, logoW, logoH);
      headerTextW = contentWidth - logoW - 10;
      if (branding.logoPosition !== 'right') {
        headerTextX = marginX + logoW + 7;
      }
      logoBottomY = Math.max(logoBottomY, cursorY - 2 + logoH + 2);
    } catch {
      // Ignore invalid logo buffer
    }
  }

  doc.setFont(REPORT_FONT, 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(16, 69, 173);
  const orgLabel = branding?.organizationName?.trim()
    ? `${branding.organizationName.trim()}  //  FLUIDLAB`
    : 'FLUIDLAB  //  LABORATOIRE DE MECANIQUE DES FLUIDES & TURBOMACHINES';
  doc.text(toPdfSafeText(orgLabel), headerTextX, cursorY);
  cursorY += 4.3;

  if (branding?.subtitle?.trim()) {
    doc.setFont(REPORT_FONT, 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(toPdfSafeText(branding.subtitle.trim()), headerTextX, cursorY);
    cursorY += 4;
  }

  doc.setFont(REPORT_FONT, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(
    toPdfSafeText(report.title || 'Rapport technique'),
    headerTextW
  ) as string[];
  for (const line of titleLines) {
    doc.text(line, headerTextX, cursorY);
    cursorY += 5.3;
  }

  cursorY = Math.max(cursorY + 1, logoBottomY + 1);

  // Technical Dossier Cartouche Table (2x2 clean grid)
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: {
      font: REPORT_FONT,
      fontSize: 8,
      cellPadding: 2,
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
      textColor: [15, 23, 42],
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 32, fillColor: [248, 250, 252] },
      1: { cellWidth: contentWidth / 2 - 32 },
      2: { fontStyle: 'bold', cellWidth: 28, fillColor: [248, 250, 252] },
      3: { cellWidth: contentWidth / 2 - 28 },
    },
    body: [
      [
        'REFERENCE :',
        refCode,
        'DATE :',
        toPdfSafeText(report.date || new Date().toISOString().slice(0, 10)),
      ],
      [
        'REDACTEUR :',
        toPdfSafeText(report.author || 'Ingenieur FLUIDLAB'),
        'FLUIDE :',
        toPdfSafeText(report.fluidName || 'Eau pure'),
      ],
    ],
  });
  const afterCartouche = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  cursorY = (afterCartouche?.finalY ?? cursorY + 16) + 7;

  // ===========================================================================
  // SECTIONS 1 - 3 : OBJECTIF, PROTOCOLE, HYPOTHESES
  // ===========================================================================
  addSection("1. Objectif et contexte de l'etude", report.objective);
  addSection('2. Provenance des donnees et protocole', report.protocol);
  addSection(
    '3. Hypotheses et methode de calcul',
    `${report.hypotheses}${report.methodDescription ? `\nMethode : ${report.methodDescription}` : ''}`
  );

  // ===========================================================================
  // SECTION 4 : RESULTATS / COURBES / TABLEAUX
  // ===========================================================================
  if (report.experimentType === 'pump' && report.pumpSnapshot) {
    const p = report.pumpSnapshot;
    ensureSpace(36);
    cursorY = drawSectionBanner(
      doc,
      marginX,
      contentWidth,
      cursorY,
      `4. Synthese hydraulique et courbes - ${p.pumpName}`
    );

    doc.setFont(REPORT_FONT, 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(51, 65, 85);
    doc.text(
      toPdfSafeText(
        `Source : ${p.provenanceLabel} ; Constructeur : ${p.manufacturer} (${p.modelRef}) ; N = ${p.ratedSpeedRpm ?? 'N/C'} tr/min`
      ),
      marginX + 1,
      cursorY
    );
    cursorY += 5;

    if (p.operatingPoint) {
      const op = p.operatingPoint;
      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        theme: 'grid',
        styles: { font: REPORT_FONT, fontSize: 8, cellPadding: 2.3, lineColor: [30, 41, 59] },
        headStyles: {
          font: REPORT_FONT,
          fontStyle: 'bold',
          fillColor: [15, 23, 42],
          textColor: 255,
        },
        head: [
          [
            'Debit Q_f',
            'Hauteur H_f (m)',
            'Rendement (%)',
            'Puissance (kW)',
            'Marge NPSHa-NPSHr (m)',
          ],
        ],
        body: [
          [
            toPdfSafeText(`${fmt(op.qDisplay)} ${p.qUnit}`),
            fmt(op.hM),
            op.etaPercent !== null ? fmt(op.etaPercent) : 'N/C',
            op.pAbsKw !== null ? fmt(op.pAbsKw) : 'N/C',
            op.cavitationMarginM !== null ? fmt(op.cavitationMarginM) : 'Non evaluee',
          ],
        ],
      });
      const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      cursorY = (lastTable?.finalY ?? cursorY + 18) + 6;
    }

    if (p.curveRows.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        theme: 'striped',
        styles: { font: REPORT_FONT, fontSize: 8, cellPadding: 2 },
        headStyles: {
          font: REPORT_FONT,
          fontStyle: 'bold',
          fillColor: [2, 132, 199],
          textColor: 255,
        },
        columnStyles: {
          0: { halign: 'right' },
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right' },
          5: { halign: 'right' },
        },
        head: [
          [
            toPdfSafeText(`Q (${p.qUnit})`),
            'H pompe (m)',
            'H reseau (m)',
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
      cursorY = (lastTable?.finalY ?? cursorY + 25) + 6;
    }

    if (chartImageDataUrl && chartImageDataUrl.startsWith('data:image/')) {
      ensureSpace(88);
      const hUsed = embedFramedImage(
        chartImageDataUrl,
        'Fig. 1 : Courbes caracteristiques H(Q) et H_reseau(Q) - Rendu vectoriel ECharts',
        marginX,
        cursorY,
        contentWidth,
        82
      );
      cursorY += hUsed + 4;
    }
  } else if (
    (report.experimentType === 'turbine' || report.experimentType === 'compressor') &&
    report.machineSnapshot
  ) {
    const m = report.machineSnapshot;
    ensureSpace(34);
    cursorY = drawSectionBanner(
      doc,
      marginX,
      contentWidth,
      cursorY,
      `4. Bilan energetique machine - ${m.machineLabelFr}`
    );

    if (m.telemetrySummary) {
      doc.setFont(REPORT_FONT, 'normal');
      doc.setFontSize(8.4);
      doc.setTextColor(51, 65, 85);
      const tLines = doc.splitTextToSize(
        toPdfSafeText(`Point de regime : ${m.telemetrySummary}`),
        contentWidth
      ) as string[];
      for (const l of tLines) {
        doc.text(l, marginX + 1, cursorY);
        cursorY += 4.2;
      }
      cursorY += 2;
    }

    if (m.keyMetrics && m.keyMetrics.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        theme: 'grid',
        styles: { font: REPORT_FONT, fontSize: 8.2, cellPadding: 2.2, lineColor: [30, 41, 59] },
        headStyles: {
          font: REPORT_FONT,
          fontStyle: 'bold',
          fillColor: [15, 23, 42],
          textColor: 255,
        },
        columnStyles: {
          0: { fontStyle: 'bold' },
          1: { halign: 'right' },
        },
        head: [['Grandeur physique', 'Valeur calculee (SI / Usual)']],
        body: m.keyMetrics.map((km) => [toPdfSafeText(km.label), toPdfSafeText(km.value)]),
      });
      const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      cursorY = (lastTable?.finalY ?? cursorY + 20) + 6;
    }

    if (chartImageDataUrl && chartImageDataUrl.startsWith('data:image/')) {
      ensureSpace(88);
      const hUsed = embedFramedImage(
        chartImageDataUrl,
        'Fig. 1 : Diagramme caracteristique de la turbomachine - Apache ECharts',
        marginX,
        cursorY,
        contentWidth,
        82
      );
      cursorY += hUsed + 4;
    }
  } else {
    ensureSpace(30);
    cursorY = drawSectionBanner(
      doc,
      marginX,
      contentWidth,
      cursorY,
      '4. Tableau comparatif : Mesures experimentales vs Modele theorique SI'
    );

    doc.setFont(REPORT_FONT, 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    doc.text(
      toPdfSafeText(
        `Parametres : rho=${report.fixedParams.density} kg/m3 ; mu=${report.fixedParams.viscosity} Pa.s ; D1=${report.fixedParams.diameterMm} mm ; L=${report.fixedParams.lengthM} m ; g=${settings.gravity} m/s2`
      ),
      marginX + 1,
      cursorY
    );
    cursorY += 5;

    if (report.trials.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        theme: 'striped',
        styles: { font: REPORT_FONT, fontSize: 8.2, cellPadding: 2.2 },
        headStyles: {
          font: REPORT_FONT,
          fontStyle: 'bold',
          fillColor: [2, 132, 199],
          textColor: 255,
        },
        columnStyles: {
          0: { halign: 'right' },
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
        },
        head: [
          [
            toPdfSafeText(`Parametre (${report.parameterUnit})`),
            toPdfSafeText(`Mesure +/- Incert. (${report.measuredUnit})`),
            toPdfSafeText(`Theorie SI (${report.measuredUnit})`),
            'Ecart relatif (%)',
          ],
        ],
        body: report.trials.map((row) => [
          fmt(row.parameterValue),
          `${fmt(row.measuredValue)} +/- ${fmt(row.uncertaintyValue)}`,
          fmt(row.theoreticalValue),
          `${row.relativeErrorPercent >= 0 ? '+' : ''}${fmt(row.relativeErrorPercent)} %`,
        ]),
      });
      const lastTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      cursorY = (lastTable?.finalY ?? cursorY + 25) + 6;
    } else {
      doc.setFont(REPORT_FONT, 'italic');
      doc.setFontSize(8.6);
      doc.text('Aucune ligne de mesure enregistree dans ce rapport.', marginX + 1, cursorY);
      cursorY += 7;
    }

    if (chartImageDataUrl && chartImageDataUrl.startsWith('data:image/')) {
      ensureSpace(88);
      const hUsed = embedFramedImage(
        chartImageDataUrl,
        'Fig. 1 : Comparaison modele theorique SI / mesures experimentales - ECharts',
        marginX,
        cursorY,
        contentWidth,
        82
      );
      cursorY += hUsed + 4;
    }
  }

  // ===========================================================================
  // SECTION 4B : DOSSIER 3D, VUE ECLATEE NUMEROTEE & NOMENCLATURE (BOM)
  // ===========================================================================
  if (report.machineSnapshot) {
    const snap = report.machineSnapshot;
    ensureSpace(45);
    cursorY = drawSectionBanner(
      doc,
      marginX,
      contentWidth,
      cursorY,
      `4B. Dossier CAO 3D, Vue eclatee et Nomenclature - ${snap.machineLabelFr}`
    );

    const hasAssembled = Boolean(
      snap.assembledImageDataUrl && snap.assembledImageDataUrl.startsWith('data:image/')
    );
    const hasExploded = Boolean(
      snap.explodedImageDataUrl && snap.explodedImageDataUrl.startsWith('data:image/')
    );

    if (hasAssembled && hasExploded) {
      ensureSpace(68);
      const gap = 5;
      const halfW = (contentWidth - gap) / 2;
      const h1 = embedFramedImage(
        snap.assembledImageDataUrl,
        'Fig. 2A : Vue 3D d ensemble (modele assemble)',
        marginX,
        cursorY,
        halfW,
        58
      );
      const h2 = embedFramedImage(
        snap.explodedImageDataUrl,
        'Fig. 2B : Vue eclatee 3D avec reperes numerotes (1..N)',
        marginX + halfW + gap,
        cursorY,
        halfW,
        58
      );
      cursorY += Math.max(h1, h2) + 5;
    } else if (hasAssembled || hasExploded) {
      ensureSpace(80);
      const targetUrl = hasExploded ? snap.explodedImageDataUrl : snap.assembledImageDataUrl;
      const caption = hasExploded
        ? 'Fig. 2 : Vue eclatee 3D avec reperes numerotes (1..N)'
        : 'Fig. 2 : Vue 3D de la machine';
      const hSingle = embedFramedImage(targetUrl, caption, marginX, cursorY, contentWidth, 72);
      cursorY += hSingle + 5;
    }

    if (snap.bomRows.length > 0) {
      ensureSpace(32);
      doc.setFont(REPORT_FONT, 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(15, 23, 42);
      doc.text(
        toPdfSafeText(`Nomenclature technique des organes (${snap.bomRows.length} pieces)`),
        marginX + 1,
        cursorY
      );
      cursorY += 4;

      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        theme: 'grid',
        styles: {
          font: REPORT_FONT,
          fontSize: 7.4,
          cellPadding: 1.8,
          lineColor: [148, 163, 184],
          lineWidth: 0.2,
        },
        headStyles: {
          font: REPORT_FONT,
          fontStyle: 'bold',
          fillColor: [15, 23, 42],
          textColor: 255,
        },
        columnStyles: {
          0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
          1: { cellWidth: 32 },
          2: { cellWidth: 36, fontStyle: 'bold' },
          3: { cellWidth: 66 },
          4: { cellWidth: contentWidth - 144 },
        },
        head: [['Rep.', 'ID Piece (3D)', 'Designation', 'Role fonctionnel', 'Materiau']],
        body: snap.bomRows.map((row) => [
          String(row.index),
          toPdfSafeText(row.meshName),
          toPdfSafeText(row.labelFr),
          toPdfSafeText(row.role),
          toPdfSafeText(row.material),
        ]),
      });
      const lastBom = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      cursorY = (lastBom?.finalY ?? cursorY + 30) + 6;
    }
  }

  // ===========================================================================
  // SECTION 5 : INTERPRETATION & CONCLUSION
  // ===========================================================================
  const section5Body = [
    report.limitsAndWarnings ? `Limites / Avertissements : ${report.limitsAndWarnings}` : '',
    report.comments ? `Analyse / Conclusion : ${report.comments}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
  addSection('5. Interpretation physique, limites et conclusion', section5Body);

  // ===========================================================================
  // SECTION 6 : REFERENCES & VISA D'INGENIERIE
  // ===========================================================================
  if (report.bibliographyRefs && report.bibliographyRefs.length > 0) {
    addSection(
      '6. References bibliographiques et normatives',
      report.bibliographyRefs.map((ref, idx) => `[${idx + 1}] ${ref}`).join('\n')
    );
  }

  ensureSpace(24);
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.3);
  doc.rect(marginX, cursorY, contentWidth, 17);
  doc.line(marginX + contentWidth * 0.55, cursorY, marginX + contentWidth * 0.55, cursorY + 17);

  doc.setFont(REPORT_FONT, 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(15, 23, 42);
  doc.text('ETABLI PAR :', marginX + 3, cursorY + 4.5);
  doc.text('VISA / VERIFICATION TECHNIQUE :', marginX + contentWidth * 0.55 + 3, cursorY + 4.5);

  doc.setFont(REPORT_FONT, 'normal');
  doc.setFontSize(8.2);
  doc.text(
    toPdfSafeText(`${report.author || 'Ingenieur FLUIDLAB'} - Le ${report.date}`),
    marginX + 3,
    cursorY + 11.5
  );
  doc.setFont(REPORT_FONT, 'italic');
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Document genere hors ligne (FLUIDLAB)',
    marginX + contentWidth * 0.55 + 3,
    cursorY + 11.5
  );

  // Apply engineering frame + footer numbering to every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawFluidLabWatermark(doc);
    drawEngineeringPageChrome(doc, refCode, i, totalPages);
  }

  return doc;
}

export function exportReportToPdf(
  report: TpReportRecord,
  settings: FluidLabSettings,
  chartImageDataUrl?: string | null
): string {
  const doc = buildReportPdfDocument(report, settings, chartImageDataUrl);
  const safeBaseName =
    report.title.replace(/[^a-z0-9_-]/gi, '_').slice(0, 60).toLowerCase() || 'rapport_fluidlab';
  const fileName = `${safeBaseName}.pdf`;
  doc.save(fileName);
  return fileName;
}

export function buildNetworkPdfDocument(
  network: MeshedNetworkSpec,
  solved: HardyCrossSolveOutput,
  settings: FluidLabSettings
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const refCode = `FLD-NET-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  let cursorY = 17;

  const fmt = (val: number, d: number = settings.decimals) =>
    toPdfSafeText(formatScientific(val, d, settings.useFrenchComma));

  const branding = settings.pdfBranding;
  let textX = marginX + 2;
  let textW = contentWidth - 4;
  let bottomY = cursorY;

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.8);
  doc.line(marginX, cursorY - 3, pageWidth - marginX, cursorY - 3);
  doc.setLineWidth(0.25);
  doc.line(marginX, cursorY - 1.8, pageWidth - marginX, cursorY - 1.8);
  cursorY += 3;

  if (branding?.logoDataUrl) {
    try {
      const imgProps = doc.getImageProperties(branding.logoDataUrl);
      const ratio =
        imgProps.width > 0 && imgProps.height > 0 ? imgProps.width / imgProps.height : 2.2;
      let logoW = Math.min(34, 13 * ratio);
      let logoH = logoW / ratio;
      if (logoH > 13) {
        logoH = 13;
        logoW = logoH * ratio;
      }
      const imgFormat = branding.logoDataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      const logoX =
        branding.logoPosition === 'right' ? pageWidth - marginX - logoW - 2 : marginX + 2;
      doc.addImage(branding.logoDataUrl, imgFormat, logoX, cursorY - 2, logoW, logoH);
      textW = contentWidth - logoW - 10;
      if (branding.logoPosition !== 'right') textX = marginX + logoW + 7;
      bottomY = Math.max(bottomY, cursorY - 2 + logoH + 2);
    } catch {
      // Ignore malformed image
    }
  }

  doc.setFont(REPORT_FONT, 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(2, 132, 199);
  doc.text(
    toPdfSafeText(
      branding?.organizationName?.trim()
        ? `${branding.organizationName.trim()}  //  SOLVEUR HARDY-CROSS FLUIDLAB`
        : 'FLUIDLAB  //  NOTE DE CALCUL RESEAU MAILLE (HARDY-CROSS)'
    ),
    textX,
    cursorY
  );
  cursorY += 5;

  doc.setFont(REPORT_FONT, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(toPdfSafeText(network.name), textW) as string[];
  for (const line of titleLines) {
    doc.text(line, textX, cursorY);
    cursorY += 5.4;
  }
  cursorY = Math.max(cursorY, bottomY) + 2;

  doc.setFont(REPORT_FONT, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    toPdfSafeText(
      `Fluide : ${network.fluidName} (rho=${network.fluidDensityKgM3} kg/m3) ; Convergence : ${solved.iterations} iter. ; Residu = ${fmt(solved.maxLoopResidualM, 4)} m`
    ),
    marginX,
    cursorY
  );
  cursorY += 6;

  cursorY = drawSectionBanner(
    doc,
    marginX,
    contentWidth,
    cursorY,
    '1. Equilibrage des conduites (Darcy-Weisbach / Colebrook-White)'
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    theme: 'striped',
    styles: { font: REPORT_FONT, fontSize: 7.8, cellPadding: 2 },
    headStyles: {
      font: REPORT_FONT,
      fontStyle: 'bold',
      fillColor: [2, 132, 199],
      textColor: 255,
    },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
    head: [['Conduite', 'Noeuds', 'Debit Q (L/s)', 'V (m/s)', 'Reynolds', 'f', 'dH (m)']],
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

  const afterPipes =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ??
    cursorY + 30;
  cursorY = afterPipes + 7;
  if (cursorY > pageHeight - 52) {
    doc.addPage();
    cursorY = 18;
  }

  cursorY = drawSectionBanner(
    doc,
    marginX,
    contentWidth,
    cursorY,
    '2. Charges piezometriques et pressions nodales'
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: { font: REPORT_FONT, fontSize: 7.8, cellPadding: 2, lineColor: [30, 41, 59] },
    headStyles: {
      font: REPORT_FONT,
      fontStyle: 'bold',
      fillColor: [15, 23, 42],
      textColor: 255,
    },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
    head: [['Noeud', 'Cote z (m)', 'Demande (L/s)', 'Charge H (m)', 'P (mCE)', 'P (kPa)']],
    body: solved.nodes.map((n) => [
      toPdfSafeText(`${n.id} (${n.label})`),
      fmt(n.elevationM, 2),
      fmt(n.demandLs, 2),
      fmt(n.headM, 2),
      fmt(n.pressureHeadM, 2),
      fmt(n.pressureKpa, 1),
    ]),
  });

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawFluidLabWatermark(doc);
    drawEngineeringPageChrome(doc, refCode, i, totalPages);
  }

  return doc;
}

export function exportNetworkReportToPdf(
  network: MeshedNetworkSpec,
  solved: HardyCrossSolveOutput,
  settings: FluidLabSettings
): string {
  const doc = buildNetworkPdfDocument(network, solved, settings);
  const safeBase =
    network.name.replace(/[^a-z0-9_-]/gi, '_').slice(0, 50).toLowerCase() || 'reseau_hardy_cross';
  const fileName = `${safeBase}.pdf`;
  doc.save(fileName);
  return fileName;
}
