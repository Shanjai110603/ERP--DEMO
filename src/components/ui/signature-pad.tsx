'use client';

import * as React from 'react';
import { PenTool, RotateCcw, CheckCircle2, User, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export interface SignatureData {
  signatureDataUrl: string;
  signerName: string;
  signerPhone: string;
}

interface SignaturePadProps {
  title?: string;
  subtitle?: string;
  initialSignerName?: string;
  initialSignerPhone?: string;
  onSignatureChange: (data: SignatureData | null) => void;
  className?: string;
}

export function SignaturePad({
  title = 'Transporter / Driver Sign-Off (Rule 55)',
  subtitle = 'Sign on screen using finger, stylus, or mouse',
  initialSignerName = '',
  initialSignerPhone = '',
  onSignatureChange,
  className = '',
}: SignaturePadProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = React.useState(false);
  const [hasDrawn, setHasDrawn] = React.useState(false);
  const [signerName, setSignerName] = React.useState(initialSignerName);
  const [signerPhone, setSignerPhone] = React.useState(initialSignerPhone);

  // Sync initial props if changed
  React.useEffect(() => {
    if (initialSignerName && !signerName) setSignerName(initialSignerName);
    if (initialSignerPhone && !signerPhone) setSignerPhone(initialSignerPhone);
  }, [initialSignerName, initialSignerPhone]);

  // Canvas DPI Setup
  const setupCanvas = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.strokeStyle = '#0f172a'; // slate-900 high contrast
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  }, []);

  React.useEffect(() => {
    setupCanvas();
    const handleResize = () => setupCanvas();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [setupCanvas]);

  const emitSignature = React.useCallback(
    (drawn: boolean, name: string, phone: string) => {
      const canvas = canvasRef.current;
      if (!canvas || !drawn) {
        onSignatureChange(null);
        return;
      }
      try {
        const dataUrl = canvas.toDataURL('image/png');
        onSignatureChange({
          signatureDataUrl: dataUrl,
          signerName: name.trim(),
          signerPhone: phone.trim(),
        });
      } catch (e) {
        console.error('Failed to export signature data URL', e);
      }
    },
    [onSignatureChange]
  );

  const getCanvasCoordinates = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();

    if (!hasDrawn) {
      setHasDrawn(true);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {}
    }
    setHasDrawn(true);
    emitSignature(true, signerName, signerPhone);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    setHasDrawn(false);
    onSignatureChange(null);
  };

  const handleNameChange = (val: string) => {
    setSignerName(val);
    if (hasDrawn) emitSignature(true, val, signerPhone);
  };

  const handlePhoneChange = (val: string) => {
    setSignerPhone(val);
    if (hasDrawn) emitSignature(true, signerName, val);
  };

  return (
    <div className={`rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-emerald-100 text-emerald-800">
            <PenTool className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 leading-none">{title}</h4>
            <p className="text-[10px] text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasDrawn ? (
            <Badge variant="success" className="text-[10px] px-2 py-0.5 flex items-center gap-1 font-mono">
              <CheckCircle2 className="h-3 w-3" /> Signed
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px] px-2 py-0.5 text-slate-500 font-mono">
              Awaiting Sign
            </Badge>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="h-6 text-[10px] px-2 text-slate-600 hover:text-rose-600"
            title="Clear signature canvas"
          >
            <RotateCcw className="h-3 w-3 mr-1" /> Clear
          </Button>
        </div>
      </div>

      {/* Signature Canvas Box */}
      <div className="relative rounded-md border-2 border-dashed border-slate-300 bg-white overflow-hidden shadow-2xs">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-28 touch-none cursor-crosshair block"
        />

        {/* Visual Watermark Line */}
        <div className="pointer-events-none absolute bottom-5 left-6 right-6 border-b border-slate-200 flex justify-between text-[9px] text-slate-400 font-mono">
          <span>✕ Sign above this line</span>
          <span>Digital Sign-Off (Rule 55)</span>
        </div>
      </div>

      {/* Signer Metadata Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div className="relative">
          <User className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <Input
            value={signerName}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Signer / Driver Name"
            className="h-7 pl-8 text-xs font-medium bg-white"
          />
        </div>
        <div className="relative">
          <Phone className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <Input
            value={signerPhone}
            onChange={(e) => handlePhoneChange(e.target.value)}
            placeholder="Driver / Receiver Mobile #"
            className="h-7 pl-8 text-xs font-mono bg-white"
          />
        </div>
      </div>
    </div>
  );
}

