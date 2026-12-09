'use client';

import { useEffect, useState, useMemo } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, Student } from '@/lib/supabase';
import { compressImageToBlob, getBlobSizeKB } from '@/lib/imageUtils';
import StudentCardPrintModal from '@/components/StudentCardPrintModal';
import {
  Plus,
  Pencil,
  Trash2,
  Printer,
  Search,
  Users,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ImagePlus,
  Image as ImageIcon,
  LogIn,
  LogOut,
  Lock,
} from 'lucide-react';

export default function Home() {
  // Auth states
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [sname, setSname] = useState('');
  const [phone, setPhone] = useState('');
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation state
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Print card modal state
  const [printingStudent, setPrintingStudent] = useState<Student | null>(null);

  // Notification state
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchStudents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('student')
      .select('*')
      .order('sid', { ascending: true });

    if (error) {
      showToast('error', `โหลดข้อมูลไม่สำเร็จ: ${error.message}`);
    } else {
      setStudents(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;

    supabase
      .from('student')
      .select('*')
      .order('sid', { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          showToast('error', `โหลดข้อมูลไม่สำเร็จ: ${error.message}`);
        } else {
          setStudents(data || []);
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [session]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);

    if (authMode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        showToast('error', `เข้าสู่ระบบไม่สำเร็จ: ${error.message}`);
      } else {
        showToast('success', 'เข้าสู่ระบบเรียบร้อยแล้ว');
      }
    } else {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) {
        showToast('error', `สมัครสมาชิกไม่สำเร็จ: ${error.message}`);
      } else {
        showToast('success', 'สมัครสมาชิกสำเร็จ! กรุณาตรวจสอบอีเมลเพื่อยืนยันตัวตน');
        setAuthMode('login');
      }
    }
    setAuthSubmitting(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setStudents([]);
    showToast('success', 'ออกจากระบบแล้ว');
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.sname.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        String(s.sid).includes(q)
    );
  }, [students, searchQuery]);

  const openCreateModal = () => {
    setEditingStudent(null);
    setSname('');
    setPhone('');
    setImageBlob(null);
    setImagePreviewUrl(null);
    setIsFormOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setSname(student.sname);
    setPhone(student.phone);
    setImageBlob(null);
    setImagePreviewUrl(student.Image || null);
    setIsFormOpen(true);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('error', 'กรุณาเลือกไฟล์รูปภาพเท่านั้น');
      return;
    }

    setCompressing(true);
    try {
      const compressedBlob = await compressImageToBlob(file, 800 * 1024);
      setImageBlob(compressedBlob);
      setImagePreviewUrl(URL.createObjectURL(compressedBlob));
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'ไม่สามารถย่อขนาดรูปภาพได้'
      );
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = sname.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName || !trimmedPhone) {
      showToast('error', 'กรุณากรอกชื่อ-นามสกุล และเบอร์โทรศัพท์ให้ครบถ้วน');
      return;
    }

    setSubmitting(true);
    let finalImageUrl: string | null = imagePreviewUrl;

    if (imageBlob) {
      const fileName = `student_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('student-images')
        .upload(fileName, imageBlob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) {
        showToast('error', `อัปโหลดรูปภาพไม่สำเร็จ: ${uploadError.message}`);
        setSubmitting(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('student-images')
        .getPublicUrl(fileName);
      finalImageUrl = publicUrlData.publicUrl;
    }

    if (editingStudent) {
      const { error } = await supabase
        .from('student')
        .update({
          sname: trimmedName,
          phone: trimmedPhone,
          Image: finalImageUrl,
        })
        .eq('sid', editingStudent.sid);

      if (error) {
        showToast('error', `แก้ไขข้อมูลไม่สำเร็จ: ${error.message}`);
      } else {
        showToast('success', 'แก้ไขข้อมูลนักศึกษาเรียบร้อยแล้ว');
        setIsFormOpen(false);
        await fetchStudents();
      }
    } else {
      const { error } = await supabase
        .from('student')
        .insert([
          {
            sname: trimmedName,
            phone: trimmedPhone,
            Image: finalImageUrl,
          },
        ]);

      if (error) {
        showToast('error', `เพิ่มข้อมูลไม่สำเร็จ: ${error.message}`);
      } else {
        showToast('success', 'เพิ่มข้อมูลนักศึกษาเรียบร้อยแล้ว');
        setIsFormOpen(false);
        await fetchStudents();
      }
    }
    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deletingStudent) return;
    setDeleting(true);

    const { error } = await supabase
      .from('student')
      .delete()
      .eq('sid', deletingStudent.sid);

    if (error) {
      showToast('error', `ลบข้อมูลไม่สำเร็จ: ${error.message}`);
    } else {
      showToast('success', `ลบข้อมูล "${deletingStudent.sname}" เรียบร้อยแล้ว`);
      setDeletingStudent(null);
      await fetchStudents();
    }
    setDeleting(false);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-950">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-950 px-4 text-neutral-100">
        {toast && (
          <div className="fixed top-4 right-4 z-50 flex items-center gap-2.5 rounded-lg border px-4 py-3 shadow-lg bg-neutral-900 border-amber-500/40">
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-amber-400 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
            )}
            <span className="text-sm font-medium text-neutral-100">
              {toast.message}
            </span>
          </div>
        )}

        <div className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-neutral-900 p-8 shadow-2xl">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-red-800 to-red-950 text-amber-300 border border-amber-400/60 shadow-sm">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-amber-300">
              ระบบจัดการข้อมูลนักศึกษา
            </h1>
            <p className="mt-1 text-sm text-neutral-400">
              {authMode === 'login'
                ? 'กรุณาเข้าสู่ระบบเพื่อดูและจัดการข้อมูล'
                : 'สร้างบัญชีใหม่เพื่อเข้าใช้งานระบบ'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-amber-200/90">
                อีเมล
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3.5 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-amber-200/90">
                รหัสผ่าน
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3.5 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-red-800 to-red-700 border border-amber-500/50 px-4 py-2.5 text-sm font-semibold text-amber-200 shadow-sm transition hover:from-red-700 hover:to-red-600 disabled:opacity-60 cursor-pointer"
            >
              {authSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              {authMode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-neutral-400">
            {authMode === 'login' ? (
              <>
                ยังไม่มีบัญชีใช่ไหม?{' '}
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className="font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  สมัครสมาชิก
                </button>
              </>
            ) : (
              <>
                มีบัญชีอยู่แล้ว?{' '}
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  เข้าสู่ระบบ
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2.5 rounded-lg border px-4 py-3 shadow-lg transition-all bg-neutral-900 border-amber-500/40">
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-amber-400 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
          )}
          <span className="text-sm font-medium text-neutral-100">
            {toast.message}
          </span>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-red-950/70 via-neutral-900 to-neutral-900 p-5 sm:flex-row sm:items-center sm:justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-red-800 to-red-950 text-amber-300 border border-amber-400/60 shadow-sm">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-amber-300">
                ระบบจัดการข้อมูลนักศึกษา
              </h1>
              <p className="text-sm text-neutral-400">
                เชื่อมต่อตาราง <code className="rounded bg-neutral-800 px-1.5 py-0.5 text-xs font-mono text-amber-300 border border-amber-500/20">public.student</code> บน Supabase
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium text-amber-200/90 bg-neutral-950/80 border border-amber-500/30 rounded-lg px-3 py-2">
              {session.user.email}
            </span>
            <button
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-red-800 to-red-700 border border-amber-500/50 px-4 py-2.5 text-sm font-semibold text-amber-200 shadow-sm transition hover:from-red-700 hover:to-red-600 active:scale-[0.99] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              เพิ่มนักศึกษา
            </button>
            <button
              onClick={handleLogout}
              title="ออกจากระบบ"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 py-2.5 text-sm font-medium text-neutral-200 shadow-sm transition hover:bg-neutral-700 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              ออกจากระบบ
            </button>
          </div>
        </div>

        {/* Search & Stats Bar */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-400/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อ, เบอร์โทร, หรือรหัส..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-900 py-2 pl-9 pr-4 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
          </div>
          <div className="text-sm text-neutral-400">
            ทั้งหมด <span className="font-semibold text-amber-300">{filteredStudents.length}</span> รายการ
          </div>
        </div>

        {/* Table Card */}
        <div className="overflow-hidden rounded-xl border border-amber-500/30 bg-neutral-900 shadow-xl">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-neutral-400">
              <Loader2 className="mb-2 h-7 w-7 animate-spin text-amber-400" />
              <p className="text-sm">กำลังโหลดข้อมูลนักศึกษา...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-neutral-400">
              <Users className="mb-2 h-10 w-10 text-neutral-600" />
              <p className="text-sm font-medium text-neutral-300">
                {searchQuery ? 'ไม่พบข้อมูลที่ค้นหา' : 'ยังไม่มีข้อมูลนักศึกษา'}
              </p>
              {!searchQuery && (
                <button
                  onClick={openCreateModal}
                  className="mt-3 text-sm font-medium text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  + เพิ่มนักศึกษาคนแรก
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-amber-500/30 bg-neutral-950/80 text-xs font-semibold uppercase tracking-wider text-amber-400">
                    <th className="px-5 py-3.5">รหัส (sid)</th>
                    <th className="px-5 py-3.5">รูปภาพ</th>
                    <th className="px-5 py-3.5">ชื่อ-นามสกุล</th>
                    <th className="px-5 py-3.5">เบอร์โทรศัพท์</th>
                    <th className="px-5 py-3.5">วันที่สร้าง</th>
                    <th className="px-5 py-3.5 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800">
                  {filteredStudents.map((student) => (
                    <tr
                      key={student.sid}
                      className="transition hover:bg-red-950/25"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-medium text-amber-400/90">
                        #{student.sid}
                      </td>
                      <td className="px-5 py-3.5">
                        {student.Image ? (
                          <img
                            src={student.Image}
                            alt={student.sname}
                            className="h-10 w-10 rounded-full object-cover border border-amber-500/50"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-800 text-amber-400/60 border border-amber-500/30">
                            <ImageIcon className="h-4 w-4" />
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-neutral-100">
                        {student.sname}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-neutral-300">
                        {student.phone}
                      </td>
                      <td className="px-5 py-3.5 text-neutral-400">
                        {formatDate(student.created_at)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditModal(student)}
                            title="แก้ไข"
                            className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-amber-500/15 hover:text-amber-400 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeletingStudent(student)}
                            title="ลบ"
                            className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setPrintingStudent(student)}
                            title="พิมพ์บัตรนักเรียน"
                            className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-amber-500/15 hover:text-amber-300 cursor-pointer"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-neutral-900 p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-amber-300">
                {editingStudent ? 'แก้ไขข้อมูลนักศึกษา' : 'เพิ่มนักศึกษาใหม่'}
              </h2>
              <button
                onClick={() => setIsFormOpen(false)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-amber-200/90">
                  ชื่อ-นามสกุล <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={sname}
                  onChange={(e) => setSname(e.target.value)}
                  placeholder="เช่น นาย สมชาย ใจดี"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3.5 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-amber-200/90">
                  เบอร์โทรศัพท์ <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="เช่น 0812345678"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3.5 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-amber-200/90">
                  รูปภาพ (ย่อขนาดอัตโนมัติไม่เกิน 800KB)
                </label>
                {imagePreviewUrl ? (
                  <div className="flex items-center gap-4 rounded-lg border border-amber-500/30 bg-neutral-950 p-3">
                    <img
                      src={imagePreviewUrl}
                      alt="Preview"
                      className="h-16 w-16 rounded-lg object-cover border border-amber-500/50"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-neutral-300">
                        {imageBlob
                          ? `พร้อมอัปโหลด (~${getBlobSizeKB(imageBlob)} KB)`
                          : 'รูปภาพที่บันทึกไว้ใน Supabase Storage'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setImageBlob(null);
                          setImagePreviewUrl(null);
                        }}
                        className="mt-1 text-xs font-medium text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        ลบรูปภาพ
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-neutral-700 bg-neutral-950/60 py-5 px-4 text-center transition hover:border-amber-400/70 hover:bg-red-950/20">
                    {compressing ? (
                      <>
                        <Loader2 className="mb-1.5 h-6 w-6 animate-spin text-amber-400" />
                        <span className="text-xs text-neutral-300">
                          กำลังย่อขนาดรูปภาพ...
                        </span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="mb-1.5 h-6 w-6 text-amber-400/70" />
                        <span className="text-xs font-medium text-neutral-300">
                          คลิกเพื่อเลือกรูปภาพ
                        </span>
                        <span className="mt-0.5 text-[11px] text-neutral-500">
                          ระบบจะลดขนาดให้ไม่เกิน 800KB อัตโนมัติ
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      disabled={compressing}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="rounded-lg border border-neutral-700 bg-neutral-800 px-4 py-2 text-sm font-medium text-neutral-200 hover:bg-neutral-700 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-red-800 to-red-700 border border-amber-500/50 px-4 py-2 text-sm font-semibold text-amber-200 hover:from-red-700 hover:to-red-600 disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingStudent ? 'บันทึกการแก้ไข' : 'เพิ่มข้อมูล'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingStudent && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-red-500/40 bg-neutral-900 p-6 shadow-2xl">
            <h2 className="mb-2 text-lg font-bold text-amber-300">
              ยืนยันการลบข้อมูล
            </h2>
            <p className="mb-6 text-sm text-neutral-300">
              คุณต้องการลบข้อมูลของ{' '}
              <span className="font-semibold text-amber-200">
                {deletingStudent.sname}
              </span>{' '}
              (รหัส #{deletingStudent.sid}) ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingStudent(null)}
                className="rounded-lg border border-neutral-700 bg-neutral-800 px-4 py-2 text-sm font-medium text-neutral-200 hover:bg-neutral-700 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="inline-flex items-center gap-2 rounded-lg bg-red-700 border border-red-500/50 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60 cursor-pointer"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                ลบข้อมูล
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Print Student Card Modal */}
      <StudentCardPrintModal
        student={printingStudent}
        onClose={() => setPrintingStudent(null)}
      />
    </div>
  );
}
