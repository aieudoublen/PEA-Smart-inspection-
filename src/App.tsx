import { useState } from 'react';
import { ApplicantForm } from './components/ApplicantForm';
import { OfficerDashboard } from './components/OfficerDashboard';
import { ApplicantDashboard } from './components/ApplicantDashboard';
import { Button } from './components/ui/Button';
import { Input } from './components/ui/Input';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, User, Briefcase, Lock, Phone, LogOut, Plus, FileText, ChevronRight, AlertTriangle, Eye, EyeOff, Shield } from 'lucide-react';
import { useInspectionStore } from './hooks/useInspectionStore';
import { useOfficerStore } from './hooks/useOfficerStore';
import { InspectionRequest } from './types';

type ViewState = 'landing' | 'applicant-login' | 'applicant-dashboard' | 'applicant-form' | 'officer-login' | 'admin-login' | 'officer-dashboard';

export default function App() {
  const [view, setView] = useState<ViewState>('landing');
  const [currentUserPhone, setCurrentUserPhone] = useState<string>('');
  const [currentOfficerCode, setCurrentOfficerCode] = useState<string>('');
  const [showOfficerCode, setShowOfficerCode] = useState<boolean>(false);
  const [officerLoginError, setOfficerLoginError] = useState<boolean>(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const { requests } = useInspectionStore();
  const { validateOfficer, getOfficerRole } = useOfficerStore();

  const handleApplicantLogin = (phone: string) => {
    setCurrentUserPhone(phone);
    setView('applicant-dashboard');
  };

  const handleOfficerLogin = (code: string) => {
    const role = getOfficerRole(code);
    if (role === 'officer') {
      setCurrentOfficerCode(code);
      setOfficerLoginError(false);
      setView('officer-dashboard');
    } else {
      setOfficerLoginError(true);
    }
  };

  const handleAdminLogin = (code: string, password?: string) => {
    if (validateOfficer(code, password)) {
      const role = getOfficerRole(code);
      if (role === 'admin') {
        setCurrentOfficerCode(code);
        setOfficerLoginError(false);
        setView('officer-dashboard');
      } else {
        setOfficerLoginError(true);
      }
    } else {
      setOfficerLoginError(true);
    }
  };

  const handleLogout = () => {
    setView('landing');
    setCurrentUserPhone('');
    setCurrentOfficerCode('');
    setSelectedRequestId(null);
    setOfficerLoginError(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'text-green-600 bg-green-50 border-green-200';
      case 'rejected': return 'text-red-600 bg-red-50 border-red-200';
      case 'pending': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'needs_info': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'payment_pending': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'completed': return 'text-purple-600 bg-purple-50 border-purple-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'approved': return 'อนุมัติแล้ว';
      case 'rejected': return 'ปฏิเสธ';
      case 'pending': return 'รอการตรวจสอบ';
      case 'needs_info': return 'รอแก้ไขข้อมูล';
      case 'payment_pending': return 'รอชำระเงิน';
      case 'completed': return 'ดำเนินการเสร็จสิ้น';
      default: return status;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-purple-700 cursor-pointer" onClick={() => setView('landing')}>
            <div className="bg-purple-100 p-2 rounded-lg">
              <Zap className="w-6 h-6" />
            </div>
            <span className="font-bold text-xl tracking-tight hidden md:inline">PEA Smart Inspect</span>
            <span className="font-bold text-xl tracking-tight md:hidden">PEA</span>
          </div>
          
          {view !== 'landing' && (
            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-gray-500 hover:text-red-600">
              <LogOut className="w-4 h-4 mr-2" />
              ออกจากระบบ
            </Button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-8 px-4">
        <AnimatePresence mode="wait">
          {view === 'landing' && (
            <motion.div
              key="landing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center py-12 space-y-8"
            >
              <div className="text-center space-y-4 max-w-2xl">
                <h1 className="text-4xl font-bold text-gray-900">ระบบตรวจสอบมาตรฐานการติดตั้งไฟฟ้า</h1>
                <p className="text-xl text-gray-600">เลือกประเภทผู้ใช้งานเพื่อเข้าสู่ระบบ</p>
              </div>

              <div className="grid md:grid-cols-3 gap-6 w-full max-w-4xl mt-8">
                <button
                  onClick={() => setView('applicant-login')}
                  className="flex flex-col items-center p-6 bg-white rounded-xl shadow-sm border-2 border-transparent hover:border-purple-500 hover:shadow-md transition-all group"
                >
                  <div className="w-16 h-16 bg-purple-50 rounded-full flex items-center justify-center mb-4 group-hover:bg-purple-100 transition-colors">
                    <User className="w-8 h-8 text-purple-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">ผู้ขอใช้ไฟฟ้า</h3>
                  <p className="text-sm text-gray-500 text-center mt-2">สำหรับยื่นคำร้องและติดตามสถานะ</p>
                </button>

                <button
                  onClick={() => setView('officer-login')}
                  className="flex flex-col items-center p-6 bg-white rounded-xl shadow-sm border-2 border-transparent hover:border-blue-500 hover:shadow-md transition-all group"
                >
                  <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4 group-hover:bg-blue-100 transition-colors">
                    <Briefcase className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">เจ้าหน้าที่</h3>
                  <p className="text-sm text-gray-500 text-center mt-2">สำหรับตรวจสอบและอนุมัติคำร้อง</p>
                </button>

                <button
                  onClick={() => setView('admin-login')}
                  className="flex flex-col items-center p-6 bg-white rounded-xl shadow-sm border-2 border-transparent hover:border-indigo-500 hover:shadow-md transition-all group"
                >
                  <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mb-4 group-hover:bg-indigo-100 transition-colors">
                    <Shield className="w-8 h-8 text-indigo-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">ผู้ดูแลระบบ</h3>
                  <p className="text-sm text-gray-500 text-center mt-2">สำหรับจัดการระบบและสิทธิ์</p>
                </button>
              </div>
            </motion.div>
          )}

          {view === 'applicant-login' && (
            <motion.div
              key="applicant-login"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-white p-8 rounded-xl shadow-sm border">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Phone className="w-8 h-8 text-purple-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">เข้าสู่ระบบผู้ขอใช้ไฟฟ้า</h2>
                  <p className="text-gray-500 mt-2">กรุณาระบุเบอร์โทรศัพท์เพื่อเข้าใช้งาน</p>
                </div>
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const phone = (e.currentTarget.elements.namedItem('phone') as HTMLInputElement).value;
                  if (phone) handleApplicantLogin(phone);
                }} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">เบอร์โทรศัพท์</label>
                    <Input name="phone" type="tel" placeholder="08x-xxx-xxxx" required autoFocus />
                  </div>
                  <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700">
                    เข้าสู่ระบบ
                  </Button>
                  <Button type="button" variant="ghost" className="w-full" onClick={() => setView('landing')}>
                    ย้อนกลับ
                  </Button>
                </form>
              </div>
            </motion.div>
          )}

          {view === 'officer-login' && (
            <motion.div
              key="officer-login"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-white p-8 rounded-xl shadow-sm border">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Briefcase className="w-8 h-8 text-blue-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">เข้าสู่ระบบเจ้าหน้าที่</h2>
                  <p className="text-gray-500 mt-2">กรุณาระบุรหัสเจ้าหน้าที่ 6 หลักเพื่อเข้าใช้งาน</p>
                </div>

                {officerLoginError && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md mb-4 flex items-center gap-2"
                  >
                    <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm font-medium">รหัสเจ้าหน้าที่ไม่ถูกต้อง หรือไม่มีสิทธิ์เข้าถึง</span>
                  </motion.div>
                )}

                <form onSubmit={(e) => {
                  e.preventDefault();
                  const code = (e.currentTarget.elements.namedItem('code') as HTMLInputElement).value;
                  handleOfficerLogin(code);
                }} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">รหัสเจ้าหน้าที่</label>
                    <div className="relative">
                      <Input 
                        name="code" 
                        type="text"
                        placeholder="ระบุรหัสเจ้าหน้าที่" 
                        required 
                        autoFocus 
                        className={`pr-10 ${officerLoginError ? 'border-red-300 focus:ring-red-500' : ''}`}
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">
                    เข้าสู่ระบบ
                  </Button>
                  <Button type="button" variant="ghost" className="w-full" onClick={() => {
                    setView('landing');
                    setOfficerLoginError(false);
                  }}>
                    ย้อนกลับ
                  </Button>
                </form>
              </div>
            </motion.div>
          )}

          {view === 'admin-login' && (
            <motion.div
              key="admin-login"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-white p-8 rounded-xl shadow-sm border">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Shield className="w-8 h-8 text-indigo-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">เข้าสู่ระบบผู้ดูแลระบบ</h2>
                  <p className="text-gray-500 mt-2">กรุณาระบุรหัสและรหัสผ่านเพื่อเข้าใช้งาน</p>
                </div>

                {officerLoginError && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md mb-4 flex items-center gap-2"
                  >
                    <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm font-medium">รหัสหรือรหัสผ่านไม่ถูกต้อง</span>
                  </motion.div>
                )}

                <form onSubmit={(e) => {
                  e.preventDefault();
                  const code = (e.currentTarget.elements.namedItem('code') as HTMLInputElement).value;
                  const password = (e.currentTarget.elements.namedItem('password') as HTMLInputElement).value;
                  handleAdminLogin(code, password);
                }} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">รหัสผู้ดูแลระบบ</label>
                    <div className="relative">
                      <Input 
                        name="code" 
                        type="text"
                        placeholder="ระบุรหัสผู้ดูแลระบบ" 
                        required 
                        autoFocus 
                        className={`pr-10 ${officerLoginError ? 'border-red-300 focus:ring-red-500' : ''}`}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">รหัสผ่าน</label>
                    <div className="relative">
                      <Input 
                        name="password" 
                        type={showOfficerCode ? "text" : "password"} 
                        placeholder="ระบุรหัสผ่าน" 
                        required
                        className={`pr-10 ${officerLoginError ? 'border-red-300 focus:ring-red-500' : ''}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowOfficerCode(!showOfficerCode)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                      >
                        {showOfficerCode ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700">
                    เข้าสู่ระบบ
                  </Button>
                  <Button type="button" variant="ghost" className="w-full" onClick={() => {
                    setView('landing');
                    setOfficerLoginError(false);
                    setShowOfficerCode(false);
                  }}>
                    ย้อนกลับ
                  </Button>
                </form>
              </div>
            </motion.div>
          )}

          {view === 'applicant-dashboard' && (
            <ApplicantDashboard 
              currentUserPhone={currentUserPhone}
              requests={requests}
              onSelectRequest={(id) => {
                setSelectedRequestId(id);
                setView('applicant-form');
              }}
              onNewRequest={() => {
                setSelectedRequestId(null);
                setView('applicant-form');
              }}
            />
          )}

          {view === 'applicant-form' && (
            <motion.div
              key="applicant-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <div className="mb-6">
                <Button variant="ghost" onClick={() => setView('applicant-dashboard')} className="pl-0 hover:pl-2 transition-all">
                  <ChevronRight className="w-4 h-4 mr-1 rotate-180" />
                  กลับไปหน้ารายการ
                </Button>
              </div>
              <ApplicantForm 
                onComplete={() => setView('applicant-dashboard')} 
                initialPhone={currentUserPhone}
                requestId={selectedRequestId}
              />
            </motion.div>
          )}

          {view === 'officer-dashboard' && (
            <motion.div
              key="officer-dashboard"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <div className="flex justify-end mb-4 px-4">
                 <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full border border-blue-100 shadow-sm">
                    <User className="w-4 h-4" />
                    <span className="text-sm font-medium">เจ้าหน้าที่: {currentOfficerCode}</span>
                 </div>
              </div>
              <OfficerDashboard currentOfficerCode={currentOfficerCode} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
