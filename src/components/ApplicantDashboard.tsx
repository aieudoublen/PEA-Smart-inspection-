import { InspectionRequest } from '../types';
import { Button } from './ui/Button';
import { Plus, User, FileText, ChevronRight, Clock, AlertCircle, CheckCircle, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';

interface ApplicantDashboardProps {
  currentUserPhone: string;
  requests: InspectionRequest[];
  onSelectRequest: (id: string) => void;
  onNewRequest: () => void;
}

export function ApplicantDashboard({ currentUserPhone, requests, onSelectRequest, onNewRequest }: ApplicantDashboardProps) {
  const userRequests = requests
    .filter(r => r.phone === currentUserPhone)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">รายการคำร้องของฉัน</h2>
          <p className="text-gray-500">เบอร์โทรศัพท์: {currentUserPhone}</p>
        </div>
        <Button onClick={onNewRequest} className="bg-purple-600 hover:bg-purple-700">
          <Plus className="w-4 h-4 mr-2" />
          ยื่นคำร้องใหม่
        </Button>
      </div>

      <div className="grid gap-4">
        {userRequests.map(request => {
          const lastHistory = request.history && request.history.length > 0 
            ? request.history[request.history.length - 1] 
            : null;

          return (
            <div 
              key={request.id}
              onClick={() => onSelectRequest(request.id)}
              className="bg-white p-6 rounded-xl shadow-sm border hover:border-purple-300 hover:shadow-md transition-all cursor-pointer group relative overflow-hidden"
            >
              {/* Status Indicator Stripe */}
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                request.status === 'needs_info' ? 'bg-orange-500' :
                request.status === 'payment_pending' ? 'bg-blue-500' :
                request.status === 'completed' ? 'bg-purple-500' :
                request.status === 'rejected' ? 'bg-red-500' :
                'bg-gray-200'
              }`} />

              <div className="flex justify-between items-start pl-2">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-mono font-bold text-lg text-gray-900">#{request.requestNumber}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(request.status)}`}>
                      {getStatusLabel(request.status)}
                    </span>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-x-8 gap-y-1 text-sm">
                    <p className="text-gray-600 flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-400" />
                      {request.applicantName}
                    </p>
                    <p className="text-gray-600 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gray-400" />
                      {request.address} 
                      {request.moo && ` ม.${request.moo}`}
                      {request.tambon && ` ต.${request.tambon}`}
                      {request.amphoe && ` อ.${request.amphoe}`}
                      {request.province && ` จ.${request.province}`}
                    </p>
                  </div>

                  {/* Latest Activity Section */}
                  {lastHistory && (
                    <div className="mt-3 pt-3 border-t border-gray-100 bg-gray-50/50 -mx-2 px-2 rounded">
                      <p className="text-xs font-medium text-gray-500 mb-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        อัปเดตล่าสุด: {new Date(lastHistory.timestamp).toLocaleString('th-TH')}
                      </p>
                      <div className="flex items-start gap-2">
                        {lastHistory.status === 'needs_info' && <AlertTriangle className="w-4 h-4 text-orange-500 mt-0.5" />}
                        {lastHistory.status === 'payment_pending' && <CheckCircle className="w-4 h-4 text-blue-500 mt-0.5" />}
                        {lastHistory.status === 'completed' && <CheckCircle className="w-4 h-4 text-purple-500 mt-0.5" />}
                        
                        <div className="text-sm text-gray-700">
                          <span className="font-medium">
                            {lastHistory.actionBy === 'officer' ? 'เจ้าหน้าที่: ' : 'คุณ: '}
                          </span>
                          {lastHistory.note || (
                            lastHistory.status === 'pending' ? 'ยื่นคำร้อง' :
                            lastHistory.status === 'needs_info' ? 'ส่งคืนแก้ไข' :
                            lastHistory.status === 'payment_pending' ? 'อนุมัติการตรวจสอบ' :
                            lastHistory.status === 'completed' ? 'ดำเนินการเสร็จสิ้น' : 'อัปเดตสถานะ'
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <ChevronRight className="text-gray-300 group-hover:text-purple-600 transition-colors self-center ml-4" />
              </div>
            </div>
          );
        })}
        
        {userRequests.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-gray-300" />
            </div>
            <h3 className="text-lg font-medium text-gray-900">ยังไม่มีรายการคำร้อง</h3>
            <p className="text-gray-500 mt-1">กดปุ่ม "ยื่นคำร้องใหม่" เพื่อเริ่มดำเนินการ</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
