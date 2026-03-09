export type PhotoType = 
  | 'pole' 
  | 'main_line' 
  | 'main_line_size_type'
  | 'protection' 
  | 'overview' 
  | 'grounding';

export interface PhotoRequirement {
  id: PhotoType;
  label: string;
  description: string;
  required: boolean;
}

export interface InspectionPhoto {
  type: PhotoType;
  url: string; // Data URL for now since no backend storage
  timestamp: string;
  location?: {
    lat: number;
    lng: number;
  };
  status?: 'approved' | 'rejected';
  feedback?: string;
}

export interface InspectionRequest {
  id: string;
  requestNumber: string;
  applicantName: string;
  address: string;
  phone: string;
  location?: {
    lat: number;
    lng: number;
  };
  photos: InspectionPhoto[];
  status: 'pending' | 'approved' | 'rejected' | 'needs_info' | 'payment_pending' | 'completed';
  officerNotes?: string;
  moo?: string;
  tambon?: string;
  amphoe?: string;
  province?: string;
  createdAt: string;
  history?: RequestHistoryItem[];
}

export interface RequestHistoryItem {
  status: InspectionRequest['status'];
  timestamp: string;
  note?: string;
  actionBy: 'applicant' | 'officer';
  officerId?: string;
}

export const PHOTO_REQUIREMENTS: PhotoRequirement[] = [
  {
    id: 'pole',
    label: 'เสาไฟฟ้า (Electric Pole)',
    description: 'ถ่ายให้เห็นสภาพเสาไฟฟ้าที่ต้องการเดินสายเมนเข้าบ้าน',
    required: true,
  },
  {
    id: 'main_line',
    label: 'สายเมนไฟฟ้า (Main Line)',
    description: 'ถ่ายจุดเชื่อมต่อสายเมนที่ดึงมายังเสาไฟฟ้าให้ชัดเจน',
    required: true,
  },
  {
    id: 'main_line_size_type',
    label: 'ขนาดและชนิดของสายเมน',
    description: 'ถ่ายภาพระยะใกล้ให้เห็นตัวหนังสือบอกขนาดและชนิดบนสายไฟ',
    required: true,
  },
  {
    id: 'protection',
    label: 'อุปกรณ์ป้องกัน (Protection)',
    description: 'ถ่ายตู้ Consumer Unit หรือคัทเอาท์ภายในบ้าน',
    required: true,
  },
  {
    id: 'overview',
    label: 'ภาพรวมสถานที่ (Overview)',
    description: 'ถ่ายภาพมุมกว้างของบ้านและจุดติดตั้งมิเตอร์',
    required: true,
  },
  {
    id: 'grounding',
    label: 'ระบบสายดิน (Grounding)',
    description: 'ถ่ายแท่งกราวด์ (Ground Rod) และจุดต่อสายดินลงดิน',
    required: true,
  },
];
