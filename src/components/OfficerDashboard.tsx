import React, { useState } from 'react';
import { useInspectionStore } from '../hooks/useInspectionStore';
import { useOfficerStore } from '../hooks/useOfficerStore';
import { InspectionRequest, PHOTO_REQUIREMENTS, InspectionPhoto, RequestHistoryItem } from '../types';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { CheckCircle, XCircle, Clock, ChevronLeft, MapPin, Phone, User, MessageSquare, AlertTriangle, Send, CheckSquare, Shield, Trash2, Plus, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Input } from '../components/ui/Input';

export function OfficerDashboard({ currentOfficerCode }: { currentOfficerCode: string }) {
  const { requests, updateRequest } = useInspectionStore();
  const { getOfficerRole, addOfficer, removeOfficer, officers } = useOfficerStore();
  const [selectedRequest, setSelectedRequest] = useState<InspectionRequest | null>(null);
  const [photoFeedback, setPhotoFeedback] = useState<Record<string, string>>({});
  const [photoStatus, setPhotoStatus] = useState<Record<string, 'approved' | 'rejected'>>({});
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [newOfficerCode, setNewOfficerCode] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const role = getOfficerRole(currentOfficerCode);

  // Sort requests by date (newest first)
  const sortedRequests = [...requests].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleAddOfficer = () => {
    if (newOfficerCode.trim()) {
      addOfficer(newOfficerCode.trim());
      setNewOfficerCode('');
    }
  };

  const handleUpdateApplicantData = (field: keyof InspectionRequest, value: string) => {
    if (!selectedRequest) return;
    const updated = { ...selectedRequest, [field]: value };
    setSelectedRequest(updated);
    updateRequest(updated);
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

  const addHistory = (request: InspectionRequest, status: InspectionRequest['status'], note?: string): InspectionRequest => {
    const historyItem: RequestHistoryItem = {
      status,
      timestamp: new Date().toISOString(),
      note,
      actionBy: 'officer',
      officerId: currentOfficerCode
    };
    return {
      ...request,
      status,
      officerNotes: note,
      history: [...(request.history || []), historyItem]
    };
  };

  const handlePhotoAction = (photoType: string, action: 'approved' | 'rejected') => {
    setPhotoStatus(prev => ({ ...prev, [photoType]: action }));
    if (action === 'approved') {
      setPhotoFeedback(prev => {
        const newFeedback = { ...prev };
        delete newFeedback[photoType];
        return newFeedback;
      });
    }
  };

  const handleReturnToApplicant = () => {
    if (!selectedRequest) return;

    // Update photos with status and feedback
    const updatedPhotos = selectedRequest.photos.map(photo => ({
      ...photo,
      status: photoStatus[photo.type] || photo.status,
      feedback: photoFeedback[photo.type] || photo.feedback
    }));

    const note = 'กรุณาแก้ไขรูปภาพตามคำแนะนำ';
    const updatedRequest = addHistory({
      ...selectedRequest,
      photos: updatedPhotos,
    }, 'needs_info', note);

    updateRequest(updatedRequest);
    setSelectedRequest(null);
  };

  const handleApproveAll = () => {
    if (!selectedRequest) return;
    
    // Mark all photos as approved if not already rejected
    const updatedPhotos = selectedRequest.photos.map(photo => {
      // Use local decision if available, otherwise keep existing, otherwise default to approved
      const status = photoStatus[photo.type] || photo.status || 'approved';
      return {
        ...photo,
        status: status,
        feedback: status === 'approved' ? undefined : (photoFeedback[photo.type] || photo.feedback)
      };
    });

    const updatedRequest = addHistory({
      ...selectedRequest,
      photos: updatedPhotos
    }, 'payment_pending', 'อนุมัติการตรวจสอบและแจ้งชำระเงิน');
    
    updateRequest(updatedRequest);
    setSelectedRequest(null);
  };

  const handleCompleteRequest = () => {
    if (!selectedRequest) return;
    
    const updatedRequest = addHistory(selectedRequest, 'completed', 'การดำเนินการเสร็จสิ้น');
    updateRequest(updatedRequest);
    setSelectedRequest(null);
  };

  // Helper to check if all photos are reviewed
  const allPhotosReviewed = selectedRequest ? PHOTO_REQUIREMENTS.every(req => {
    const photos = selectedRequest.photos.filter(p => p.type === req.id);
    if (photos.length === 0) return true;
    
    // Check if we have a local decision
    if (photoStatus[req.id]) return true;
    
    // Check if all photos of this type already have a status
    return photos.every(p => p.status === 'approved' || p.status === 'rejected');
  }) : false;

  const hasRejections = selectedRequest ? PHOTO_REQUIREMENTS.some(req => {
    const localStatus = photoStatus[req.id];
    if (localStatus === 'rejected') return true;
    if (localStatus === 'approved') return false;
    
    // No local status, check existing
    const photos = selectedRequest.photos.filter(p => p.type === req.id);
    return photos.some(p => p.status === 'rejected');
  }) : false;

  if (selectedRequest) {
    return (
      <motion.div 
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="max-w-4xl mx-auto p-4 space-y-6"
      >
        <Button variant="ghost" onClick={() => setSelectedRequest(null)} className="mb-4 pl-0 hover:pl-2 transition-all">
          <ChevronLeft className="w-4 h-4 mr-1" /> กลับไปหน้ารายการ
        </Button>

        <div className="flex justify-between items-start flex-wrap gap-4">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">ตรวจสอบคำร้อง</h1>
            <Card className="bg-gray-50 border-dashed">
              <CardContent className="p-4 grid md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-500">เลขที่คำร้อง</label>
                  <Input 
                    value={selectedRequest.requestNumber} 
                    onChange={(e) => handleUpdateApplicantData('requestNumber', e.target.value)}
                    className="h-8 bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-500">ชื่อ-นามสกุล</label>
                  <Input 
                    value={selectedRequest.applicantName} 
                    onChange={(e) => handleUpdateApplicantData('applicantName', e.target.value)}
                    className="h-8 bg-white"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-medium text-gray-500">สถานที่ติดตั้ง (บ้านเลขที่/ซอย/ถนน)</label>
                  <Input 
                    value={selectedRequest.address} 
                    onChange={(e) => handleUpdateApplicantData('address', e.target.value)}
                    className="h-8 bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-500">หมู่ที่</label>
                  <Input 
                    value={selectedRequest.moo || ''} 
                    onChange={(e) => handleUpdateApplicantData('moo', e.target.value)}
                    className="h-8 bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-500">ตำบล</label>
                  <Input 
                    value={selectedRequest.tambon || ''} 
                    onChange={(e) => handleUpdateApplicantData('tambon', e.target.value)}
                    className="h-8 bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-500">อำเภอ</label>
                  <Input 
                    value={selectedRequest.amphoe || ''} 
                    onChange={(e) => handleUpdateApplicantData('amphoe', e.target.value)}
                    className="h-8 bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-500">จังหวัด</label>
                  <Input 
                    value={selectedRequest.province || ''} 
                    onChange={(e) => handleUpdateApplicantData('province', e.target.value)}
                    className="h-8 bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-500">เบอร์โทรศัพท์</label>
                  <Input 
                    value={selectedRequest.phone} 
                    onChange={(e) => handleUpdateApplicantData('phone', e.target.value)}
                    className="h-8 bg-white"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
          <div className={`px-3 py-1 rounded-full border text-sm font-medium ${getStatusColor(selectedRequest.status)}`}>
            {getStatusLabel(selectedRequest.status)}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PHOTO_REQUIREMENTS.map(req => {
            const photos = selectedRequest.photos.filter(p => p.type === req.id);
            const status = photoStatus[req.id] || (photos.length > 0 && photos.every(p => p.status === 'approved') ? 'approved' : photos.some(p => p.status === 'rejected') ? 'rejected' : undefined);
            
            return (
              <Card key={req.id} className={`overflow-hidden transition-all ${
                status === 'rejected' ? 'ring-2 ring-red-500' : 
                status === 'approved' ? 'ring-2 ring-green-500' : ''
              }`}>
                <CardHeader className="p-4 bg-gray-50 border-b flex flex-row justify-between items-center">
                  <CardTitle className="text-sm font-medium text-gray-700">{req.label}</CardTitle>
                  {status === 'approved' && <CheckCircle className="w-5 h-5 text-green-600" />}
                  {status === 'rejected' && <XCircle className="w-5 h-5 text-red-600" />}
                </CardHeader>
                <CardContent className="p-0">
                  <div className="bg-gray-100 p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {photos.length > 0 ? (
                      photos.map((photo, index) => (
                        <div key={index} className="aspect-video relative group rounded-lg overflow-hidden border border-gray-200 shadow-sm bg-white">
                            <img 
                              src={photo.url} 
                              alt={`${req.label} ${index + 1}`}
                              className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-300"
                              onClick={() => setSelectedImage(photo.url)}
                            />
                            {photo.location && (
                              <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded flex items-center gap-1 pointer-events-none">
                                <MapPin className="w-3 h-3" />
                                {photo.location.lat.toFixed(6)}, {photo.location.lng.toFixed(6)}
                              </div>
                            )}
                        </div>
                      ))
                    ) : (
                      <div className="flex items-center justify-center h-32 text-gray-400 text-sm col-span-full bg-white rounded-lg border border-dashed">
                        ไม่มีรูปภาพ
                      </div>
                    )}
                  </div>
                  
                  {selectedRequest.status === 'pending' && photos.length > 0 && (
                    <div className="p-3 space-y-3 bg-white border-t">
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant={status === 'approved' ? 'default' : 'outline'}
                          className={`flex-1 ${status === 'approved' ? 'bg-green-600 hover:bg-green-700' : 'text-green-600 border-green-200 hover:bg-green-50'}`}
                          onClick={() => handlePhotoAction(req.id, 'approved')}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" /> ถูกต้อง
                        </Button>
                        <Button 
                          size="sm" 
                          variant={status === 'rejected' ? 'default' : 'outline'}
                          className={`flex-1 ${status === 'rejected' ? 'bg-red-600 hover:bg-red-700' : 'text-red-600 border-red-200 hover:bg-red-50'}`}
                          onClick={() => handlePhotoAction(req.id, 'rejected')}
                        >
                          <XCircle className="w-4 h-4 mr-1" /> ปฏิเสธ
                        </Button>
                      </div>
                      
                      {status === 'rejected' && (
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-gray-700">เหตุผลที่ปฏิเสธ:</label>
                          <Input 
                            value={photoFeedback[req.id] || ''}
                            onChange={(e) => setPhotoFeedback(prev => ({ ...prev, [req.id]: e.target.value }))}
                            placeholder="ตัวอย่าง: ภาพไม่ชัด, มุมกล้องไม่ถูกต้อง..."
                            className="text-sm h-8"
                          />
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Read-only feedback display for non-pending states */}
                  {selectedRequest.status !== 'pending' && photos.some(p => p.feedback) && (
                     <div className="p-3 bg-red-50 border-t border-red-100 text-sm text-red-800">
                       <strong>ข้อเสนอแนะ:</strong> {photos.find(p => p.feedback)?.feedback}
                     </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {selectedRequest.status === 'pending' && (
          <div className="sticky bottom-4 bg-white/90 backdrop-blur p-4 rounded-lg shadow-lg border space-y-3">
            <div className="flex gap-4 justify-end">
              <Button 
                variant="destructive" 
                disabled={!hasRejections}
                onClick={handleReturnToApplicant}
                className="flex-1 md:flex-none"
              >
                <Send className="w-4 h-4 mr-2" /> ส่งคืนเพื่อแก้ไข
              </Button>
              <Button 
                disabled={hasRejections || !allPhotosReviewed}
                onClick={handleApproveAll}
                className="bg-blue-600 hover:bg-blue-700 flex-1 md:flex-none text-white"
              >
                <CheckCircle className="w-4 h-4 mr-2" /> อนุมัติและแจ้งชำระเงิน
              </Button>
            </div>
            {!allPhotosReviewed && (
              <p className="text-xs text-center text-gray-500">กรุณาตรวจสอบรูปภาพทั้งหมดก่อนดำเนินการ</p>
            )}
          </div>
        )}

        {selectedRequest.status === 'payment_pending' && (
          <div className="sticky bottom-4 bg-white/90 backdrop-blur p-4 rounded-lg shadow-lg border">
            <div className="flex justify-end">
              <Button 
                onClick={handleCompleteRequest}
                className="bg-purple-600 hover:bg-purple-700 w-full md:w-auto text-white"
              >
                <CheckSquare className="w-4 h-4 mr-2" /> ยืนยันการชำระเงินและปิดงาน
              </Button>
            </div>
          </div>
        )}

        {/* History Section */}
        {selectedRequest.history && selectedRequest.history.length > 0 && (
          <div className="mt-8 border-t pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5" /> ประวัติการดำเนินการ
            </h3>
            <div className="space-y-4">
              {selectedRequest.history.map((item, index) => (
                <div key={index} className="flex gap-4 items-start">
                  <div className="flex flex-col items-center">
                    <div className={`w-3 h-3 rounded-full mt-1.5 ${
                      item.status === 'completed' ? 'bg-purple-500' :
                      item.status === 'payment_pending' ? 'bg-blue-500' :
                      item.status === 'needs_info' ? 'bg-orange-500' :
                      item.status === 'approved' ? 'bg-green-500' :
                      item.status === 'rejected' ? 'bg-red-500' :
                      'bg-gray-400'
                    }`} />
                    {index < (selectedRequest.history?.length || 0) - 1 && (
                      <div className="w-0.5 h-full bg-gray-200 my-1" />
                    )}
                  </div>
                  <div className="flex-1 pb-4">
                    <div className="flex justify-between items-start">
                      <span className="font-medium text-gray-900">{getStatusLabel(item.status)}</span>
                      <span className="text-xs text-gray-500">
                        {new Date(item.timestamp).toLocaleString('th-TH')}
                      </span>
                    </div>
                    {item.note && (
                      <p className="text-sm text-gray-600 mt-1 bg-gray-50 p-2 rounded border">
                        {item.note}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      โดย: {item.actionBy === 'officer' ? `เจ้าหน้าที่ ${item.officerId ? `(รหัส ${item.officerId})` : ''}` : 'ผู้ขอใช้ไฟฟ้า'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {selectedImage && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4"
              onClick={() => setSelectedImage(null)}
            >
              <button
                className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
                onClick={() => setSelectedImage(null)}
              >
                <X className="w-8 h-8" />
              </button>
              <motion.img
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                src={selectedImage}
                alt="Full screen"
                className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-purple-900">รายการคำร้องขอตรวจสอบ</h1>
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-500">
            ทั้งหมด: {requests.length}
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => {
              if (confirm('คุณแน่ใจหรือไม่ว่าต้องการล้างข้อมูลทั้งหมด?')) {
                localStorage.removeItem('pea_inspection_requests');
                window.location.reload();
              }
            }}
            className="text-red-500 hover:text-red-600 hover:bg-red-50"
          >
            รีเซ็ตข้อมูล
          </Button>
        </div>
      </div>

      {role === 'admin' && (
        <div className="mb-6">
          <Button 
            variant="outline" 
            onClick={() => setShowAdminPanel(!showAdminPanel)}
            className="flex items-center gap-2 border-purple-200 text-purple-700 hover:bg-purple-50 w-full justify-center md:w-auto md:justify-start"
          >
            <Shield className="w-4 h-4" />
            {showAdminPanel ? 'ซ่อนแผงควบคุมผู้ดูแลระบบ' : 'จัดการสิทธิ์เจ้าหน้าที่'}
          </Button>
          
          {showAdminPanel && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-4 bg-white p-6 rounded-lg shadow-sm border border-purple-100 overflow-hidden"
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-purple-600" />
                จัดการรายชื่อเจ้าหน้าที่
              </h3>
              
              <div className="flex gap-2 mb-6">
                <Input 
                  placeholder="รหัสเจ้าหน้าที่ใหม่" 
                  value={newOfficerCode}
                  onChange={(e) => setNewOfficerCode(e.target.value)}
                  className="max-w-xs"
                />
                <Button onClick={handleAddOfficer} disabled={!newOfficerCode.trim()}>
                  <Plus className="w-4 h-4 mr-2" /> เพิ่ม
                </Button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {officers.filter(o => o.role !== 'admin').map(officer => (
                  <div key={officer.code} className="flex justify-between items-center p-3 bg-gray-50 rounded border">
                    <span className="font-mono text-gray-700">{officer.code}</span>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => removeOfficer(officer.code)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {officers.filter(o => o.role !== 'admin').length === 0 && (
                  <p className="text-gray-500 text-sm italic text-center py-4">ยังไม่มีรายชื่อเจ้าหน้าที่อื่น</p>
                )}
              </div>
            </motion.div>
          )}
        </div>
      )}

      <div className="grid gap-4">
        {sortedRequests.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg border border-dashed">
            ไม่พบคำร้อง กรุณาเปลี่ยนไปที่โหมดผู้ขอใช้ไฟฟ้าเพื่อยื่นคำร้อง
          </div>
        ) : (
          sortedRequests.map(req => (
            <motion.div
              key={req.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card 
                className={`cursor-pointer hover:shadow-md transition-shadow border-l-4 ${
                  req.status === 'needs_info' ? 'border-l-orange-500' :
                  req.status === 'payment_pending' ? 'border-l-blue-500' :
                  req.status === 'approved' ? 'border-l-green-500' :
                  req.status === 'rejected' ? 'border-l-red-500' :
                  'border-l-purple-500'
                }`}
                onClick={() => setSelectedRequest(req)}
              >
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-full ${
                      req.status === 'needs_info' ? 'bg-orange-100 text-orange-600' :
                      req.status === 'payment_pending' ? 'bg-blue-100 text-blue-600' :
                      'bg-purple-100 text-purple-600'
                    }`}>
                      {req.status === 'needs_info' ? <AlertTriangle className="w-5 h-5" /> :
                       req.status === 'payment_pending' ? <CheckCircle className="w-5 h-5" /> :
                       <User className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{req.applicantName}</h3>
                      <p className="text-xs text-gray-500 font-mono">#{req.requestNumber}</p>
                      <p className="text-sm text-gray-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> 
                        {new Date(req.createdAt).toLocaleDateString('th-TH')} {new Date(req.createdAt).toLocaleTimeString('th-TH')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(req.status)}`}>
                      {getStatusLabel(req.status)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
