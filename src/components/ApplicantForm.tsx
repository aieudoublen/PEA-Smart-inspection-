import React, { useState, useEffect } from 'react';
import { useInspectionStore } from '../hooks/useInspectionStore';
import { InspectionRequest, PHOTO_REQUIREMENTS, InspectionPhoto, RequestHistoryItem } from '../types';
import { PhotoUpload } from '../components/PhotoUpload';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { CheckCircle, AlertCircle, Camera, Clock, CheckSquare } from 'lucide-react';
import { motion } from 'motion/react';

export function ApplicantForm({ onComplete, initialPhone, requestId }: { onComplete: () => void, initialPhone?: string, requestId?: string | null }) {
  const { addRequest, requests, updateRequest } = useInspectionStore();
  
  const existingRequest = requestId ? requests.find(r => r.id === requestId) : undefined;
  
  const [formData, setFormData] = useState({
    requestNumber: existingRequest?.requestNumber || '',
    applicantName: existingRequest?.applicantName || '',
    address: existingRequest?.address || '',
    moo: existingRequest?.moo || '',
    tambon: existingRequest?.tambon || '',
    amphoe: existingRequest?.amphoe || '',
    province: existingRequest?.province || '',
    phone: existingRequest?.phone || initialPhone || '',
  });
  
  // Initialize photos from existing request if available
  const [photos, setPhotos] = useState<Record<string, InspectionPhoto[]>>(() => {
    if (existingRequest) {
      const grouped: Record<string, InspectionPhoto[]> = {};
      existingRequest.photos.forEach(photo => {
        if (!grouped[photo.type]) {
          grouped[photo.type] = [];
        }
        grouped[photo.type].push(photo);
      });
      return grouped;
    }
    return {};
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update form if existing request changes (e.g. cleared)
  useEffect(() => {
    if (existingRequest) {
      setFormData({
        requestNumber: existingRequest.requestNumber,
        applicantName: existingRequest.applicantName,
        address: existingRequest.address,
        moo: existingRequest.moo || '',
        tambon: existingRequest.tambon || '',
        amphoe: existingRequest.amphoe || '',
        province: existingRequest.province || '',
        phone: existingRequest.phone,
      });
      
      const grouped: Record<string, InspectionPhoto[]> = {};
      existingRequest.photos.forEach(photo => {
        if (!grouped[photo.type]) {
          grouped[photo.type] = [];
        }
        grouped[photo.type].push(photo);
      });
      setPhotos(grouped);
    }
  }, [existingRequest?.id]);

  const handlePhotosChange = (id: string, newPhotos: InspectionPhoto[]) => {
    setPhotos(prev => ({ ...prev, [id]: newPhotos }));
  };

  const isFormValid = 
    formData.requestNumber.trim() !== '' &&
    formData.applicantName.trim() !== '' &&
    formData.address.trim() !== '' &&
    formData.tambon.trim() !== '' &&
    formData.amphoe.trim() !== '' &&
    formData.province.trim() !== '' &&
    formData.phone.trim() !== '' &&
    PHOTO_REQUIREMENTS.every(req => req.required ? (photos[req.id] && photos[req.id].length > 0) : true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    setIsSubmitting(true);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    const historyItem: RequestHistoryItem = {
      status: 'pending',
      timestamp: new Date().toISOString(),
      note: existingRequest ? 'ส่งข้อมูลแก้ไขเพิ่มเติม' : 'ยื่นคำร้องใหม่',
      actionBy: 'applicant'
    };

    if (existingRequest) {
       // Update existing request
       const updatedRequest: InspectionRequest = {
         ...existingRequest,
         ...formData,
         photos: Object.values(photos).flat(),
         status: 'pending', // Resubmit as pending
         officerNotes: undefined, // Clear notes
         history: [...(existingRequest.history || []), historyItem]
       };
       updateRequest(updatedRequest);
    } else {
      // Create new request
      const newRequest: InspectionRequest = {
        id: crypto.randomUUID(),
        ...formData,
        photos: Object.values(photos).flat(),
        status: 'pending',
        createdAt: new Date().toISOString(),
        history: [historyItem]
      };
      addRequest(newRequest);
    }

    setIsSubmitting(false);
    onComplete();
  };

  const renderHistory = (request: InspectionRequest) => {
    if (!request.history || request.history.length === 0) return null;
    
    return (
      <div className="mt-8 border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5" /> ประวัติการดำเนินการ
        </h3>
        <div className="space-y-4">
          {request.history.map((item, index) => (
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
                {index < (request.history?.length || 0) - 1 && (
                  <div className="w-0.5 h-full bg-gray-200 my-1" />
                )}
              </div>
              <div className="flex-1 pb-4">
                <div className="flex justify-between items-start">
                  <span className="font-medium text-gray-900">
                    {item.status === 'pending' ? 'ยื่นคำร้อง/ส่งแก้ไข' :
                     item.status === 'needs_info' ? 'ส่งคืนเพื่อแก้ไข' :
                     item.status === 'payment_pending' ? 'อนุมัติ/รอชำระเงิน' :
                     item.status === 'completed' ? 'ดำเนินการเสร็จสิ้น' : item.status}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(item.timestamp).toLocaleString('th-TH')}
                  </span>
                </div>
                {item.note && (
                  <p className="text-sm text-gray-600 mt-1 bg-gray-50 p-2 rounded border">
                    {item.note}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  if (existingRequest && existingRequest.status === 'completed') {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl mx-auto p-4 space-y-6"
      >
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-8 text-center space-y-4 shadow-sm">
          <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 mx-auto">
            <CheckSquare className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-purple-800">ดำเนินการเสร็จสิ้น!</h2>
          <p className="text-purple-700 text-lg">
            คำร้องหมายเลข <span className="font-mono font-bold">#{existingRequest.requestNumber}</span> ได้ดำเนินการเรียบร้อยแล้ว
          </p>
          <div className="bg-white p-4 rounded-md border border-purple-100 max-w-md mx-auto mt-4">
            <p className="text-gray-600">ขอบคุณที่ใช้บริการ การไฟฟ้าส่วนภูมิภาค</p>
          </div>
          <Button 
            variant="outline" 
            className="mt-6 border-purple-200 text-purple-700 hover:bg-purple-50"
            onClick={() => onComplete()}
          >
            ปิด
          </Button>
        </div>
        {renderHistory(existingRequest)}
      </motion.div>
    );
  }

  if (existingRequest && existingRequest.status === 'payment_pending') {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl mx-auto p-4 space-y-6"
      >
        <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center space-y-4 shadow-sm">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-green-600 mx-auto">
            <CheckCircle className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-green-800">ผลการตรวจสอบผ่านแล้ว!</h2>
          <p className="text-green-700 text-lg">
            คำร้องหมายเลข <span className="font-mono font-bold">#{existingRequest.requestNumber}</span> ของคุณได้รับการอนุมัติแล้ว
          </p>
          <div className="bg-white p-4 rounded-md border border-green-100 max-w-md mx-auto mt-4">
            <p className="text-gray-600 mb-2">กรุณาติดต่อชำระเงินค่าธรรมเนียมได้ที่สำนักงานการไฟฟ้าส่วนภูมิภาคใกล้บ้านท่าน</p>
            <p className="text-sm text-gray-500">โปรดนำบัตรประชาชนและแจ้งเลขที่คำร้องนี้แก่เจ้าหน้าที่</p>
          </div>
          <Button 
            variant="outline" 
            className="mt-6 border-green-200 text-green-700 hover:bg-green-50"
            onClick={() => onComplete()}
          >
            ปิด
          </Button>
        </div>
        {renderHistory(existingRequest)}
      </motion.div>
    );
  }

  if (existingRequest && existingRequest.status === 'pending') {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto p-4 space-y-6"
      >
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center space-y-4 shadow-sm">
          <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mx-auto">
            <Clock className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-blue-800">รอการตรวจสอบ</h2>
          <p className="text-blue-700 text-lg">
            คำร้องหมายเลข <span className="font-mono font-bold">#{existingRequest.requestNumber}</span> อยู่ระหว่างการตรวจสอบ
          </p>
          <p className="text-gray-600">เจ้าหน้าที่จะดำเนินการตรวจสอบข้อมูลและรูปภาพของท่านโดยเร็วที่สุด</p>
        </div>
        {renderHistory(existingRequest)}
      </motion.div>
    );
  }

  if (existingRequest) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto p-4 space-y-6"
      >
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
          <h2 className="text-lg font-semibold text-orange-800 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            ต้องดำเนินการแก้ไข
          </h2>
          <p className="text-orange-700 mt-1">
            คำร้องก่อนหน้านี้ของคุณต้องการการแก้ไข กรุณาตรวจสอบข้อเสนอแนะจากเจ้าหน้าที่ด้านล่างและอัปเดตรูปภาพ
          </p>
          {existingRequest.officerNotes && (
            <p className="text-sm text-orange-600 mt-2 italic">
              " {existingRequest.officerNotes} "
            </p>
          )}
        </div>
        {renderHistory(existingRequest)}

        {/* Reuse the same form structure */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ... (rest of the form is same, just need to render it) ... */}
          {/* To avoid code duplication, I'll just render the form content here directly since I'm replacing the whole component logic */}
           <Card>
            <CardHeader>
              <CardTitle className="text-lg text-purple-800 flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                ข้อมูลผู้ขอใช้ไฟฟ้า
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">เลขที่คำร้อง</label>
                <Input 
                  placeholder="ตัวอย่าง 123456789" 
                  value={formData.requestNumber}
                  onChange={e => setFormData({...formData, requestNumber: e.target.value})}
                  required
                  readOnly={!!existingRequest} // Can't change request number on resubmit
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">ชื่อ-นามสกุล</label>
                <Input 
                  placeholder="ระบุชื่อ-นามสกุล" 
                  value={formData.applicantName}
                  onChange={e => setFormData({...formData, applicantName: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">สถานที่ติดตั้ง (บ้านเลขที่/ซอย/ถนน)</label>
                <Input 
                  placeholder="ระบุบ้านเลขที่/ซอย/ถนน" 
                  value={formData.address}
                  onChange={e => setFormData({...formData, address: e.target.value})}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">หมู่ที่</label>
                  <Input 
                    placeholder="หมู่ที่" 
                    value={formData.moo}
                    onChange={e => setFormData({...formData, moo: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">ตำบล</label>
                  <Input 
                    placeholder="ตำบล" 
                    value={formData.tambon}
                    onChange={e => setFormData({...formData, tambon: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">อำเภอ</label>
                  <Input 
                    placeholder="อำเภอ" 
                    value={formData.amphoe}
                    onChange={e => setFormData({...formData, amphoe: e.target.value})}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">จังหวัด</label>
                  <Input 
                    placeholder="จังหวัด" 
                    value={formData.province}
                    onChange={e => setFormData({...formData, province: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">เบอร์โทรศัพท์ติดต่อ</label>
                <Input 
                  placeholder="08x-xxx-xxxx" 
                  type="tel"
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  required
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg text-purple-800 flex items-center gap-2">
                <Camera className="w-5 h-5" />
                รูปภาพที่จำเป็น
              </CardTitle>
              <p className="text-sm text-gray-500">กรุณาถ่ายภาพให้ชัดเจนตามข้อกำหนดแต่ละข้อ</p>
            </CardHeader>
            <CardContent className="space-y-6">
              {PHOTO_REQUIREMENTS.map(req => (
                <PhotoUpload
                  key={req.id}
                  requirement={req}
                  onPhotosChange={(newPhotos) => handlePhotosChange(req.id, newPhotos)}
                  currentPhotos={photos[req.id] || []}
                />
              ))}
            </CardContent>
          </Card>

          <div className="sticky bottom-4 bg-white/80 backdrop-blur-md p-4 border-t border-gray-200 rounded-lg shadow-lg">
            <Button 
              type="submit" 
              className="w-full text-lg h-12 bg-purple-600 hover:bg-purple-700 shadow-md transition-all"
              disabled={!isFormValid || isSubmitting}
            >
              {isSubmitting ? <span className="animate-pulse">กำลังส่งข้อมูล...</span> : 'ส่งคำร้องอีกครั้ง'}
            </Button>
          </div>
        </form>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto p-4 space-y-6"
    >
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-purple-900">ยื่นคำร้องขอตรวจสอบมิเตอร์ใหม่</h1>
        <p className="text-gray-600">ส่งรูปภาพของคุณเพื่อทำการตรวจสอบระยะไกล</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-purple-800 flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              ข้อมูลผู้ขอใช้ไฟฟ้า
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">เลขที่คำร้อง</label>
              <Input 
                placeholder="ตัวอย่าง 123456789" 
                value={formData.requestNumber}
                onChange={e => setFormData({...formData, requestNumber: e.target.value})}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">ชื่อ-นามสกุล</label>
              <Input 
                placeholder="ระบุชื่อ-นามสกุล" 
                value={formData.applicantName}
                onChange={e => setFormData({...formData, applicantName: e.target.value})}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">สถานที่ติดตั้ง (บ้านเลขที่/ซอย/ถนน)</label>
              <Input 
                placeholder="ระบุบ้านเลขที่/ซอย/ถนน" 
                value={formData.address}
                onChange={e => setFormData({...formData, address: e.target.value})}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">หมู่ที่</label>
                <Input 
                  placeholder="หมู่ที่" 
                  value={formData.moo}
                  onChange={e => setFormData({...formData, moo: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">ตำบล</label>
                <Input 
                  placeholder="ตำบล" 
                  value={formData.tambon}
                  onChange={e => setFormData({...formData, tambon: e.target.value})}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">อำเภอ</label>
                <Input 
                  placeholder="อำเภอ" 
                  value={formData.amphoe}
                  onChange={e => setFormData({...formData, amphoe: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">จังหวัด</label>
                <Input 
                  placeholder="จังหวัด" 
                  value={formData.province}
                  onChange={e => setFormData({...formData, province: e.target.value})}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">เบอร์โทรศัพท์ติดต่อ</label>
              <Input 
                placeholder="08x-xxx-xxxx" 
                type="tel"
                value={formData.phone}
                onChange={e => setFormData({...formData, phone: e.target.value})}
                required
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-purple-800 flex items-center gap-2">
              <Camera className="w-5 h-5" />
              รูปภาพที่จำเป็น
            </CardTitle>
            <p className="text-sm text-gray-500">กรุณาถ่ายภาพให้ชัดเจนตามข้อกำหนดแต่ละข้อ</p>
          </CardHeader>
          <CardContent className="space-y-6">
            {PHOTO_REQUIREMENTS.map(req => (
              <PhotoUpload
                key={req.id}
                requirement={req}
                onPhotosChange={(newPhotos) => handlePhotosChange(req.id, newPhotos)}
                currentPhotos={photos[req.id] || []}
              />
            ))}
          </CardContent>
        </Card>

        <div className="sticky bottom-4 bg-white/80 backdrop-blur-md p-4 border-t border-gray-200 rounded-lg shadow-lg">
          <Button 
            type="submit" 
            className="w-full text-lg h-12 bg-purple-600 hover:bg-purple-700 shadow-md transition-all"
            disabled={!isFormValid || isSubmitting}
          >
            {isSubmitting ? <span className="animate-pulse">กำลังส่งข้อมูล...</span> : 'ส่งคำร้อง'}
          </Button>
          {!isFormValid && (
            <p className="text-xs text-center text-red-500 mt-2 flex items-center justify-center gap-1">
              <AlertCircle className="w-3 h-3" />
              กรุณากรอกข้อมูลให้ครบถ้วนและอัปโหลดรูปภาพให้ครบ
            </p>
          )}
        </div>
      </form>
    </motion.div>
  );
}
