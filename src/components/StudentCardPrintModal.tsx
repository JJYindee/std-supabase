'use client';

import { Student } from '@/lib/supabase';
import { Printer, X, User } from 'lucide-react';

interface StudentCardPrintModalProps {
  student: Student | null;
  onClose: () => void;
}

export default function StudentCardPrintModal({
  student,
  onClose,
}: StudentCardPrintModalProps) {
  if (!student) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #student-card-print-area,
          #student-card-print-area * {
            visibility: visible !important;
          }
          #student-card-print-area {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          @page {
            size: 85.6mm 53.98mm;
            margin: 0;
          }
        }
      `}</style>

      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
        <div className="w-full max-w-lg rounded-2xl border border-amber-500/40 bg-neutral-900 p-6 shadow-2xl">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-amber-300">
                ตัวอย่างบัตรนักเรียน (ขนาดบัตร ATM)
              </h2>
              <p className="text-xs text-neutral-400">
                ขนาดมาตรฐาน 85.6 × 53.98 มม. (แนวนอน)
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Card Preview Container */}
          <div className="flex justify-center rounded-xl border border-neutral-800 bg-neutral-950 py-6 px-4">
            <div
              id="student-card-print-area"
              style={{ width: '85.6mm', height: '53.98mm' }}
              className="relative overflow-hidden rounded-[3.18mm] bg-neutral-950 text-white shadow-lg select-none flex flex-col justify-between border border-amber-500/60"
            >
              {/* Decorative Gold/Red Wave Accent */}
              <div
                className="pointer-events-none absolute -right-10 -bottom-10 h-32 w-32 rounded-full opacity-25"
                style={{
                  background:
                    'radial-gradient(circle, #d4af37 0%, #991b1b 60%, transparent 100%)',
                }}
              />

              {/* Header Bar */}
              <div
                className="relative flex items-center justify-between px-3.5 py-2 border-b border-amber-400/80"
                style={{
                  background:
                    'linear-gradient(90deg, #7f1d1d 0%, #991b1b 55%, #171717 100%)',
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="h-4 w-1 rounded-full bg-amber-400" />
                  <span className="text-[11px] font-bold tracking-wide text-amber-300">
                    วิทยาลัยเทคนิคระยอง
                  </span>
                </div>
                <span className="text-[8px] font-semibold uppercase tracking-widest text-amber-200/80">
                  STUDENT ID
                </span>
              </div>

              {/* Card Body */}
              <div className="relative flex flex-1 items-center gap-3 px-3.5 py-2.5">
                {/* Student Photo */}
                <div className="h-[27mm] w-[21mm] shrink-0 overflow-hidden rounded-[2mm] border-[1.5px] border-amber-400 bg-neutral-900 flex items-center justify-center shadow-inner">
                  {student.Image ? (
                    <img
                      src={student.Image}
                      alt={student.sname}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-8 w-8 text-amber-400/50" />
                  )}
                </div>

                {/* Student Details */}
                <div className="flex flex-1 flex-col justify-center space-y-1.5 min-w-0">
                  <div>
                    <p className="text-[8px] font-medium text-amber-400/90 leading-none">
                      รหัสนักเรียน
                    </p>
                    <p className="text-[11px] font-bold font-mono text-white leading-tight mt-0.5">
                      {student.sid}
                    </p>
                  </div>

                  <div>
                    <p className="text-[8px] font-medium text-amber-400/90 leading-none">
                      ชื่อ - สกุล
                    </p>
                    <p className="text-[11px] font-bold text-white leading-tight mt-0.5 truncate">
                      {student.sname}
                    </p>
                  </div>

                  <div>
                    <p className="text-[8px] font-medium text-amber-400/90 leading-none">
                      เบอร์โทร
                    </p>
                    <p className="text-[10px] font-semibold font-mono text-amber-100 leading-tight mt-0.5">
                      {student.phone}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom Gold/Red Accent Strip */}
              <div
                className="h-1.5 w-full"
                style={{
                  background:
                    'linear-gradient(90deg, #b45309 0%, #fbbf24 50%, #991b1b 100%)',
                }}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="mt-5 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-700 bg-neutral-800 px-4 py-2 text-sm font-medium text-neutral-200 hover:bg-neutral-700 cursor-pointer"
            >
              ปิด
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-red-800 to-red-700 border border-amber-500/50 px-4 py-2 text-sm font-semibold text-amber-200 shadow-sm hover:from-red-700 hover:to-red-600 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              พิมพ์บัตรนักเรียน
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
