'use client';

import * as React from 'react';

interface PrintPageStyleProps {
  layout: 'A4' | 'THERMAL';
  containerRef?: React.RefObject<HTMLElement | null>;
  fallbackHeightMm?: number;
}

export function PrintPageStyle({
  layout,
  containerRef,
  fallbackHeightMm = 297,
}: PrintPageStyleProps) {
  const [thermalHeightMm, setThermalHeightMm] = React.useState<number>(fallbackHeightMm);

  React.useLayoutEffect(() => {
    if (layout === 'THERMAL' && containerRef?.current) {
      const el = containerRef.current;
      const px = el.offsetHeight;
      if (px > 0) {
        // Convert CSS pixels to mm: (px * 25.4) / 96 + 8mm buffer
        const mm = Math.ceil((px * 25.4) / 96) + 8;
        setThermalHeightMm(Math.max(100, mm));
      }
    }
  }, [layout, containerRef]);

  const css = React.useMemo(() => {
    if (layout === 'THERMAL') {
      return `
        @page {
          size: 80mm ${thermalHeightMm}mm;
          margin: 0mm;
        }
        @media print {
          html, body {
            width: 80mm !important;
            max-width: 80mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .thermal-receipt-container {
            width: 76mm !important;
            max-width: 76mm !important;
            margin: 0 auto !important;
            padding: 2mm 1mm !important;
          }
        }
      `;
    }

    return `
      @page {
        size: A4 portrait;
        margin: 6mm 8mm;
      }
      @media print {
        html, body {
          width: 210mm !important;
          margin: 0 auto !important;
          background: #ffffff !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .a4-print-document {
          width: 210mm !important;
          max-width: 210mm !important;
          margin: 0 auto !important;
        }
      }
    `;
  }, [layout, thermalHeightMm]);

  return <style id="dynamic-print-page-style" dangerouslySetInnerHTML={{ __html: css }} />;
}
